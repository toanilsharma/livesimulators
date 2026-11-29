import fs from 'fs';
import vm from 'vm';
import assert from 'assert';
import { ALL_AVAILABLE_SIMULATORS } from '../src/data/simulators.ts';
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

// Explicit Parameter Expectation Registry (non-numerical or conditional parameters)
const PARAMETER_REGISTRY = {
  'four-bar-mechanism.rpm': {
    kind: 'visual-only',
    reason: 'Controls crank animation angular velocity in renderFourBar; Grashof mobility depends only on link lengths.',
  },
  'mohr-circle-soil.theta': {
    kind: 'visual-only',
    reason: 'Rotates stress element visualization in renderMohrCircle; principal stresses sigma1/sigma2 are rotationally invariant.',
  },
  'orifice-meter.temp': {
    kind: 'context-only',
    reason: 'Operating-context metadata (fluid species unspecified when fluidDensity is user-controlled); recorded in state.tempC.',
  },
  'op-amp-circuits.freq': {
    kind: 'conditional',
    reason: 'Ideal inverting/non-inverting midband gain (config=0,1) is frequency-independent; active in Integrator (config=2) and Differentiator (config=3).',
    testConfig: { config: 2 },
  },
  'cmos-inverter-vtc.vthAbs': {
    kind: 'conditional',
    reason: 'Cancels algebraically in switching threshold Vm = Vdd/2 when betaRatio=1.0; active when betaRatio != 1.0.',
    testConfig: { betaRatio: 2.5 },
  },
};

function hasInvalidNumber(val) {
  if (typeof val === 'number') return !Number.isFinite(val);
  if (Array.isArray(val)) return val.some(hasInvalidNumber);
  if (val && typeof val === 'object') return Object.values(val).some(hasInvalidNumber);
  return false;
}

function checkMetricValuesFinite(metrics) {
  for (const m of metrics || []) {
    const s = String(m.value);
    if (s.includes('NaN') || s.includes('Infinity')) return false;
  }
  return true;
}

const failures = [];
let totalParams = 0;
let boundaryCases = 0;
let numericalAssertions = 0;
let visualOnlyCount = 0;
let contextOnlyCount = 0;
let conditionalCount = 0;

// 1 & 2. Inventory + Individual Min/Max Boundary Sweeps + Sensitivity Check
for (const sim of ALL_AVAILABLE_SIMULATORS) {
  assert(Array.isArray(sim.parameters) && sim.parameters.length > 0, `${sim.id} missing parameters`);
  const defaults = {};
  for (const p of sim.parameters) {
    assert(Number.isFinite(p.min) && Number.isFinite(p.max) && Number.isFinite(p.default), `${sim.id}.${p.id} invalid bounds`);
    assert(p.min <= p.default && p.default <= p.max, `${sim.id}.${p.id} default outside [min, max]`);
    defaults[p.id] = p.default;
  }

  const baseRes = compute(sim.type, defaults, 0.5, 0.016);
  const baseSig = JSON.stringify({ state: baseRes.state, metrics: baseRes.metrics.map((m) => m.value) });

  for (const p of sim.parameters) {
    totalParams++;
    const key = `${sim.id}.${p.id}`;
    const entry = PARAMETER_REGISTRY[key];

    // Min & Max individual boundary sweeps
    for (const [boundTag, boundVal] of [['min', p.min], ['max', p.max]]) {
      boundaryCases++;
      const testParams = { ...defaults, [p.id]: boundVal };
      const res = compute(sim.type, testParams, 0.5, 0.016);
      if (!res || !Array.isArray(res.metrics) || res.metrics.length === 0) {
        failures.push(`[BOUNDARY] ${key} (${boundTag}=${boundVal}): empty result`);
      } else if (hasInvalidNumber(res.state) || !checkMetricValuesFinite(res.metrics)) {
        failures.push(`[BOUNDARY] ${key} (${boundTag}=${boundVal}): NaN or Infinity detected`);
      }
    }

    // Parameter sensitivity check
    if (entry?.kind === 'visual-only') {
      visualOnlyCount++;
    } else if (entry?.kind === 'context-only') {
      contextOnlyCount++;
      const rMin = compute(sim.type, { ...defaults, [p.id]: p.min }, 0.5, 0.016);
      const rMax = compute(sim.type, { ...defaults, [p.id]: p.max }, 0.5, 0.016);
      if (JSON.stringify(rMin.state) === JSON.stringify(rMax.state)) {
        failures.push(`[CONTEXT] ${key}: expected metadata state tracking`);
      }
    } else if (entry?.kind === 'conditional') {
      conditionalCount++;
      numericalAssertions++;
      const condDefaults = { ...defaults, ...entry.testConfig };
      const rCondMin = compute(sim.type, { ...condDefaults, [p.id]: p.min }, 0.5, 0.016);
      const rCondMax = compute(sim.type, { ...condDefaults, [p.id]: p.max }, 0.5, 0.016);
      const sigMin = JSON.stringify({ state: rCondMin.state, metrics: rCondMin.metrics.map((m) => m.value) });
      const sigMax = JSON.stringify({ state: rCondMax.state, metrics: rCondMax.metrics.map((m) => m.value) });
      if (sigMin === sigMax) {
        failures.push(`[CONDITIONAL] ${key}: did not respond under ${JSON.stringify(entry.testConfig)}`);
      }
    } else {
      numericalAssertions++;
      const rMin = compute(sim.type, { ...defaults, [p.id]: p.min }, 0.5, 0.016);
      const rMax = compute(sim.type, { ...defaults, [p.id]: p.max }, 0.5, 0.016);
      const sigMin = JSON.stringify({ state: rMin.state, metrics: rMin.metrics.map((m) => m.value) });
      const sigMax = JSON.stringify({ state: rMax.state, metrics: rMax.metrics.map((m) => m.value) });
      if (sigMin === baseSig && sigMax === baseSig) {
        failures.push(`[SENSITIVITY] ${key}: sweeping [${p.min}..${p.max}] had zero effect on worker state or metrics`);
      }
    }
  }
}

// 3. Zero-Value Regression Protection (valid zero inputs must not fall back to || defaults)
const zeroChecks = [
  ['current_loop', { processPressure: 0, wireResistance: 25, loadResistance: 250, supplyVoltage: 24 }, (r) => Math.abs(r.state.loopMa - 4.0) < 1e-6, 'processPressure=0 must yield 4.0 mA'],
  ['current_loop', { processPressure: 10, wireResistance: 0, loadResistance: 250, supplyVoltage: 24 }, (r) => Math.abs(r.state.vTerm - 19.0) < 1e-6, 'wireResistance=0 must yield Vterm=19.0 V'],
  ['distillation_column', { refluxRatio: 3.2, feedComposition: 0.45, relativeVolatility: 2.4, feedCondition: 0 }, (r) => Math.abs(r.state.yq - 0.45) < 1e-4, 'feedCondition=0 must yield saturated vapor yq=0.45'],
  ['beam_deflection', { span: 6, pointLoad: 0, loadPos: 3, udl: 12 }, (r) => Math.abs(r.state.R1 - 36.0) < 1e-4, 'pointLoad=0 must yield pure UDL R1=36 kN'],
  ['beam_deflection', { span: 6, pointLoad: 45, loadPos: 3, udl: 0 }, (r) => Math.abs(r.state.R1 - 22.5) < 1e-4, 'udl=0 must yield pure point-load R1=22.5 kN'],
  ['transmission_line', { loadImpedance: 100, lineImpedance: 50, frequency: 300, lineLength: 0 }, (r) => Math.abs(r.state.zinR - 100) < 1e-4, 'lineLength=0 must yield Zin=ZL'],
  ['fourier', { harmonicsCount: 7, fundamentalFreq: 50, waveformType: 0, noiseLevel: 0 }, (r) => r.state.noiseRms === 0, 'noiseLevel=0 must yield noiseRms=0'],
  ['photoelectric', { wavelength: 380, intensity: 60, targetMaterial: 0, retardingVoltage: 0 }, (r) => Math.abs(r.state.phi - 2.14) < 1e-4, 'targetMaterial=0 must select Cesium (phi=2.14 eV)'],
  ['mohr_circle', { sigmaX: 140, sigmaY: 0, tauXy: 35, theta: 0 }, (r) => Math.abs((r.state.s1 + r.state.s2) - 140) < 1e-4, 'sigmaY=0 must preserve trace s1+s2=140'],
  ['mohr_circle', { sigmaX: 140, sigmaY: 50, tauXy: 0, theta: 0 }, (r) => Math.abs(r.state.s1 - 140) < 1e-4 && Math.abs(r.state.s2 - 50) < 1e-4, 'tauXy=0 must yield s1=140, s2=50'],
  ['centrifugal_pump', { pumpSpeed: 1750, impellerDia: 220, staticHead: 0, systemResistanceK: 0.004 }, (r) => r.state.Hstat === 0, 'staticHead=0 must be preserved'],
  ['refrigeration_cycle', { evapTemp: -5, condTemp: 45, subcooling: 0, superheat: 6, compressorEff: 75, coolingCapacityKw: 10 }, (r) => Math.abs(r.state.h3 - (200 + 1.4 * 45)) < 1e-4, 'subcooling=0 must yield h3=263'],
];
for (const [type, params, pred, msg] of zeroChecks) {
  numericalAssertions++;
  const res = compute(type, params, 0.5, 0.016);
  if (!pred(res)) failures.push(`[ZERO_REGRESSION] ${type}: ${msg}`);
}

// 4. Numerical Safety & Graceful Empty/Extreme Input Handling
for (const sim of ALL_AVAILABLE_SIMULATORS) {
  const emptyRes = compute(sim.type, {}, 0.5, 0.016);
  if (!emptyRes || hasInvalidNumber(emptyRes.state) || !checkMetricValuesFinite(emptyRes.metrics)) {
    failures.push(`[SAFETY] ${sim.id}: failed gracefully on empty {} params`);
  }
}

// PID ODE sensitivity (main-thread stepPidLoop)
const pidBase = { pv: 30, integral: 0, lastError: 0, lastPv: 30, filteredDeriv: 0, historyPv: new Array(80).fill(30), historySp: new Array(80).fill(65), historyMv: new Array(80).fill(50) };
const pidFast = { ...pidBase, historyPv: [...pidBase.historyPv], historySp: [...pidBase.historySp], historyMv: [...pidBase.historyMv] };
stepPidLoop(pidBase, 65, 1.0, 8, 0.5, 10, 0.05);
stepPidLoop(pidFast, 65, 4.0, 8, 0.5, 10, 0.05);
numericalAssertions++;
if (pidFast.pv <= pidBase.pv) failures.push('[PID] Higher kp must increase initial PV response');

const documentedExclusions = Object.keys(PARAMETER_REGISTRY).length;
console.log(`=== 52-Simulator Boundary & Sensitivity Guard ===`);
console.log(`Simulators: ${ALL_AVAILABLE_SIMULATORS.length}/52 | Parameters: ${totalParams} | Min/Max Cases: ${boundaryCases}`);
console.log(`Numerical Assertions: ${numericalAssertions} | Visual-Only: ${visualOnlyCount} | Context-Only: ${contextOnlyCount} | Conditional: ${conditionalCount} | Documented Exclusions: ${documentedExclusions}`);
console.log(`Assertions: ${boundaryCases + numericalAssertions}`);

if (failures.length > 0) {
  console.error(`\nFAILED (${failures.length}):\n` + failures.join('\n'));
  process.exit(1);
}
console.log('Boundary & Sensitivity Guard: PASSED (0 failures)');
