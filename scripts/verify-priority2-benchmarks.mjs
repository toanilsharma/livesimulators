import fs from 'fs';
import vm from 'vm';
import assert from 'assert';
import { stepPidLoop } from '../src/components/instrumentation/renderers.ts';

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

// 1. HARMONIC OSCILLATOR
const fnExp = Math.sqrt(350 / 5) / (2 * Math.PI);
const zetaExp = 8 / (2 * Math.sqrt(350 * 5));
const harm = compute('harmonic', { mass: 5, stiffness: 350, dampingC: 8, driveFreq: fnExp }, 0, 0.016).state;
check('harmonic-oscillator', 'Natural freq fn', harm.fn, fnExp, 1e-4, 'Hz');
check('harmonic-oscillator', 'Damping ratio zeta', harm.zeta, zetaExp, 1e-5, '');
check('harmonic-oscillator', 'Resonance mag M = 1/(2*zeta)', harm.M, 1 / (2 * zetaExp), 1e-3, '');
check('harmonic-oscillator', 'Resonance phase phi = pi/2', harm.phi, Math.PI / 2, 1e-3, 'rad');

// 2. SPUR GEAR MESH
const sg = compute('spur_gear', { moduleM: 4, teethPinion: 18, teethGear: 48, pressureAngle: 20, inputRpm: 600 }, 0, 0.016).state;
check('spur-gear-mesh', 'Gear ratio z2/z1', sg.gearRatio, 48 / 18, 1e-4, '');
check('spur-gear-mesh', 'Center distance C = m(z1+z2)/2', sg.C, 132.0, 1e-4, 'mm');
check('spur-gear-mesh', 'Pitch line velocity Vp', sg.pitchVel, (Math.PI * 72 * 600) / 60000, 1e-4, 'm/s');
const alphaRad = (20 * Math.PI) / 180;
const crExp = (Math.sqrt(40 * 40 - Math.pow(36 * Math.cos(alphaRad), 2)) + Math.sqrt(100 * 100 - Math.pow(96 * Math.cos(alphaRad), 2)) - 132 * Math.sin(alphaRad)) / (Math.PI * 4 * Math.cos(alphaRad));
check('spur-gear-mesh', 'Contact ratio CR', sg.CR, crExp, 1e-4, '');

// 3. OTTO & DIESEL CYCLES
const otto = compute('otto_cycle', { cycleType: 0, compressionRatio: 9.5, displacement: 2.0, rpm: 2400, pInlet: 1.0, tMax: 2200 }, 0, 0.016).state;
check('otto-diesel-cycle', 'Otto thermal efficiency (r=9.5)', otto.eta_th, 1 - Math.pow(9.5, -0.4), 1e-4, '');
const diesel = compute('otto_cycle', { cycleType: 1, compressionRatio: 17.0, displacement: 2.0, rpm: 2400, pInlet: 1.0, tMax: 2200 }, 0, 0.016).state;
const t2D = 300 * Math.pow(17, 0.4);
const rcD = 2200 / t2D;
const etaDExp = 1 - (1 / Math.pow(17, 0.4)) * ((Math.pow(rcD, 1.4) - 1) / (1.4 * (rcD - 1)));
check('otto-diesel-cycle', 'Diesel thermal efficiency (r=17)', diesel.eta_th, etaDExp, 1e-4, '');

// 4. CENTRIFUGAL PUMP CURVES
const cp1 = compute('centrifugal_pump', { pumpSpeed: 1750, impellerDia: 220, staticHead: 15, systemResistanceK: 0.004 }, 0, 0.016).state;
const kpPump = (42 * 0.75) / (95 * 95);
const qopExp = Math.sqrt((42 - 15) / (kpPump + 0.004));
check('centrifugal-pump-curves', 'Operating flow Qop', cp1.Qop, qopExp, 0.01, 'm3/h');
check('centrifugal-pump-curves', 'Operating head Hop', cp1.Hop, 15 + 0.004 * qopExp * qopExp, 0.01, 'm');
const cp2 = compute('centrifugal_pump', { pumpSpeed: 3500, impellerDia: 220, staticHead: 15, systemResistanceK: 0.004 }, 0, 0.016).state;
check('centrifugal-pump-curves', 'Affinity law H0 ~ N^2 (2x speed -> 4x H0)', cp2.H0, 4 * cp1.H0, 1e-4, 'm');
check('centrifugal-pump-curves', 'Affinity law Qmax ~ N (2x speed -> 2x Qmax)', cp2.Qmax, 2 * cp1.Qmax, 1e-4, 'm3/h');

// 5. BODE & NYQUIST STABILITY
const bd = compute('bode_plot', { gainK: 2.0, naturalFreq: 10.0, dampingRatio: 0.4, timeDelay: 0.05, probeFreq: 10.0 }, 0, 0.016).state;
check('bode-nyquist-stability', 'Probe mag at wn = K/(2*zeta) in dB', bd.probeMagDb, 20 * Math.log10(2.0 / 0.8), 1e-4, 'dB');
check('bode-nyquist-stability', 'Probe phase at wn = -90 - wn*Td*180/pi', bd.probePhiDeg, -90 - (10 * 0.05 * 180) / Math.PI, 1e-3, 'deg');
const bdNoDelay = compute('bode_plot', { gainK: 2.0, naturalFreq: 10.0, dampingRatio: 0.4, timeDelay: 0, probeFreq: 10.0 }, 0, 0.016).state;
check('bode-nyquist-stability', 'Zero delay 2nd-order stable & gm=null', (bdNoDelay.isStable && bdNoDelay.gm_db === null) ? 1 : 0, 1, 0, 'bool');

// 6. ROOT LOCUS PLOTTER
const rl = compute('root_locus', { gainK: 5.0, pole1: 0, pole2: -2, pole3: -5, zero1: -4 }, 0, 0.016).state;
check('root-locus-plotter', 'Asymptote centroid sigmaA', rl.sigmaA, -1.5, 1e-6, '');
const c2 = -(0 - 2 - 5), c1 = (0 + 10 + 0) + 5, c0 = 0 - 5 * (-4); // s^3 + 7s^2 + 15s + 20 = 0
const r2 = rl.root2;
const polyRe = (r2.re ** 3 - 3 * r2.re * r2.im ** 2) + c2 * (r2.re ** 2 - r2.im ** 2) + c1 * r2.re + c0;
const polyIm = (3 * r2.re ** 2 * r2.im - r2.im ** 3) + c2 * (2 * r2.re * r2.im) + c1 * r2.im;
check('root-locus-plotter', 'Characteristic polynomial residual |P(root2)|', Math.hypot(polyRe, polyIm), 0.0, 1e-8, '');

// 7. MOHR CIRCLE SOIL
const mc = compute('mohr_circle', { sigmaX: 140, sigmaY: 50, tauXy: 35, theta: 30 }, 0, 0.016).state;
const rMohr = Math.hypot(45, 35);
check('mohr-circle-soil', 'Major principal stress sigma1', mc.s1, 95 + rMohr, 1e-4, 'kPa');
check('mohr-circle-soil', 'Minor principal stress sigma2', mc.s2, 95 - rMohr, 1e-4, 'kPa');
check('mohr-circle-soil', 'Trace invariant s1 + s2 = sx + sy', mc.s1 + mc.s2, 190.0, 1e-6, 'kPa');
const mcRot = compute('mohr_circle', { sigmaX: 140, sigmaY: 50, tauXy: 35, theta: 75 }, 0, 0.016).state;
check('mohr-circle-soil', 'Principal stress invariant under theta', mcRot.s1, mc.s1, 1e-6, 'kPa');

// 8. CSTR KINETICS (Steady-State Mass & Energy Residuals)
const cstr = compute('cstr', { feedTemp: 300, coolantTemp: 295, flowRate: 15, activationEnergy: 8000 }, 0, 0.016).state;
const tauC = 100 / 15;
const kC = (1.2e8 / 60) * Math.exp(-8000 / cstr.estT);
const massRes = Math.abs(cstr.conv - (kC * tauC) / (1 + kC * tauC));
const energyT = (300 / tauC + 0.08 * 295 + 140 * (cstr.conv / tauC)) / (1 / tauC + 0.08);
check('cstr-kinetics', 'Steady-state mass balance residual', massRes, 0.0, 1e-4, '');
check('cstr-kinetics', 'Steady-state energy balance residual', Math.abs(cstr.estT - energyT), 0.0, 0.05, 'K');

// 9. PID CONTROLLER STEP (stepPidLoop)
const pidSim = {
  pv: 30, integral: 0, lastError: 0, lastPv: 30, filteredDeriv: 0,
  historyPv: new Array(80).fill(30), historySp: new Array(80).fill(65), historyMv: new Array(80).fill(50),
};
// Check zero derivative kick on setpoint jump
stepPidLoop(pidSim, 85, 2.4, 8, 0.5, 10, 0.05);
check('pid-tuning', 'Zero derivative kick on SP step (filteredDeriv=0)', pidSim.filteredDeriv ?? 0, 0.0, 1e-9, '');
// Check closed-loop convergence to SP=65 (60s settling window)
for (let k = 0; k < 1200; k++) stepPidLoop(pidSim, 65, 2.4, 8, 0.5, 10, 0.05);
check('pid-tuning', 'Closed-loop convergence to SP=65%', pidSim.pv, 65.0, 0.5, '%');
// Check conditional anti-windup under MV=100% saturation
const pidSat = {
  pv: 10, integral: 5, lastError: 80, lastPv: 10, filteredDeriv: 0,
  historyPv: new Array(80).fill(10), historySp: new Array(80).fill(90), historyMv: new Array(80).fill(100),
};
stepPidLoop(pidSat, 90, 10, 8, 0, 10, 0.05);
check('pid-tuning', 'Anti-windup freezes integral at MV=100%', pidSat.integral, 5.0, 1e-9, '');

const distinctSims = new Set(results.map(r => r.sim));
const passed = results.filter(r => r.pass).length;
const failed = results.filter(r => !r.pass);

console.log(`=== Phase 4.2C Priority 2 Analytical & Numerical Benchmarks ===`);
console.log(`Distinct Simulators: ${distinctSims.size}/9 | Assertions: ${totalAssertions} | Passed: ${passed} | Failed: ${failed.length}\n`);
for (const r of results) {
  const status = r.pass ? 'PASS' : 'FAIL';
  console.log(`[${status}] ${r.sim} | ${r.name} | exp=${r.expected.toFixed(4)} ${r.unit} | act=${r.actual.toFixed(4)} ${r.unit} | err=${r.err.toExponential(2)} | tol=${r.tol}`);
}

if (failed.length > 0) {
  console.error(`\nDetected ${failed.length} failed benchmark assertion(s).`);
  process.exitCode = 1;
}
