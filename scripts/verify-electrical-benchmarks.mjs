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

// 1. RLC RESONANCE (Series RLC)
const f0Exp = 1 / (2 * Math.PI * Math.sqrt(0.06 * 40e-6)); // 102.7336 Hz
const rlcRes = compute('rlc', { resistance: 25, inductance: 60, capacitance: 40, frequency: f0Exp }, 0, 0.016).state;
check('rlc-resonance', 'Resonant freq f0 (60mH, 40uF)', rlcRes.f0, f0Exp, 1e-3, 'Hz');
check('rlc-resonance', 'Impedance |Z| at resonance', rlcRes.Z, 25.0, 1e-3, 'Ohm');
check('rlc-resonance', 'Phase phi at resonance', rlcRes.phi, 0.0, 1e-4, 'rad');
check('rlc-resonance', 'Underdamped zeta (R=25)', rlcRes.zeta, (25 / 2) * Math.sqrt(40e-6 / 0.06), 1e-5, '');
const rlcCrit = compute('rlc', { resistance: 2 * Math.sqrt(0.04 / 10e-6), inductance: 40, capacitance: 10, frequency: 100 }, 0, 0.016).state;
check('rlc-resonance', 'Critical damping zeta=1', rlcCrit.zeta, 1.0, 1e-4, '');
const rlcOver = compute('rlc', { resistance: 150, inductance: 10, capacitance: 120, frequency: 100 }, 0, 0.016).state;
check('rlc-resonance', 'Overdamped zeta > 1', rlcOver.zeta > 1 ? 1 : 0, 1, 0, 'bool');
const rlcInd = compute('rlc', { resistance: 25, inductance: 60, capacitance: 40, frequency: 200 }, 0, 0.016).state;
check('rlc-resonance', 'Inductive phase > 0 above f0', rlcInd.phi > 0 ? 1 : 0, 1, 0, 'bool');

// 2. SALLEN-KEY FILTER (2nd-order LPF)
const skBw = compute('sallen_key', { cutoffFreq: 1000, qualityFactor: 0.70710678, gain: 1.0, testFreq: 1000 }, 0, 0.016).state;
check('sallen-key-filter', 'Butterworth -3dB at fc', skBw.gainDb, 20 * Math.log10(0.70710678), 1e-3, 'dB');
check('sallen-key-filter', 'Phase at cutoff fc', skBw.phaseDeg, -90.0, 1e-3, 'deg');
const skPeak = compute('sallen_key', { cutoffFreq: 2000, qualityFactor: 2.5, gain: 2.0, testFreq: 2000 }, 0, 0.016).state;
check('sallen-key-filter', 'High-Q gain at fc (2*2.5=5)', skPeak.gainDb, 20 * Math.log10(5.0), 1e-3, 'dB');
check('sallen-key-filter', 'Damping zeta = 1/(2Q)', skPeak.damping, 0.2, 1e-4, '');
const skDc = compute('sallen_key', { cutoffFreq: 5000, qualityFactor: 0.707, gain: 3.0, testFreq: 50 }, 0, 0.016).state;
check('sallen-key-filter', 'Near-DC passband gain (Av=3)', skDc.gainDb, 20 * Math.log10(3.0), 0.01, 'dB');
const skRolloff = compute('sallen_key', { cutoffFreq: 1000, qualityFactor: 0.707, gain: 1.0, testFreq: 10000 }, 0, 0.016).state;
check('sallen-key-filter', '2nd-order -40dB/dec rolloff at 10*fc', skRolloff.gainDb, -40.0, 0.2, 'dB');

// 3. RC / RL TRANSIENT
const rcState = compute('rc_transient', { circuitType: 0, resistance: 100, reactanceVal: 100, vSource: 10, switchingFreq: 5 }, 0, 0.016).state;
check('rc-rl-transient', 'RC tau = R*C (100 Ohm, 100 uF)', rcState.tau, 0.01, 1e-6, 's');
check('rc-rl-transient', 'RC initial vc(0) = 0', rcState.waveV[0], 0.0, 1e-6, 'V');
check('rc-rl-transient', 'RC initial ic(0) = V0/R = 100mA', rcState.waveI[0], 100.0, 1e-3, 'mA');
check('rc-rl-transient', 'RC 63.2% step at t=tau (idx=5)', rcState.waveV[5], 10 * (1 - Math.exp(-1)), 1e-3, 'V');
check('rc-rl-transient', 'RC 99.3% step at t=5*tau (idx=25)', rcState.waveV[25], 10 * (1 - Math.exp(-5)), 1e-3, 'V');
const rlState = compute('rc_transient', { circuitType: 1, resistance: 50, reactanceVal: 250, vSource: 10, switchingFreq: 1 }, 0, 0.016).state;
check('rc-rl-transient', 'RL tau = L/R (250 mH, 50 Ohm)', rlState.tau, 0.005, 1e-6, 's');
check('rc-rl-transient', 'RL steady-state Imax (idx=49)', rlState.waveI[49], 200.0, 0.1, 'mA');

// 4. TRANSFORMER OC / SC TEST
const trState = compute('transformer_test', { voc: 230, ioc: 1.2, poc: 85, vsc: 24, isc: 10, psc: 140, loadPowerFactor: 0.85 }, 0, 0.016).state;
check('transformer-oc-sc-test', 'Core resistance Rc', trState.Rc, 230 / (85 / 230), 0.05, 'Ohm');
check('transformer-oc-sc-test', 'Magnetizing reactance Xm', trState.Xm, 230 / Math.sqrt(1.2 * 1.2 - Math.pow(85 / 230, 2)), 0.05, 'Ohm');
check('transformer-oc-sc-test', 'Equivalent resistance Req', trState.Req, 1.40, 1e-4, 'Ohm');
check('transformer-oc-sc-test', 'Equivalent reactance Xeq', trState.Xeq, Math.sqrt(2.4 * 2.4 - 1.4 * 1.4), 1e-4, 'Ohm');
check('transformer-oc-sc-test', 'Efficiency eta (PF=0.85)', trState.eta, (1955 / 2180) * 100, 0.01, '%');
check('transformer-oc-sc-test', 'Voltage regulation %VR', trState.vRegPct, ((10 * (1.4 * 0.85 + Math.sqrt(3.8) * Math.sqrt(1 - 0.85 * 0.85))) / 230) * 100, 0.01, '%');

// 5. DC MOTOR SPEED CONTROL
const dcNom = compute('dc_motor', { armatureVoltage: 220, fieldCurrentRel: 1.0, extArmatureR: 0, loadTorque: 25 }, 0, 0.016).state;
const dcIaExp = 25 / 1.05;
const dcEbExp = 220 - dcIaExp * 0.6;
const dcOmegaExp = dcEbExp / 1.05;
check('dc-motor-speed-control', 'Armature current Ia = TL/Kt', dcNom.Ia, dcIaExp, 1e-4, 'A');
check('dc-motor-speed-control', 'Back-EMF Eb = Va - Ia*Ra', dcNom.Eb, dcEbExp, 1e-3, 'V');
check('dc-motor-speed-control', 'Steady-state speed omega', dcNom.omega, dcOmegaExp, 1e-3, 'rad/s');
const dcStall = compute('dc_motor', { armatureVoltage: 50, fieldCurrentRel: 1.0, extArmatureR: 1.0, loadTorque: 50 }, 0, 0.016).state;
check('dc-motor-speed-control', 'Stall boundary omega=0', dcStall.omega, 0.0, 1e-6, 'rad/s');
const dcHighR = compute('dc_motor', { armatureVoltage: 220, fieldCurrentRel: 1.0, extArmatureR: 4.0, loadTorque: 25 }, 0, 0.016).state;
check('dc-motor-speed-control', 'Higher Ra reduces speed', dcHighR.rpm < dcNom.rpm ? 1 : 0, 1, 0, 'bool');

// 6. INDUCTION MOTOR TORQUE-SLIP (Simplified Thevenin model without magnetizing branch)
const imState = compute('induction_motor', { appliedVoltage: 400, poles: 4, rStator: 0.4, xStator: 0.8, rRotor: 0.35, xRotor: 0.75, slip: 0.04 }, 0, 0.016).state;
const wsExp = 50 * Math.PI;
const v1ph = 400 / Math.sqrt(3);
const xeqIm = 1.55;
const smaxExp = 0.35 / Math.hypot(0.4, xeqIm);
const tmaxExp = (3 * v1ph * v1ph) / (2 * wsExp * (0.4 + Math.hypot(0.4, xeqIm)));
const tstartExp = (3 * v1ph * v1ph * 0.35) / (wsExp * (0.75 * 0.75 + xeqIm * xeqIm));
const i2Exp = v1ph / Math.hypot(0.4 + 0.35 / 0.04, xeqIm);
const topExp = (3 * i2Exp * i2Exp * (0.35 / 0.04)) / wsExp;
check('induction-motor-torque-slip', 'Synchronous speed Ns (4-pole, 50Hz)', imState.Ns, 1500, 1e-4, 'RPM');
check('induction-motor-torque-slip', 'Rotor speed Nr (s=0.04)', imState.Nr, 1440, 1e-4, 'RPM');
check('induction-motor-torque-slip', 'Slip at max torque sMax', imState.sMax, smaxExp, 1e-4, '');
check('induction-motor-torque-slip', 'Breakdown torque Tmax', imState.Tmax, tmaxExp, 0.05, 'Nm');
check('induction-motor-torque-slip', 'Starting torque Tstart', imState.Tstart, tstartExp, 0.05, 'Nm');
check('induction-motor-torque-slip', 'Operating torque T_op (s=0.04)', imState.T_op, topExp, 0.05, 'Nm');
const imDoubleR2 = compute('induction_motor', { appliedVoltage: 400, poles: 4, rStator: 0.4, xStator: 0.8, rRotor: 0.70, xRotor: 0.75, slip: 0.04 }, 0, 0.016).state;
check('induction-motor-torque-slip', 'Tmax invariant with R2', imDoubleR2.Tmax, imState.Tmax, 1e-4, 'Nm');

// 7. 4-20 mA CURRENT LOOP
for (const [pv, expMa] of [[0, 4.0], [2.5, 8.0], [5.0, 12.0], [7.5, 16.0], [10.0, 20.0]]) {
  const cl = compute('current_loop', { processPressure: pv, wireResistance: 25, loadResistance: 250, supplyVoltage: 24 }, 0, 0.016).state;
  check('current-loop', `Loop current at P=${pv} bar`, cl.loopMa, expMa, 1e-3, 'mA');
}
const clFull = compute('current_loop', { processPressure: 10, wireResistance: 25, loadResistance: 250, supplyVoltage: 24 }, 0, 0.016).state;
check('current-loop', 'Terminal voltage at 20mA', clFull.vTerm, 18.5, 1e-3, 'V');
check('current-loop', 'Compliance margin above 11.5V', clFull.margin, 7.0, 1e-3, 'V');
const clOverR = compute('current_loop', { processPressure: 10, wireResistance: 600, loadResistance: 250, supplyVoltage: 24 }, 0, 0.016).state;
check('current-loop', 'Over-resistance flags negative margin', clOverR.margin < 0 ? 1 : 0, 1, 0, 'bool');
const clZeroR = compute('current_loop', { processPressure: 10, wireResistance: 0, loadResistance: 250, supplyVoltage: 24 }, 0, 0.016).state;
check('current-loop', 'Zero wireResistance=0 preserves Vterm=19V', clZeroR.vTerm, 19.0, 1e-3, 'V');
const clNullPv = compute('current_loop', { processPressure: null, wireResistance: null, loadResistance: 250, supplyVoltage: 24 }, 0, 0.016).state;
check('current-loop', 'Null processPressure defaults to 6.5 bar (14.4mA)', clNullPv.loopMa, 14.4, 1e-3, 'mA');
check('current-loop', 'Null wireResistance defaults to 25 Ohm (Vterm=20.04V)', clNullPv.vTerm, 20.04, 1e-3, 'V');

const distinctSims = new Set(results.map(r => r.sim));
const passed = results.filter(r => r.pass).length;
const failed = results.filter(r => !r.pass);

console.log(`=== Phase 4.2A Electrical Analytical Benchmarks ===`);
console.log(`Distinct Simulators: ${distinctSims.size}/7 | Assertions: ${totalAssertions} | Passed: ${passed} | Failed: ${failed.length}\n`);
for (const r of results) {
  const status = r.pass ? 'PASS' : 'FAIL';
  console.log(`[${status}] ${r.sim} | ${r.name} | exp=${r.expected.toFixed(4)} ${r.unit} | act=${r.actual.toFixed(4)} ${r.unit} | err=${r.err.toExponential(2)} | tol=${r.tol}`);
}

if (failed.length > 0) {
  console.error(`\nDetected ${failed.length} failed benchmark assertion(s).`);
  process.exitCode = 1;
}
