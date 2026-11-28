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
console.log('1. Structural & Parameter Integrity: PASSED (0 errors across 44 simulators)');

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

// Verify all 44 simulators execute cleanly without NaN metrics at default params
for (const s of ALL_AVAILABLE_SIMULATORS) {
  const defaults = {};
  for (const p of s.parameters) defaults[p.id] = p.default;
  const res = compute(s.type, defaults, 0.5, 0.016);
  assert(res && Array.isArray(res.metrics) && res.metrics.length > 0, `${s.id} (${s.type}) returned empty worker metrics!`);
  for (const m of res.metrics) {
    assert(!String(m.value).includes('NaN'), `${s.id} metric "${m.label}" produced NaN!`);
  }
}

console.log('2. Physics & International Standards Benchmarks: PASSED (9/9 benchmarks + 44/44 NaN-free defaults)');
