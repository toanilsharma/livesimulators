import fs from 'fs';
import vm from 'vm';
import assert from 'assert';
import { ALL_AVAILABLE_SIMULATORS } from '../src/data/simulators.ts';
import { buildSimulatorCsvExport, escapeCsvCell, getSimulatorExportType } from '../src/utils/csvExport.ts';

const srcWorker = fs.readFileSync('src/math.worker.js', 'utf8');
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

console.log(`=== LiveSimulators CSV Export Data Integrity Verification (${ALL_AVAILABLE_SIMULATORS.length} Simulators) ===\n`);

// 1. Formula injection & negative number preservation tests
assert.strictEqual(escapeCsvCell('=1+1'), "'=1+1", 'Formula = must be neutralized');
assert.strictEqual(escapeCsvCell('+SUM(A1:A2)'), "'+SUM(A1:A2)", 'Formula + must be neutralized');
assert.strictEqual(escapeCsvCell('@cmd'), "'@cmd", 'Formula @ must be neutralized');
assert.strictEqual(escapeCsvCell(-18.25), '-18.25', 'Negative number must be preserved');
assert.strictEqual(escapeCsvCell('-2000'), '-2000', 'Negative numeric string must be preserved');

// 2. Verify all 52 simulator classifications & real CSV output
let countA = 0;
let countB = 0;
let countC = 0;

for (const sim of ALL_AVAILABLE_SIMULATORS) {
  const defaults = {};
  for (const p of sim.parameters) defaults[p.id] = p.default;

  const res = compute(sim.type, defaults, 0.5, 0.016);
  const cat = getSimulatorExportType(sim.type);
  if (cat === 'TYPE_A_TIME_SERIES') countA++;
  else if (cat === 'TYPE_B_PARAMETER_SWEEP') countB++;
  else countC++;

  const pidState = sim.type === 'pid'
    ? {
        historySp: Array.from({ length: 80 }, () => 65),
        historyPv: Array.from({ length: 80 }, (_, i) => 30 + i * 0.4),
        historyMv: Array.from({ length: 80 }, (_, i) => 50 - i * 0.1),
      }
    : null;

  const exported = buildSimulatorCsvExport({
    simulator: sim,
    params: defaults,
    workerState: res.state,
    effectiveMetrics: res.metrics,
    pidState,
  });

  assert(exported.csv.startsWith('\uFEFF'), `${sim.id}: missing UTF-8 BOM`);
  assert(!exported.csv.includes('waveform_primary'), `${sim.id}: legacy synthetic waveform column found`);
  assert(!exported.csv.includes('NaN'), `${sim.id}: CSV contains NaN`);
  assert(!exported.csv.includes('Infinity'), `${sim.id}: CSV contains Infinity`);
  assert.strictEqual(exported.usedFallbackSteadyState, false, `${sim.id} (${sim.type}): unexpected fallback to steady-state`);
  assert.strictEqual(exported.exportType, cat, `${sim.id}: exportType mismatch`);
  assert(exported.rowCount > 0, `${sim.id}: empty CSV rows`);
}

assert.strictEqual(countA, 6, `Expected 6 Type A simulators, got ${countA}`);
assert.strictEqual(countB, 8, `Expected 8 Type B simulators, got ${countB}`);
assert.strictEqual(countC, 38, `Expected 38 Type C simulators, got ${countC}`);

// 3. Representative Type A exact value check (rlc)
const rlcSim = ALL_AVAILABLE_SIMULATORS.find((s) => s.type === 'rlc');
const rlcDefaults = Object.fromEntries(rlcSim.parameters.map((p) => [p.id, p.default]));
const rlcRes = compute('rlc', rlcDefaults, 0.5, 0.016);
const rlcCsv = buildSimulatorCsvExport({ simulator: rlcSim, params: rlcDefaults, workerState: rlcRes.state, effectiveMetrics: rlcRes.metrics });
assert.strictEqual(rlcCsv.rowCount, rlcRes.state.channelA.length, 'RLC rowCount must match channelA length');
const rlcDataLines = rlcCsv.csv.split('\r\n').filter((l) => l && !l.startsWith('#') && !l.startsWith('\uFEFF#'));
assert(rlcDataLines[0].includes('Normalized Source Voltage V_s (pu)'), 'RLC header mismatch');
assert(rlcDataLines[1].includes(String(Number(rlcRes.state.channelA[0].toFixed(6)))), 'RLC row 0 must match channelA[0]');

// 4. Representative Type B exact value check (bode_plot & wheatstone_bridge)
const bodeSim = ALL_AVAILABLE_SIMULATORS.find((s) => s.type === 'bode_plot');
const bodeDefaults = Object.fromEntries(bodeSim.parameters.map((p) => [p.id, p.default]));
const bodeRes = compute('bode_plot', bodeDefaults, 0, 0.016);
const bodeCsv = buildSimulatorCsvExport({ simulator: bodeSim, params: bodeDefaults, workerState: bodeRes.state, effectiveMetrics: bodeRes.metrics });
assert.strictEqual(bodeCsv.rowCount, bodeRes.state.bodeSweep.length, 'Bode rowCount must match bodeSweep length');

const wbSim = ALL_AVAILABLE_SIMULATORS.find((s) => s.type === 'wheatstone_bridge');
const wbDefaults = Object.fromEntries(wbSim.parameters.map((p) => [p.id, p.default]));
const wbRes = compute('wheatstone_bridge', wbDefaults, 0, 0.016);
const wbCsv = buildSimulatorCsvExport({ simulator: wbSim, params: wbDefaults, workerState: wbRes.state, effectiveMetrics: wbRes.metrics });
assert(wbCsv.csv.includes('-2000,'), 'Negative strain -2000 must not be quote-escaped with apostrophe');

// 5. Representative Type C exact value check (buck_boost)
const bbSim = ALL_AVAILABLE_SIMULATORS.find((s) => s.type === 'buck_boost');
const bbDefaults = Object.fromEntries(bbSim.parameters.map((p) => [p.id, p.default]));
const bbRes = compute('buck_boost', bbDefaults, 0, 0.016);
const bbCsv = buildSimulatorCsvExport({ simulator: bbSim, params: bbDefaults, workerState: bbRes.state, effectiveMetrics: bbRes.metrics });
assert.strictEqual(bbCsv.exportType, 'TYPE_C_STEADY_STATE');
assert(bbCsv.csv.includes('Input Parameter,'), 'Type C must include Input Parameter rows');
const voutLine = bbCsv.csv.split('\r\n').find((l) => l.startsWith('Worker State Output,Vout,'));
assert(voutLine, 'Type C must include Worker State Output for Vout');
const voutNum = Number(voutLine.split(',')[3]);
assert(Math.abs(voutNum - (-18)) < 1e-9, `Type C Vout expected -18, got ${voutNum}`);

// 6. PID fallback when pidState is absent (no fabricated rows)
const pidSim = ALL_AVAILABLE_SIMULATORS.find((s) => s.type === 'pid');
const pidDefaults = Object.fromEntries(pidSim.parameters.map((p) => [p.id, p.default]));
const pidRes = compute('pid', pidDefaults, 0, 0.016);
const pidFallback = buildSimulatorCsvExport({ simulator: pidSim, params: pidDefaults, workerState: pidRes.state, effectiveMetrics: pidRes.metrics, pidState: null });
assert.strictEqual(pidFallback.usedFallbackSteadyState, true, 'PID without pidState must fall back cleanly to Type C');

console.log(`CSV Integrity Verification: PASSED (Type A: ${countA}, Type B: ${countB}, Type C: ${countC} = ${countA + countB + countC}/52 simulators)`);
