import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';

const tsxCli = path.resolve('node_modules/tsx/dist/cli.mjs');

const SUITES = [
  { name: 'Core Simulator & Physics Benchmarks', script: 'scripts/verify-simulators.mjs', useTsx: true },
  { name: 'CSV Export Data Integrity (52 Simulators)', script: 'scripts/verify-csv-exports.mjs', useTsx: true },
  { name: 'Electrical Analytical Benchmarks', script: 'scripts/verify-electrical-benchmarks.mjs', useTsx: false },
  { name: 'Civil & Chemical Analytical Benchmarks', script: 'scripts/verify-civil-chemical-benchmarks.mjs', useTsx: false },
  { name: 'Priority 2 Mechanical/Control/Thermal Benchmarks', script: 'scripts/verify-priority2-benchmarks.mjs', useTsx: true },
  { name: 'Priority 3 Empirical & Semiconductor Benchmarks', script: 'scripts/verify-priority3-benchmarks.mjs', useTsx: false },
  { name: '52-Simulator Boundary & Sensitivity Guard', script: 'scripts/verify-parameter-boundaries.mjs', useTsx: true },
];

const suiteResults = [];
let overallExitCode = 0;

for (const suite of SUITES) {
  if (!fs.existsSync(suite.script)) {
    console.error(`[FAIL] Missing required test script: ${suite.script}`);
    suiteResults.push({ ...suite, passed: false, exitCode: 1, durationMs: 0, assertions: 0 });
    overallExitCode = overallExitCode || 1;
    continue;
  }

  const args = suite.useTsx ? [tsxCli, suite.script] : [suite.script];
  console.log(`\n▶ Running ${suite.name} (${suite.script})...`);
  const start = Date.now();
  const res = spawnSync(process.execPath, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const durationMs = Date.now() - start;

  if (res.stdout) process.stdout.write(res.stdout);
  if (res.stderr) process.stderr.write(res.stderr);

  const exitCode = res.status ?? (res.error ? 1 : 0);
  const passed = exitCode === 0 && !res.error;
  if (!passed && overallExitCode === 0) {
    overallExitCode = exitCode || 1;
  }

  let assertions = 0;
  const assertMatch = (res.stdout || '').match(/Assertions:\s*(\d+)/);
  if (assertMatch) {
    assertions = Number(assertMatch[1]);
  } else {
    const src = fs.readFileSync(suite.script, 'utf8');
    assertions = (src.match(/\bassert(?:\.strictEqual)?\(/g) || []).length;
  }

  suiteResults.push({ ...suite, passed, exitCode, durationMs, assertions });
}

// Compute distinct simulator coverage without double-counting
const distinctSims = new Set();
const simVerifySrc = fs.readFileSync('scripts/verify-simulators.mjs', 'utf8');
for (const m of simVerifySrc.matchAll(/compute\('([^']+)'/g)) distinctSims.add(m[1]);
for (const suite of SUITES.slice(2)) {
  if (!fs.existsSync(suite.script)) continue;
  const txt = fs.readFileSync(suite.script, 'utf8');
  for (const m of txt.matchAll(/compute\('([^']+)'/g)) distinctSims.add(m[1]);
  if (txt.includes('stepPidLoop')) distinctSims.add('pid');
}

const passedCount = suiteResults.filter((r) => r.passed).length;
const failedCount = suiteResults.length - passedCount;
const totalAssertions = suiteResults.reduce((sum, r) => sum + r.assertions, 0);

console.log('\n============================================================');
console.log('LiveSimulators Unified Test Suite Summary');
console.log('============================================================');
for (const r of suiteResults) {
  const tag = r.passed ? 'PASS' : 'FAIL';
  console.log(`[${tag}] ${r.script} | exit=${r.exitCode} | assertions=${r.assertions} | ${r.durationMs}ms`);
}
console.log('------------------------------------------------------------');
console.log(`Suites: ${suiteResults.length} | Passed: ${passedCount} | Failed: ${failedCount}`);
console.log(`Total Assertions: ${totalAssertions} | Distinct Benchmark Simulators: ${distinctSims.size}/52`);
console.log('============================================================');

if (overallExitCode !== 0) {
  process.exit(overallExitCode);
}
