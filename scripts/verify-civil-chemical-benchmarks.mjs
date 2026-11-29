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

// 1. BEAM BENDING (Simply Supported Beam: Point Load + UDL)
const bm = compute('beam_deflection', { span: 6, pointLoad: 45, loadPos: 3, udl: 12 }, 0, 0.016).state;
check('beam-bending', 'Left reaction R1', bm.R1, 58.5, 1e-3, 'kN');
check('beam-bending', 'Equilibrium R1 + R2 = P + qL', bm.R1 + bm.R2, 117.0, 1e-3, 'kN');
check('beam-bending', 'Peak bending moment maxM', bm.maxM, 121.5, 1e-3, 'kN*m');
const E_bm = 200e9, I_bm = 84.9e-6;
const deltaTrueMm = ((45000 * 3 * (3 * 36 - 4 * 9)) / (48 * E_bm * I_bm) + (5 * 12000 * Math.pow(6, 4)) / (384 * E_bm * I_bm)) * 1000;
check('beam-bending', 'Midspan deflection (SI P=45000N + UDL)', bm.delta_mid, deltaTrueMm, 0.1, 'mm');
const bmNoPoint = compute('beam_deflection', { span: 6, pointLoad: 0, loadPos: 3, udl: 12 }, 0, 0.016).state;
check('beam-bending', 'Pure UDL R1 (pointLoad=0)', bmNoPoint.R1, 36.0, 1e-3, 'kN');

// 2. TRUSS BRIDGE (6-Bay Truss Statics & Euler Buckling)
const tr = compute('truss', { span: 24, height: 4.5, liveLoad: 80, deadLoad: 15 }, 0, 0.016).state;
const rLeftExp = 15 * 24 / 2 + 80 * 0.65; // 232 kN
const maxTensExp = rLeftExp * (24 / (4 * 4.5));
const maxCompExp = rLeftExp * Math.hypot(1, 4 / 4.5);
const pCrExp = (Math.PI * Math.PI * 200e9 * 11.5e-6) / ((16 + 20.25) * 1000);
check('truss-bridge', 'Support reaction R_left', tr.R_left, rLeftExp, 1e-3, 'kN');
check('truss-bridge', 'Max chord tension', tr.maxTension, maxTensExp, 0.01, 'kN');
check('truss-bridge', 'Max web compression', tr.maxComp, maxCompExp, 0.01, 'kN');
check('truss-bridge', 'Diagonal Euler buckling P_cr', tr.P_cr, pCrExp, 0.05, 'kN');
check('truss-bridge', 'Buckling safety factor', tr.bucklingFactor, pCrExp / maxCompExp, 1e-3, 'x');

// 3. HEAT EXCHANGER (Counterflow epsilon-NTU)
const hx = compute('heat_exchanger', { hotInletTemp: 140, coldInletTemp: 25, hotFlowRate: 6.5, coldFlowRate: 10.0 }, 0, 0.016).state;
const Ch = 6.5 * 4.18, Cc = 10.0 * 4.18, Cr = Ch / Cc, NTU = 28.0 / Ch;
const expHx = Math.exp(-NTU * (1 - Cr));
const effHxExp = (1 - expHx) / (1 - Cr * expHx);
const Q_hxExp = effHxExp * Ch * (140 - 25);
check('heat-exchanger', 'Effectiveness epsilon', hx.eff, effHxExp, 1e-4, '');
check('heat-exchanger', 'Heat duty Q', hx.Q_kW, Q_hxExp, 0.05, 'kW');
check('heat-exchanger', 'Hot outlet Th,out', hx.ThOut, 140 - Q_hxExp / Ch, 0.01, 'C');
check('heat-exchanger', 'Cold outlet Tc,out', hx.TcOut, 25 + Q_hxExp / Cc, 0.01, 'C');
const hxBal = compute('heat_exchanger', { hotInletTemp: 140, coldInletTemp: 25, hotFlowRate: 10.0, coldFlowRate: 10.0 }, 0, 0.016).state;
const ntuBal = 28.0 / 41.8;
check('heat-exchanger', 'Balanced Cr=1 limit epsilon = NTU/(1+NTU)', hxBal.eff, ntuBal / (1 + ntuBal), 1e-4, '');

// 4. BATCH & PFR KINETICS (1st & 2nd Order + Arrhenius)
const bp1 = compute('batch_pfr', { reactorType: 0, order: 1, kRate: 0.05, tempC: 50, actEnergy: 45, ca0: 2.0, volOrTime: 30 }, 0, 0.016).state;
check('batch-pfr-kinetics', '1st-order Xa at T_ref=50C', bp1.Xa, 1 - Math.exp(-1.5), 1e-4, '');
check('batch-pfr-kinetics', 'Mole balance Ca + Cb = Ca0', bp1.Ca + bp1.Cb, 2.0, 1e-6, 'mol/L');
const bp2 = compute('batch_pfr', { reactorType: 0, order: 2, kRate: 0.05, tempC: 50, actEnergy: 45, ca0: 2.0, volOrTime: 30 }, 0, 0.016).state;
check('batch-pfr-kinetics', '2nd-order Xa = 3/(1+3) = 0.75', bp2.Xa, 0.75, 1e-4, '');
const bpHot = compute('batch_pfr', { reactorType: 0, order: 1, kRate: 0.05, tempC: 65, actEnergy: 45, ca0: 2.0, volOrTime: 30 }, 0, 0.016).state;
const k65Exp = 0.05 * Math.exp((-45000 / 8.314462) * (1 / 338.15 - 1 / 323.15));
check('batch-pfr-kinetics', 'Arrhenius k(65C)', bpHot.k, k65Exp, 1e-5, 'min^-1');

// 5. LIQUID EXTRACTION (Kremser-Souders-Brown)
const le = compute('liquid_extraction', { feedRate: 1000, soluteFeedConc: 30, solventRate: 1200, partitionCoeff: 1.15, targetRecovery: 95 }, 0, 0.016).state;
const efExp = (1.15 * 1200) / 1000;
const nLeExp = Math.log(((1 - 1 / efExp) * (0.30 / 0.015)) + 1 / efExp) / Math.log(efExp);
check('liquid-extraction', 'Extraction factor Ef', le.Ef, efExp, 1e-4, '');
check('liquid-extraction', 'Raffinate conc xR', le.xR, 0.015, 1e-5, '');
check('liquid-extraction', 'Theoretical stages N', le.N, nLeExp, 1e-3, 'stages');
check('liquid-extraction', 'Extract flow E1', le.E1, 1485, 0.1, 'kg/h');

const distinctSims = new Set(results.map(r => r.sim));
const passed = results.filter(r => r.pass).length;
const failed = results.filter(r => !r.pass);

console.log(`=== Phase 4.2B Civil & Chemical Analytical Benchmarks ===`);
console.log(`Distinct Simulators: ${distinctSims.size}/5 | Assertions: ${totalAssertions} | Passed: ${passed} | Failed: ${failed.length}\n`);
for (const r of results) {
  const status = r.pass ? 'PASS' : 'FAIL';
  console.log(`[${status}] ${r.sim} | ${r.name} | exp=${r.expected.toFixed(4)} ${r.unit} | act=${r.actual.toFixed(4)} ${r.unit} | err=${r.err.toExponential(2)} | tol=${r.tol}`);
}

if (failed.length > 0) {
  console.error(`\nDetected ${failed.length} failed benchmark assertion(s).`);
  process.exitCode = 1;
}
