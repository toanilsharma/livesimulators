import fs from 'fs';
import vm from 'vm';
import assert from 'assert';
import { ALL_AVAILABLE_SIMULATORS } from '../src/data/simulators.ts';
import { getSimulatorExperiments } from '../src/data/simulatorExperiments.ts';
import { getSimulatorEngineeringContent } from '../src/data/simulatorEngineeringContent.ts';

const dsp = fs.readFileSync('src/components/DedicatedSimulatorPage.tsx', 'utf8');
const srcWorker = fs.readFileSync('src/math.worker.js', 'utf8');
const pubWorker = fs.readFileSync('public/math.worker.js', 'utf8');
const preview = fs.readFileSync('src/components/SimulatorCardPreview.tsx', 'utf8');

console.log(`=== LiveSimulators Phase 4 Automated Verification (${ALL_AVAILABLE_SIMULATORS.length} Simulators) ===\n`);

// 1. Structural & Worker Sync Checks
const structuralErrors = [];
if (srcWorker !== pubWorker) {
  structuralErrors.push('src/math.worker.js and public/math.worker.js are out of sync!');
}

for (const s of ALL_AVAILABLE_SIMULATORS) {
  const dspMatches = dsp.split(`simulator.type === '${s.type}'`).length - 1;
  if (dspMatches < 2) structuralErrors.push(`[DSP] ${s.id} (${s.type}) missing render/metric branch`);
  if (!srcWorker.includes(`'${s.type}'`)) structuralErrors.push(`[WORKER] ${s.id} (${s.type}) missing in math.worker.js`);
  if (!preview.includes(`'${s.type}'`)) structuralErrors.push(`[PREVIEW] ${s.id} (${s.type}) missing in SimulatorCardPreview.tsx`);

  const labs = getSimulatorExperiments(s.id, s.type);
  if (!labs || labs.length < 2) structuralErrors.push(`[LABS] ${s.id} has < 2 Guided Labs`);

  const eng = getSimulatorEngineeringContent(s.id);
  if (!eng || !eng.directAnswerSummary) structuralErrors.push(`[CONTENT] ${s.id} missing engineering content`);

  for (const p of s.parameters) {
    if (p.default < p.min || p.default > p.max) {
      structuralErrors.push(`[PARAM] ${s.id}.${p.symbol} default=${p.default} outside [${p.min}, ${p.max}]`);
    }
    if (p.step <= 0) structuralErrors.push(`[PARAM] ${s.id}.${p.symbol} step <= 0`);
  }
}

assert.strictEqual(structuralErrors.length, 0, `Structural errors:\n${structuralErrors.join('\n')}`);
console.log(`1. Structural & Parameter Integrity: PASSED (0 errors across ${ALL_AVAILABLE_SIMULATORS.length} simulators)`);

// 2. Sandbox math.worker.js & Run Physics/Standards Benchmarks
const sandbox = {
  self: { postMessage: () => {} },
  Math,
  Number,
  Array,
  Object,
  console,
};
vm.createContext(sandbox);
vm.runInContext(srcWorker, sandbox);
const compute = sandbox.computeSimulation;
assert.strictEqual(typeof compute, 'function', 'computeSimulation not found in math.worker.js');

// Benchmark 1: Buck-Boost CCM (IEEE Std 1573)
const bbCCM = compute('buck_boost', { dutyCycle: 0.60, inputVoltage: 12, switchingFreq: 100, inductance: 120, loadResistance: 20 }, 0, 0.016);
assert(Math.abs(bbCCM.state.Vout - (-18.0)) < 0.01, `Buck-Boost CCM Vout expected -18.0, got ${bbCCM.state.Vout}`);
assert(Math.abs(bbCCM.state.deltaIL - 0.60) < 0.01, `Buck-Boost CCM deltaIL expected 0.60, got ${bbCCM.state.deltaIL}`);
assert.strictEqual(bbCCM.state.isCCM, true, 'Buck-Boost expected CCM');

// Benchmark 2: Buck-Boost DCM (Light Load)
const bbDCM = compute('buck_boost', { dutyCycle: 0.25, inputVoltage: 12, switchingFreq: 40, inductance: 40, loadResistance: 60 }, 0, 0.016);
assert.strictEqual(bbDCM.state.isCCM, false, 'Buck-Boost expected DCM');
assert(Math.abs(bbDCM.state.Vout - (-12 * 0.25 * Math.sqrt(60 / (2 * 40e-6 * 40e3)))) < 0.05, 'Buck-Boost DCM Vout mismatch');

// Benchmark 3: Euler Column Buckling AISC W14x90 (AISC 360-16)
const col = compute('column_buckling', { length: 6.0, axialLoad: 3500, kFactor: 1.0, elasticModulus: 200, momentOfInertia: 151, imperfection: 12 }, 0, 0.016);
assert(Math.abs(col.state.Pcr_kN - 8279.5) < 5, `Column Pcr expected ~8279.5 kN, got ${col.state.Pcr_kN}`);
assert(Math.abs(col.state.slenderness - 63.85) < 0.5, `Column slenderness expected ~63.85, got ${col.state.slenderness}`);

// Benchmark 4: Control Valve Zero Opening (IEC 60534-2-1)
const cvZero = compute('control_valve', { openingPct: 0, inletPressure: 6.0, outletPressure: 2.5, maxCv: 50 }, 0, 0.016);
assert.strictEqual(cvZero.state.Q, 0, 'Closed control valve must yield Q = 0');

// Benchmark 5: Photoelectric Effect Below Threshold (Platinum Phi = 5.65 eV, lambda = 700 nm -> ~1.77 eV)
const pe = compute('photoelectric', { wavelength: 700, targetMaterial: 4 }, 0, 0.016);
assert.strictEqual(pe.state.Kmax_eV, 0, 'Below-threshold photon must yield Kmax = 0');

// Benchmark 6: RC Beam ACI 318-19 Ductility
const rcb = compute('rc_beam', { beamWidth: 300, beamDepth: 500, cover: 40, fc: 30, fy: 500, rebarCount: 4, barDiameter: 20, appliedMoment: 180 }, 0, 0.016);
assert.strictEqual(rcb.state.phi, 0.9, 'Tension-controlled RC beam must yield phi = 0.90');

// Benchmark 7: Transmission Line Matched & Mismatched (IEEE)
const tlMatch = compute('transmission_line', { loadImpedance: 50, lineImpedance: 50, frequency: 300 }, 0, 0.016);
assert(Math.abs(tlMatch.state.vswr - 1.0) < 0.01, `Matched line VSWR expected 1.0, got ${tlMatch.state.vswr}`);
const tlMis = compute('transmission_line', { loadImpedance: 150, lineImpedance: 50, frequency: 600 }, 0, 0.016);
assert(Math.abs(tlMis.state.vswr - 3.0) < 0.01, `150/50 Ohm VSWR expected 3.0, got ${tlMis.state.vswr}`);
assert(Math.abs(tlMis.state.wavelength - 0.5) < 0.01, `600 MHz wavelength expected 0.5m, got ${tlMis.state.wavelength}`);

// Benchmark 8: Rankine Cycle responds to Boiler T1 (ASME PTC 4.4)
const rkLow = compute('rankine', { boilerP: 80, turbineInletT: 380, condenserP: 0.08, turbineEff: 85 }, 0, 0.016);
const rkHigh = compute('rankine', { boilerP: 80, turbineInletT: 580, condenserP: 0.08, turbineEff: 85 }, 0, 0.016);
assert(rkHigh.state.eta_th > rkLow.state.eta_th, 'Higher superheat T1 must increase Rankine thermal efficiency');

// Benchmark 9: 3-Phase Synchronous Speed (IEEE 115)
const tp = compute('three_phase', { frequency: 60, voltage: 230, loadTorque: 45, excitationCurrent: 5 }, 0, 0.016);
assert.strictEqual(tp.state.syncSpeed, 1800, `60 Hz 4-pole syncSpeed expected 1800 RPM, got ${tp.state.syncSpeed}`);

// Benchmark 10: Power Factor Correction (IEEE Std 18)
const pf = compute('power_factor', { activePowerKw: 250, initialPf: 0.72, targetPf: 0.96, lineVoltage: 400, frequency: 50 }, 0, 0.016);
assert(Math.abs(pf.state.Qc - 168.05) < 0.5, `Power Factor Q_C expected ~168.05 kVAR, got ${pf.state.Qc}`);
assert(Math.abs(pf.state.iSavePct - 25.0) < 0.2, `Power Factor current reduction expected ~25%, got ${pf.state.iSavePct}`);

// Benchmark 11: Pipe Flow & Colebrook-White Friction (Crane TP-410)
const pfPipe = compute('pipe_flow', { flowRateM3h: 45, pipeDiaMm: 100, pipeLengthM: 100, roughnessMm: 0.045, viscosityCp: 1.0 }, 0, 0.016);
assert(pfPipe.state.Re > 150000 && pfPipe.state.Re < 165000, `Pipe Re expected ~158,868, got ${pfPipe.state.Re}`);
assert(Math.abs(pfPipe.state.f - 0.0193) < 0.0005, `Colebrook f expected ~0.0193, got ${pfPipe.state.f}`);
const pfLam = compute('pipe_flow', { flowRateM3h: 5, pipeDiaMm: 50, pipeLengthM: 100, roughnessMm: 0.045, viscosityCp: 40.0 }, 0, 0.016);
assert.strictEqual(pfLam.state.regime, 'Laminar', 'High-viscosity slow pipe flow must be Laminar');

// Benchmark 12: Protection Relay Coordination (IEC 60255 SI)
const rccOk = compute('relay_tcc', { faultCurrentA: 2400, pickupDownA: 200, tmsDown: 0.15, pickupUpA: 400, tmsUp: 0.40 }, 0, 0.016);
assert.strictEqual(rccOk.state.isCoordinated, true, 'Standard selective relay settings must pass');
assert(rccOk.state.margin > 1.0, `Expected grading margin > 1.0s, got ${rccOk.state.margin}`);

// Benchmark 13: Brayton Gas Turbine Cycle (ASME PTC 22)
const br = compute('brayton_cycle', { pressureRatio: 12, compInletTempC: 15, turbineInletTempC: 1150, compEff: 85, turbEff: 88 }, 0, 0.016);
assert(Math.abs(br.state.etaTh - 36.47) < 0.2, `Brayton ISO etaTh expected ~36.47%, got ${br.state.etaTh}`);
assert(Math.abs(br.state.bwr - 55.06) < 0.2, `Brayton ISO BWR expected ~55.06%, got ${br.state.bwr}`);

// Benchmark 14: Lithium-Ion Battery Pack & BMS (IEC 62660-1 / UL 2580)
const bms = compute('battery_bms', { socPct: 75, cRate: 1.5, seriesCells: 12, cellRintMohm: 25, ambientTempC: 25 }, 0, 0.016);
assert(bms.state.vTerm < bms.state.vOcvPack, 'Loaded battery terminal voltage must sag below OCV');
assert(bms.state.tCell > 25 && bms.state.tCell < 60, `Nominal 1.5C cell temp expected 25..60°C, got ${bms.state.tCell}`);

// Benchmark 15: CMOS Inverter VTC & Dynamic Power (JEDEC JESD8)
const cmos = compute('cmos_inverter', { vdd: 3.3, vin: 1.65, betaRatio: 1.0, vthAbs: 0.70, switchFreqMhz: 100 }, 0, 0.016);
assert(Math.abs(cmos.state.Vm - 1.65) < 0.01, `Matched CMOS V_M expected 1.65V, got ${cmos.state.Vm}`);
assert(Math.abs(cmos.state.pDynUw - 54.45) < 0.1, `CMOS P_dyn expected 54.45 uW, got ${cmos.state.pDynUw}`);

// Benchmark 16: Open-Channel Hydraulics & Hydraulic Jump (USBR / Manning)
const och = compute('open_channel', { dischargeQ: 6.0, channelWidthB: 3.0, flowDepthY1: 0.45, bedSlopeS0: 0.003, manningN: 0.013 }, 0, 0.016);
assert(Math.abs(och.state.Fr1 - 2.116) < 0.02, `Open-channel Fr1 expected ~2.116, got ${och.state.Fr1}`);
assert(Math.abs(och.state.y2 - 1.140) < 0.02, `Open-channel sequent depth y2 expected ~1.140m, got ${och.state.y2}`);

// Benchmark 17: Wheatstone Bridge & INA Signal Conditioning (ASTM E251)
const wb = compute('wheatstone_bridge', { excitationV: 5.0, microstrain: 1000, gaugeFactor: 2.1, bridgeConfig: 1, inaGain: 200 }, 0, 0.016);
assert(Math.abs(wb.state.vBridgeMv - 2.622) < 0.01, `Quarter-bridge V_br expected ~2.622 mV, got ${wb.state.vBridgeMv}`);
assert(Math.abs(wb.state.vOut - 0.5244) < 0.01, `INA V_out expected ~0.5244 V, got ${wb.state.vOut}`);

// Benchmark 18: Solar PV MPPT Single-Diode Implicit Solver (rSeries & rShunt sensitivity)
const pvStc = compute('solar_pv', { irradiance: 1000, cellTemp: 25, seriesCells: 60, rSeries: 0.25, rShunt: 350 }, 0, 0.016);
assert(Math.abs(pvStc.state.Isc - 9.19) < 0.1, `Solar PV STC Isc expected ~9.20 A, got ${pvStc.state.Isc}`);
assert(Math.abs(pvStc.state.Voc - 37.8) < 0.3, `Solar PV STC Voc expected ~37.8 V, got ${pvStc.state.Voc}`);
const pvLowRs = compute('solar_pv', { irradiance: 1000, cellTemp: 25, seriesCells: 60, rSeries: 0.05, rShunt: 350 }, 0, 0.016);
const pvHighRs = compute('solar_pv', { irradiance: 1000, cellTemp: 25, seriesCells: 60, rSeries: 1.00, rShunt: 350 }, 0, 0.016);
assert(pvHighRs.state.Pmax < pvLowRs.state.Pmax - 30, `Higher rSeries must significantly reduce Pmax (${pvLowRs.state.Pmax.toFixed(1)} -> ${pvHighRs.state.Pmax.toFixed(1)})`);
assert(pvHighRs.state.FF < pvLowRs.state.FF, 'Higher rSeries must reduce Fill Factor');
const pvLowRsh = compute('solar_pv', { irradiance: 1000, cellTemp: 25, seriesCells: 60, rSeries: 0.25, rShunt: 50 }, 0, 0.016);
assert(pvLowRsh.state.Pmax < pvStc.state.Pmax, 'Lower rShunt must reduce Pmax');

// Benchmark 19: PN Junction Doping-Dependent Built-In Potential & Depletion Width
const pnZero = compute('pn_junction', { biasVoltage: 0, acceptorDoping: 16, donorDoping: 16, temp: 300 }, 0, 0.016);
assert(Math.abs(pnZero.state.vBi - 0.694) < 0.01, `PN Si 300K V_bi expected ~0.694 V, got ${pnZero.state.vBi}`);
assert(Math.abs(pnZero.state.wUm - 0.424) < 0.01, `PN Si 300K W_0 expected ~0.424 um, got ${pnZero.state.wUm}`);
const pnFwd = compute('pn_junction', { biasVoltage: 0.50, acceptorDoping: 16, donorDoping: 16, temp: 300 }, 0, 0.016);
assert(Math.abs(pnFwd.state.wUm - 0.224) < 0.01, `PN Si 300K W(0.5V) expected ~0.224 um, got ${pnFwd.state.wUm}`);
const pnLowNa = compute('pn_junction', { biasVoltage: 0, acceptorDoping: 14, donorDoping: 16, temp: 300 }, 0, 0.016);
const pnHighNa = compute('pn_junction', { biasVoltage: 0, acceptorDoping: 18, donorDoping: 16, temp: 300 }, 0, 0.016);
assert(pnHighNa.state.vBi > pnLowNa.state.vBi, 'Higher acceptorDoping must increase V_bi');
assert(pnHighNa.state.wUm < pnLowNa.state.wUm, 'Higher acceptorDoping must narrow depletion width W');
const pnLowNd = compute('pn_junction', { biasVoltage: 0, acceptorDoping: 16, donorDoping: 14, temp: 300 }, 0, 0.016);
const pnHighNd = compute('pn_junction', { biasVoltage: 0, acceptorDoping: 16, donorDoping: 18, temp: 300 }, 0, 0.016);
assert(pnHighNd.state.vBi > pnLowNd.state.vBi, 'Higher donorDoping must increase V_bi');
assert(pnHighNd.state.wUm < pnLowNd.state.wUm, 'Higher donorDoping must narrow depletion width W');

// Benchmark 20: Quantum Tunneling Finite-Barrier Transmission (barrierHeight & barrierWidth sensitivity)
const qtLowV0 = compute('quantum_tunneling', { barrierHeight: 0.15, barrierWidth: 2.8, wellWidth: 4.8, biasVoltage: 0.05, tempK: 300 }, 0, 0.016);
const qtHighV0 = compute('quantum_tunneling', { barrierHeight: 0.60, barrierWidth: 2.8, wellWidth: 4.8, biasVoltage: 0.05, tempK: 300 }, 0, 0.016);
assert(qtHighV0.state.tSingleInc < qtLowV0.state.tSingleInc, 'Higher barrierHeight must reduce single-barrier transmission T(E)');
assert(qtHighV0.state.E1_meV > qtLowV0.state.E1_meV, 'Higher barrierHeight must increase finite-well ground state E1');
const qtThinD = compute('quantum_tunneling', { barrierHeight: 0.25, barrierWidth: 1.5, wellWidth: 4.8, biasVoltage: 0.05, tempK: 300 }, 0, 0.016);
const qtThickD = compute('quantum_tunneling', { barrierHeight: 0.25, barrierWidth: 5.0, wellWidth: 4.8, biasVoltage: 0.05, tempK: 300 }, 0, 0.016);
assert(qtThickD.state.tSingleInc < 0.05 * qtThinD.state.tSingleInc, 'Wider barrierWidth must exponentially attenuate tunneling T(E)');
assert(qtThickD.state.transCoeff < qtThinD.state.transCoeff, 'Wider barrierWidth must reduce off-resonance RTD transmission');

// Task 3A.2 Consistency & Transparency Checks
assert.strictEqual(pvStc.state.ivSweep.length, 61, 'Solar PV worker ivSweep must have 61 points (60 steps)');
assert.strictEqual(pvStc.state.ivSweep[0].voltageV, 0, 'Solar PV ivSweep must start at V = 0');
assert(Math.abs(pvStc.state.ivSweep[60].voltageV - pvStc.state.Voc) < 0.01, 'Solar PV ivSweep end voltage must match Voc');
const maxSweepPower = Math.max(...pvStc.state.ivSweep.map(pt => pt.powerW));
assert(Math.abs(maxSweepPower - pvStc.state.Pmax) < 0.01, 'Solar PV Pmax must match ivSweep peak power');
const elecRenderer = fs.readFileSync('src/components/electrical/renderers.ts', 'utf8');
assert(elecRenderer.includes('p.ivSweep') && elecRenderer.includes('const steps = 60;'), 'renderSolarPv must consume worker ivSweep and match 60-step fallback');

assert(!dsp.includes('1e-6 * Math.exp(vStep / 0.035)'), 'PN junction inline I-V graph must not use hardcoded 1e-6 * exp(vStep/0.035)');
assert(dsp.includes('calcPnCurrentMa'), 'PN junction inline I-V graph must use unified calcPnCurrentMa');
const pnLowDopingFwd = compute('pn_junction', { biasVoltage: 0.45, acceptorDoping: 14, donorDoping: 14, temp: 300 }, 0, 0.016);
const pnHighDopingFwd = compute('pn_junction', { biasVoltage: 0.45, acceptorDoping: 18, donorDoping: 18, temp: 300 }, 0, 0.016);
assert(pnLowDopingFwd.state.currentMa > pnHighDopingFwd.state.currentMa, 'PN junction forward current must respond to doping via Is_A');
const pnColdFwd = compute('pn_junction', { biasVoltage: 0.50, acceptorDoping: 16, donorDoping: 16, temp: 250 }, 0, 0.016);
const pnWarmFwd = compute('pn_junction', { biasVoltage: 0.50, acceptorDoping: 16, donorDoping: 16, temp: 350 }, 0, 0.016);
assert(pnWarmFwd.state.currentMa > pnColdFwd.state.currentMa, 'PN junction forward current must respond to temperature');

const semiRenderer = fs.readFileSync('src/components/semiconductor/renderers.ts', 'utf8');
assert(semiRenderer.includes('ILLUSTRATIVE RTD NDR I-V CURVE'), 'Quantum tunneling renderer must label NDR curve as illustrative');
const qtRes = compute('quantum_tunneling', { barrierHeight: 0.25, barrierWidth: 2.8, wellWidth: 4.8, biasVoltage: 0.14, tempK: 300 }, 0, 0.016);
assert(qtRes.metrics.some(m => m.description.includes('Approx.') || m.description.includes('conceptual')), 'Quantum tunneling metrics must disclose approximate/conceptual RTD model');

// Benchmark 21: Distillation Column Analytical q-line Intersection & Pinch Detection
const dcSatLiq = compute('distillation_column', { refluxRatio: 2.2, feedComposition: 0.45, relativeVolatility: 2.4, feedCondition: 1.0 }, 0, 0.016);
assert(Math.abs(dcSatLiq.state.xq - 0.45) < 1e-4, 'Distillation q=1.0 xq expected 0.45');
assert(Math.abs(dcSatLiq.state.rMin - 1.3521) < 0.002, `Distillation q=1.0 Rmin expected ~1.3521, got ${dcSatLiq.state.rMin}`);
assert.strictEqual(dcSatLiq.state.isPinched, false, 'R=2.2 > Rmin must not be pinched');

const dcSatVap = compute('distillation_column', { refluxRatio: 3.2, feedComposition: 0.45, relativeVolatility: 2.4, feedCondition: 0.0 }, 0, 0.016);
assert(Math.abs(dcSatVap.state.yq - 0.45) < 1e-4, `Distillation q=0.0 yq expected 0.45, got ${dcSatVap.state.yq}`);
assert(Math.abs(dcSatVap.state.xq - 0.2542) < 0.001, `Distillation q=0.0 xq expected ~0.2542, got ${dcSatVap.state.xq}`);
assert(Math.abs(dcSatVap.state.rMin - 2.5541) < 0.002, `Distillation q=0.0 Rmin expected ~2.5541, got ${dcSatVap.state.rMin}`);

const dcTwoPhase = compute('distillation_column', { refluxRatio: 2.5, feedComposition: 0.45, relativeVolatility: 2.4, feedCondition: 0.5 }, 0, 0.016);
assert(Math.abs(dcTwoPhase.state.rMin - 1.8454) < 0.002, `Distillation q=0.5 Rmin expected ~1.8454, got ${dcTwoPhase.state.rMin}`);

const dcPinch = compute('distillation_column', { refluxRatio: 1.1, feedComposition: 0.45, relativeVolatility: 2.4, feedCondition: 1.0 }, 0, 0.016);
assert.strictEqual(dcPinch.state.isPinched, true, 'R=1.1 <= Rmin=1.3521 must flag pinch');

// Benchmark 22: Gas Absorption Kremser + Colburn NTU_OG (A = 1 limit & A < 1)
const gaNominal = compute('gas_absorption', { gasFlow: 18, liquidGasRatio: 2.8, inletGasConc: 8.0, henryConstant: 1.2 }, 0, 0.016);
assert(Math.abs(gaNominal.state.eff - 0.9804) < 0.001, `Gas absorption A=2.333 eff expected ~0.9804, got ${gaNominal.state.eff}`);
assert(Math.abs(gaNominal.state.NTU - 5.931) < 0.02, `Gas absorption A=2.333 Colburn NTU expected ~5.931, got ${gaNominal.state.NTU}`);
const gaUnity = compute('gas_absorption', { gasFlow: 18, liquidGasRatio: 1.2, inletGasConc: 8.0, henryConstant: 1.2 }, 0, 0.016);
assert(!Number.isNaN(gaUnity.state.eff) && Math.abs(gaUnity.state.eff - 0.80) < 1e-4, `Gas absorption A=1.0 eff expected 0.80, got ${gaUnity.state.eff}`);
assert(!Number.isNaN(gaUnity.state.NTU) && Math.abs(gaUnity.state.NTU - 4.0) < 1e-3, `Gas absorption A=1.0 NTU expected 4.0, got ${gaUnity.state.NTU}`);
const gaLowA = compute('gas_absorption', { gasFlow: 18, liquidGasRatio: 1.0, inletGasConc: 8.0, henryConstant: 2.0 }, 0, 0.016);
assert(gaLowA.state.eff < 0.50 && Math.abs(gaLowA.state.eff - 0.4839) < 0.001, `Gas absorption A=0.5 eff expected ~0.4839, got ${gaLowA.state.eff}`);
assert(Math.abs(gaLowA.state.NTU - 2.7726) < 0.01, `Gas absorption A=0.5 Colburn NTU expected ~2.7726, got ${gaLowA.state.NTU}`);

// Benchmark 23: Projectile Motion RK4 + Ground-Crossing Interpolation
const projVac = compute('projectile', { launchVelocity: 80, launchAngle: 45, launchHeight: 0, dragCoeff: 0, projectileMass: 2.0, crossSectionArea: 0.02 }, 0, 0.016);
assert(Math.abs(projVac.state.rangeDrag - projVac.state.rangeVac) < 0.01, `Vacuum RK4 range ${projVac.state.rangeDrag} must match analytical ${projVac.state.rangeVac}`);
assert(Math.abs(projVac.state.apogee - 163.1546) < 0.01, `Vacuum RK4 apogee expected ~163.1546, got ${projVac.state.apogee}`);
assert(Math.abs(projVac.state.tFlightDrag - 11.5368) < 0.002, `Vacuum RK4 flight time expected ~11.5368, got ${projVac.state.tFlightDrag}`);
const projHighDrag = compute('projectile', { launchVelocity: 300, launchAngle: 45, launchHeight: 0, dragCoeff: 0.47, projectileMass: 0.5, crossSectionArea: 0.05 }, 0, 0.016);
assert(Math.abs(projHighDrag.state.rangeDrag - 102.5253) < 0.02, `High-drag RK4 range expected ~102.5253, got ${projHighDrag.state.rangeDrag}`);
assert(Math.abs(projHighDrag.state.apogee - 62.1640) < 0.02, `High-drag RK4 apogee expected ~62.1640, got ${projHighDrag.state.apogee}`);

// Benchmark 24: PID Controller Derivative Filter, Conditional Anti-Windup & Reset
const instRenderer = fs.readFileSync('src/components/instrumentation/renderers.ts', 'utf8');
assert(instRenderer.includes('filteredDeriv') && instRenderer.includes('isSaturatedHigh'), 'renderPidLoop must implement derivative filtering and conditional anti-windup');
assert(dsp.includes("if (simulator.type === 'pid')") && dsp.includes('filteredDeriv: 0'), 'handleResetDefaults must reset pidStateRef');

// Benchmark 25: Transmission Line lineLength Input Impedance & Constant VSWR
const tlZero = compute('transmission_line', { loadImpedance: 100, lineImpedance: 50, frequency: 300, lineLength: 0 }, 0, 0.016);
const tlQtr = compute('transmission_line', { loadImpedance: 100, lineImpedance: 50, frequency: 300, lineLength: 0.25 }, 0, 0.016);
const tlHalf = compute('transmission_line', { loadImpedance: 100, lineImpedance: 50, frequency: 300, lineLength: 0.50 }, 0, 0.016);
assert(Math.abs(tlZero.state.zinR - 100) < 0.01 && Math.abs(tlZero.state.zinX) < 0.01, 'Zero-length line must yield Zin = ZL');
assert(Math.abs(tlQtr.state.zinR - 25) < 0.01 && Math.abs(tlQtr.state.zinX) < 0.01, 'Quarter-wave line must transform Zin = Z0^2 / ZL = 25 Ohm');
assert(Math.abs(tlHalf.state.zinR - 100) < 0.01 && Math.abs(tlHalf.state.zinX) < 0.01, 'Half-wave line must repeat Zin = ZL = 100 Ohm');
assert(Math.abs(tlZero.state.vswr - 2.0) < 0.01 && Math.abs(tlQtr.state.vswr - 2.0) < 0.01 && Math.abs(tlHalf.state.vswr - 2.0) < 0.01, 'Lossless VSWR must remain invariant with lineLength');

// Benchmark 26: Fourier Synthesis Deterministic Seeded Noise
const fClean = compute('fourier', { harmonicsCount: 7, fundamentalFreq: 50, waveformType: 0, noiseLevel: 0 }, 0, 0.016);
assert.strictEqual(fClean.state.noiseRms, 0, 'noiseLevel=0 must produce zero noise RMS');
const fNoisyA = compute('fourier', { harmonicsCount: 7, fundamentalFreq: 50, waveformType: 0, noiseLevel: 15 }, 0, 0.016);
const fNoisyB = compute('fourier', { harmonicsCount: 7, fundamentalFreq: 50, waveformType: 0, noiseLevel: 15 }, 0, 0.016);
assert.deepStrictEqual(fNoisyA.state.samples, fNoisyB.state.samples, 'Seeded Fourier noise must be deterministic');
const fNoisyHigh = compute('fourier', { harmonicsCount: 7, fundamentalFreq: 50, waveformType: 0, noiseLevel: 20 }, 0, 0.016);
assert(fNoisyHigh.state.noiseRms > fNoisyA.state.noiseRms && fNoisyHigh.state.effectiveThdPct > fClean.state.effectiveThdPct, 'Higher noiseLevel must increase noise RMS and THD+N');

// Benchmark 27: Orifice Meter Operating Bounds & Temperature Metadata
const omCold = compute('orifice_meter', { boreD: 60, flowRateQ: 45, fluidDensity: 1000, temp: 10 }, 0, 0.016);
const omHot = compute('orifice_meter', { boreD: 60, flowRateQ: 45, fluidDensity: 1000, temp: 90 }, 0, 0.016);
assert(omCold.state.deltaP_mbar > 0 && omHot.state.deltaP_mbar > 0 && omHot.state.tempC === 90, 'Orifice meter must remain positive and record tempC');

// Benchmark 28: Conditional Sensitivity & Valid Mathematical Invariance
const cmosSymLow = compute('cmos_inverter', { vdd: 3.3, vin: 1.65, betaRatio: 1.0, vthAbs: 0.4, switchFreqMhz: 100 }, 0, 0.016);
const cmosSymHigh = compute('cmos_inverter', { vdd: 3.3, vin: 1.65, betaRatio: 1.0, vthAbs: 1.0, switchFreqMhz: 100 }, 0, 0.016);
assert(Math.abs(cmosSymLow.state.Vm - cmosSymHigh.state.Vm) < 1e-9, 'Symmetric beta=1 CMOS inverter must cancel Vth in Vm');
const cmosAsymLow = compute('cmos_inverter', { vdd: 3.3, vin: 1.65, betaRatio: 2.5, vthAbs: 0.4, switchFreqMhz: 100 }, 0, 0.016);
const cmosAsymHigh = compute('cmos_inverter', { vdd: 3.3, vin: 1.65, betaRatio: 2.5, vthAbs: 1.0, switchFreqMhz: 100 }, 0, 0.016);
assert(cmosAsymHigh.state.Vm > cmosAsymLow.state.Vm, 'Asymmetric beta!=1 CMOS inverter must depend on vthAbs');
const opIntLow = compute('op_amp', { config: 2, rf: 10, rin: 2, vin: 2, freq: 100, vsupply: 15 }, 0, 0.016);
const opIntHigh = compute('op_amp', { config: 2, rf: 10, rin: 2, vin: 2, freq: 10000, vsupply: 15 }, 0, 0.016);
assert(opIntLow.state.gain > opIntHigh.state.gain, 'Op-amp integrator (config=2) gain must depend on freq');
const colLowImp = compute('column_buckling', { length: 6, axialLoad: 3500, kFactor: 1, elasticModulus: 200, momentOfInertia: 151, imperfection: 5 }, 0, 0.016);
const colHighImp = compute('column_buckling', { length: 6, axialLoad: 3500, kFactor: 1, elasticModulus: 200, momentOfInertia: 151, imperfection: 25 }, 0, 0.016);
assert(colHighImp.state.totalSwayMm > colLowImp.state.totalSwayMm, 'Column buckling totalSwayMm must scale with imperfection');

// Verify all simulators execute cleanly without NaN metrics at default params
for (const s of ALL_AVAILABLE_SIMULATORS) {
  const defaults = {};
  for (const p of s.parameters) defaults[p.id] = p.default;
  const res = compute(s.type, defaults, 0.5, 0.016);
  assert(res && Array.isArray(res.metrics) && res.metrics.length > 0, `${s.id} (${s.type}) returned empty worker metrics!`);
  for (const m of res.metrics) {
    assert(!String(m.value).includes('NaN'), `${s.id} metric "${m.label}" produced NaN!`);
  }
}

console.log(`2. Physics & International Standards Benchmarks: PASSED (17/17 benchmarks + ${ALL_AVAILABLE_SIMULATORS.length}/${ALL_AVAILABLE_SIMULATORS.length} NaN-free defaults)`);
