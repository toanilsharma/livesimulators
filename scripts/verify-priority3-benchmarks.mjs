import fs from 'fs';
import vm from 'vm';
import assert from 'assert';

const srcWorker = fs.readFileSync('src/math.worker.js', 'utf8');
const sandbox = {
  self: { postMessage: () => {} },
  Math,
  Number,
  Array,
  Object,
  Float64Array,
  console,
};
vm.createContext(sandbox);
vm.runInContext(srcWorker, sandbox);
const compute = sandbox.computeSimulation;
assert.strictEqual(typeof compute, 'function', 'computeSimulation not found in math.worker.js');

const results = [];
let totalAssertions = 0;

function check(sim, name, actual, expected, tol, unit = '') {
  totalAssertions++;
  const err = Math.abs(actual - expected);
  const pass = Number.isFinite(actual) && err <= tol;
  results.push({ sim, name, expected, actual, err, tol, unit, pass });
  return pass;
}

// 1. FOUR-BAR MECHANISM (Grashof Criterion)
const fbGrashof = compute('four_bar', { groundL: 130, crankR: 40, couplerL: 120, rockerL: 90, rpm: 20 }, 0, 0.016).state;
check('four-bar-mechanism', 'Grashof Class I (40+130 <= 120+90)', fbGrashof.isGrashof ? 1 : 0, 1, 0, 'bool');
check('four-bar-mechanism', 'Shortest link s=40', fbGrashof.s, 40, 1e-6, 'mm');
const fbNonGrashof = compute('four_bar', { groundL: 130, crankR: 80, couplerL: 100, rockerL: 90, rpm: 20 }, 0, 0.016).state;
check('four-bar-mechanism', 'Non-Grashof (80+130 > 100+90)', fbNonGrashof.isGrashof ? 1 : 0, 0, 0, 'bool');

// 2. REFRIGERATION & HEAT PUMP (1st & 2nd Law Thermodynamics)
const ref = compute('refrigeration_cycle', { evapTemp: -5, condTemp: 45, subcooling: 5, superheat: 6, compressorEff: 75, coolingCapacityKw: 10 }, 0, 0.016).state;
check('refrigeration-heat-pump', '1st Law qCond = qEvap + wComp', ref.qCond, ref.qEvap + ref.wComp, 1e-6, 'kJ/kg');
check('refrigeration-heat-pump', '2nd Law COP_R < COP_Carnot', ref.copR < ref.copCarnot ? 1 : 0, 1, 0, 'bool');
check('refrigeration-heat-pump', 'COP_HP = COP_R + 1', ref.copHp, ref.copR + 1.0, 1e-6, '');
const refHiEff = compute('refrigeration_cycle', { evapTemp: -5, condTemp: 45, subcooling: 5, superheat: 6, compressorEff: 90, coolingCapacityKw: 10 }, 0, 0.016).state;
check('refrigeration-heat-pump', 'Higher compressorEff increases COP_R', refHiEff.copR > ref.copR ? 1 : 0, 1, 0, 'bool');

// 3. SEISMIC BASE ISOLATION
const seis = compute('seismic', { pga: 0.4, frequency: 1.8, leadCore: 120, damping: 18 }, 0, 0.016).state;
check('seismic-base-isolation', 'Isolated period Tn > fixed 0.45s', seis.tnIsolated, 0.45 * Math.sqrt(180 / 120) * 2.4, 1e-4, 's');
const seis2x = compute('seismic', { pga: 0.8, frequency: 1.8, leadCore: 120, damping: 18 }, 0, 0.016).state;
check('seismic-base-isolation', 'Roof drift scales linearly with PGA', seis2x.roofDrift, 2 * seis.roofDrift, 1e-4, 'mm');

// 4. SiC SWITCHING
const sic = compute('sic_switching', { busVoltage: 600, loadCurrent: 35, gateResistance: 5, strayInductance: 15 }, 0, 0.016).state;
check('sic-switching', 'Inductive overshoot Vpeak = Vdc + Ls*di/dt', sic.Vpeak, 600 + 15 * sic.didt_Ans, 1e-4, 'V');
const sicHiRg = compute('sic_switching', { busVoltage: 600, loadCurrent: 35, gateResistance: 30, strayInductance: 15 }, 0, 0.016).state;
check('sic-switching', 'Higher Rg increases E_on switching loss', sicHiRg.Eon_mJ > sic.Eon_mJ ? 1 : 0, 1, 0, 'bool');

// 5. IGBT THERMAL
const igbt = compute('igbt_thermal', { switchingFreq: 12, collectorCurrent: 90, dutyCycle: 0.55, heatsinkRth: 0.22 }, 0, 0.016).state;
const pTotExp = 1.75 * 90 * 0.55 + 0.011 * 12000;
const tjExp = 40.0 + pTotExp * (0.22 + 0.08 + 0.18);
check('igbt-thermal', 'Total power loss Ptot', igbt.Ptot, pTotExp, 0.01, 'W');
check('igbt-thermal', 'Junction temp Tj = Ta + Ptot*Rth_ja', igbt.Tj, tjExp, 0.01, 'C');
check('igbt-thermal', 'SOA margin = 175 - Tj', igbt.margin, 175 - tjExp, 0.01, 'C');

// 6. MOSFET CHANNEL
const mosCut = compute('mosfet_channel', { gateVoltage: 0.0, drainVoltage: 1.2, oxideThickness: 3.2, substrateDoping: 17 }, 0, 0.016).state;
check('mosfet-channel', 'Cutoff regime (Vgs=0 < Vth) Id=0', mosCut.Id_mA, 0.0, 1e-6, 'mA');
const mosLin = compute('mosfet_channel', { gateVoltage: 2.5, drainVoltage: 0.2, oxideThickness: 3.2, substrateDoping: 17 }, 0, 0.016).state;
check('mosfet-channel', 'Linear triode regime (Vds < Vov)', mosLin.isSaturation ? 1 : 0, 0, 0, 'bool');
const mosSat = compute('mosfet_channel', { gateVoltage: 2.5, drainVoltage: 3.0, oxideThickness: 3.2, substrateDoping: 17 }, 0, 0.016).state;
check('mosfet-channel', 'Saturation regime (Vds >= Vov)', mosSat.isSaturation ? 1 : 0, 1, 0, 'bool');
check('mosfet-channel', 'Saturation Id > Linear Id', mosSat.Id_mA > mosLin.Id_mA ? 1 : 0, 1, 0, 'bool');

// 7. CONTROL VALVE (IEC 60534 Choked Flow & Cavitation)
const cvChoke1 = compute('control_valve', { openingPct: 60, inletPressure: 6.0, outletPressure: 0.5, maxCv: 50 }, 0, 0.016).state;
const cvChoke2 = compute('control_valve', { openingPct: 60, inletPressure: 6.0, outletPressure: 1.0, maxCv: 50 }, 0, 0.016).state;
check('control-valve', 'Choked flow caps Q (P2=0.5 == P2=1.0)', cvChoke1.Q, cvChoke2.Q, 1e-4, 'm3/h');
check('control-valve', 'Cavitation index sigmaC at P1=6, P2=0.5', cvChoke1.sigmaC, (6.0 - 0.023) / 5.5, 1e-4, '');

// 8. PHOTOELECTRIC EFFECT (Above-Threshold Einstein Equation)
const peAbove = compute('photoelectric', { wavelength: 380, intensity: 60, targetMaterial: 2, retardingVoltage: 0 }, 0, 0.016).state;
const hNuExp = (4.135667696e-15 * 2.99792458e8) / 380e-9;
check('photoelectric-effect', 'Photon energy hv at 380 nm', peAbove.photonE_eV, hNuExp, 1e-4, 'eV');
check('photoelectric-effect', 'Max kinetic energy Kmax = hv - Phi(Na)', peAbove.Kmax_eV, hNuExp - 2.36, 1e-4, 'eV');
const peRet = compute('photoelectric', { wavelength: 380, intensity: 60, targetMaterial: 2, retardingVoltage: -1.5 }, 0, 0.016).state;
check('photoelectric-effect', 'Retarding V=-1.5V < -Vstop zeroes current', peRet.photocurrent_uA, 0.0, 1e-6, 'uA');

const distinctSims = new Set(results.map(r => r.sim));
const passed = results.filter(r => r.pass).length;
const failed = results.filter(r => !r.pass);

console.log(`=== Phase 4.2D Priority 3 Empirical & Semiconductor Benchmarks ===`);
console.log(`Distinct Simulators: ${distinctSims.size}/8 | Assertions: ${totalAssertions} | Passed: ${passed} | Failed: ${failed.length}\n`);
for (const r of results) {
  const status = r.pass ? 'PASS' : 'FAIL';
  console.log(`[${status}] ${r.sim} | ${r.name} | exp=${r.expected.toFixed(4)} ${r.unit} | act=${r.actual.toFixed(4)} ${r.unit} | err=${r.err.toExponential(2)} | tol=${r.tol}`);
}

if (failed.length > 0) {
  console.error(`\nDetected ${failed.length} failed benchmark assertion(s).`);
  process.exitCode = 1;
}
