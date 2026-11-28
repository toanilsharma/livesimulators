import { SimulatorItem } from '../types';
import { SimulationMetric } from './mathWorkerBridge';

export type CsvExportCategory = 'TYPE_A_TIME_SERIES' | 'TYPE_B_PARAMETER_SWEEP' | 'TYPE_C_STEADY_STATE';

const TYPE_A_SIMULATORS = new Set([
  'rlc',
  'harmonic',
  'op_amp',
  'rc_transient',
  'projectile',
  'pid',
]);

const TYPE_B_SIMULATORS = new Set([
  'fourier',
  'bode_plot',
  'solar_pv',
  'cmos_inverter',
  'battery_bms',
  'wheatstone_bridge',
  'centrifugal_pump',
  'open_channel',
]);

export function getSimulatorExportType(simType: string): CsvExportCategory {
  if (TYPE_A_SIMULATORS.has(simType)) return 'TYPE_A_TIME_SERIES';
  if (TYPE_B_SIMULATORS.has(simType)) return 'TYPE_B_PARAMETER_SWEEP';
  return 'TYPE_C_STEADY_STATE';
}

export function getNumericalMethodLabel(simType: string): string {
  if (simType === 'rlc' || simType === 'harmonic') return 'Classical 4th-Order Runge-Kutta (RK4)';
  if (simType === 'projectile') return 'Forward Euler Ballistic Integration (dt = 0.01 s)';
  if (simType === 'pid') return 'Discrete-Time PID Controller with Anti-Windup';
  if (simType === 'pipe_flow') return 'Haaland Seed + Newton-Raphson (Colebrook-White)';
  if (simType === 'open_channel') return 'Analytical Belanger + 40-Step Bisection (Manning)';
  if (simType === 'cstr') return 'Coupled Steady-State Damped Fixed-Point Iteration';
  return 'Analytical Closed-Form / Algebraic Model';
}

const NUMERIC_STRING_RE = /^-?\d+(\.\d+)?([eE][+-]?\d+)?$/;

/**
 * RFC 4180 CSV cell escaping with spreadsheet formula-injection neutralization
 * for non-numeric text values starting with =, +, -, @, \t, or \r.
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }
  let text = String(value);
  if (!NUMERIC_STRING_RE.test(text.trim()) && /^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function formatCsvRow(cells: unknown[]): string {
  return cells.map(escapeCsvCell).join(',');
}

function isValidFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

export interface BuildCsvExportInput {
  simulator: SimulatorItem;
  params: Record<string, number>;
  workerState?: Record<string, any> | null;
  effectiveMetrics: SimulationMetric[];
  pidState?: {
    historyPv: number[];
    historySp: number[];
    historyMv: number[];
  } | null;
  simSpeed?: number;
  timestampIso?: string;
}

export interface BuildCsvExportResult {
  csv: string;
  exportType: CsvExportCategory;
  rowCount: number;
  usedFallbackSteadyState: boolean;
  filename: string;
}

export function buildSimulatorCsvExport(input: BuildCsvExportInput): BuildCsvExportResult {
  const {
    simulator,
    params,
    workerState,
    effectiveMetrics,
    pidState,
    simSpeed = 1.0,
    timestampIso = new Date().toISOString(),
  } = input;

  const declaredType = getSimulatorExportType(simulator.type);
  const ws = workerState && typeof workerState === 'object' ? workerState : {};
  const lines: string[] = [];

  const appendMetadataHeader = (actualCategory: CsvExportCategory, note?: string) => {
    const cleanComment = (text: string) => `# ${text.replace(/[\r\n]+/g, ' ')}`;
    lines.push(cleanComment('LiveSimulators Engineering Data Export'));
    lines.push(cleanComment(`Simulator: ${simulator.title} (ID: ${simulator.id} | Engine: ${simulator.type})`));
    lines.push(cleanComment(`Discipline: ${simulator.disciplineName} | Standard: ${simulator.standardReference || 'N/A'}`));
    lines.push(cleanComment(`Numerical Method: ${getNumericalMethodLabel(simulator.type)}`));
    lines.push(cleanComment(`Export Type: ${actualCategory}`));
    lines.push(cleanComment(`Export Timestamp: ${timestampIso}`));
    if (note) {
      lines.push(cleanComment(`Note: ${note}`));
    }
    const paramSummary = simulator.parameters
      .map((p) => `${p.name} (${p.symbol})=${params[p.id] ?? p.default}${p.unit ? ' ' + p.unit : ''}`)
      .join('; ');
    lines.push(cleanComment(`Input Parameters: ${paramSummary}`));
    const metricSummary = effectiveMetrics
      .map((m) => `${m.label}=${m.value}${m.unit ? ' ' + m.unit : ''}`)
      .join('; ');
    lines.push(cleanComment(`Calculated Metrics: ${metricSummary}`));
    lines.push('#');
  };

  let dataRows: string[] = [];
  let columns: string[] = [];
  let actualCategory: CsvExportCategory = declaredType;
  let note: string | undefined;

  // TYPE A: Actual Time-Series Arrays
  if (simulator.type === 'rlc' && Array.isArray(ws.channelA) && Array.isArray(ws.channelB) && ws.channelA.length > 0) {
    columns = ['Sample Index', 'Phase (rad)', 'Normalized Source Voltage V_s (pu)', 'Normalized Current I (pu)'];
    const n = Math.min(ws.channelA.length, ws.channelB.length);
    for (let i = 0; i < n; i++) {
      const a = ws.channelA[i];
      const b = ws.channelB[i];
      if (!isValidFiniteNumber(a) || !isValidFiniteNumber(b)) continue;
      const phase = (i / n) * 4.0 * Math.PI;
      dataRows.push(formatCsvRow([i, Number(phase.toFixed(6)), Number(a.toFixed(6)), Number(b.toFixed(6))]));
    }
  } else if (simulator.type === 'harmonic' && Array.isArray(ws.waveX) && Array.isArray(ws.waveV) && ws.waveX.length > 0) {
    columns = ['Sample Index', 'Phase (rad)', 'Normalized Displacement X (pu)', 'Velocity V (m/s)'];
    const n = Math.min(ws.waveX.length, ws.waveV.length);
    for (let i = 0; i < n; i++) {
      const x = ws.waveX[i];
      const v = ws.waveV[i];
      if (!isValidFiniteNumber(x) || !isValidFiniteNumber(v)) continue;
      const phase = (i / n) * 4.0 * Math.PI;
      dataRows.push(formatCsvRow([i, Number(phase.toFixed(6)), Number(x.toFixed(6)), Number(v.toFixed(6))]));
    }
  } else if (simulator.type === 'op_amp' && Array.isArray(ws.waveIn) && Array.isArray(ws.waveOut) && ws.waveIn.length > 0) {
    columns = ['Sample Index', 'Phase (rad)', 'Input Voltage V_in (V)', 'Output Voltage V_out (V)'];
    const n = Math.min(ws.waveIn.length, ws.waveOut.length);
    for (let i = 0; i < n; i++) {
      const vin = ws.waveIn[i];
      const vout = ws.waveOut[i];
      if (!isValidFiniteNumber(vin) || !isValidFiniteNumber(vout)) continue;
      const phase = (i / n) * 2.0 * Math.PI;
      dataRows.push(formatCsvRow([i, Number(phase.toFixed(6)), Number(vin.toFixed(6)), Number(vout.toFixed(6))]));
    }
  } else if (simulator.type === 'rc_transient' && Array.isArray(ws.waveV) && Array.isArray(ws.waveI) && ws.waveV.length > 0) {
    columns = ['Sample Index', 'Time (s)', 'Voltage (V)', 'Current (mA)'];
    const n = Math.min(ws.waveV.length, ws.waveI.length);
    const fsw = Math.max(0.1, params['switchingFreq'] ?? 10);
    const period = 1.0 / fsw;
    for (let i = 0; i < n; i++) {
      const v = ws.waveV[i];
      const cur = ws.waveI[i];
      if (!isValidFiniteNumber(v) || !isValidFiniteNumber(cur)) continue;
      const timeSec = (i / n) * period;
      dataRows.push(formatCsvRow([i, Number(timeSec.toFixed(6)), Number(v.toFixed(6)), Number(cur.toFixed(6))]));
    }
  } else if (simulator.type === 'projectile' && Array.isArray(ws.trajX) && Array.isArray(ws.trajY) && ws.trajX.length > 0) {
    columns = ['Sample Index', 'Time (s)', 'Horizontal Distance X (m)', 'Altitude Y (m)'];
    const n = Math.min(ws.trajX.length, ws.trajY.length);
    const dtStep = 0.01;
    for (let i = 0; i < n; i++) {
      const x = ws.trajX[i];
      const y = ws.trajY[i];
      if (!isValidFiniteNumber(x) || !isValidFiniteNumber(y)) continue;
      dataRows.push(formatCsvRow([i, Number((i * dtStep).toFixed(4)), Number(x.toFixed(4)), Number(y.toFixed(4))]));
    }
  } else if (simulator.type === 'pid' && pidState && Array.isArray(pidState.historyPv) && pidState.historyPv.length > 0) {
    columns = ['Sample Index', 'Relative Time (s)', 'Setpoint SP (%)', 'Process Variable PV (%)', 'Controller Output MV (%)'];
    const n = Math.min(pidState.historyPv.length, pidState.historySp.length, pidState.historyMv.length);
    const dtFrame = 0.016 * Math.max(0.1, simSpeed);
    for (let i = 0; i < n; i++) {
      const sp = pidState.historySp[i];
      const pv = pidState.historyPv[i];
      const mv = pidState.historyMv[i];
      if (!isValidFiniteNumber(sp) || !isValidFiniteNumber(pv) || !isValidFiniteNumber(mv)) continue;
      const relTime = (i - (n - 1)) * dtFrame;
      dataRows.push(formatCsvRow([i, Number(relTime.toFixed(4)), Number(sp.toFixed(4)), Number(pv.toFixed(4)), Number(mv.toFixed(4))]));
    }

  // TYPE B: Actual Parameter / Spatial Sweep Arrays
  } else if (simulator.type === 'fourier' && Array.isArray(ws.samples) && ws.samples.length > 0) {
    columns = ['Sample Index', 'Phase (rad)', 'Synthesized Amplitude (pu)'];
    const n = ws.samples.length;
    for (let i = 0; i < n; i++) {
      const s = ws.samples[i];
      if (!isValidFiniteNumber(s)) continue;
      const phase = (i / n) * 4.0 * Math.PI;
      dataRows.push(formatCsvRow([i, Number(phase.toFixed(6)), Number(s.toFixed(6))]));
    }
  } else if (simulator.type === 'bode_plot' && Array.isArray(ws.bodeSweep) && ws.bodeSweep.length > 0) {
    columns = ['Frequency (rad/s)', 'Magnitude (dB)', 'Phase (degrees)'];
    for (const pt of ws.bodeSweep) {
      if (!isValidFiniteNumber(pt?.freqRadS) || !isValidFiniteNumber(pt?.magDb) || !isValidFiniteNumber(pt?.phaseDeg)) continue;
      dataRows.push(formatCsvRow([pt.freqRadS, pt.magDb, pt.phaseDeg]));
    }
  } else if (simulator.type === 'solar_pv' && Array.isArray(ws.ivSweep) && ws.ivSweep.length > 0) {
    columns = ['Voltage (V)', 'Current (A)', 'Power (W)'];
    for (const pt of ws.ivSweep) {
      if (!isValidFiniteNumber(pt?.voltageV) || !isValidFiniteNumber(pt?.currentA) || !isValidFiniteNumber(pt?.powerW)) continue;
      dataRows.push(formatCsvRow([pt.voltageV, pt.currentA, pt.powerW]));
    }
  } else if (simulator.type === 'cmos_inverter' && Array.isArray(ws.vtcSweep) && ws.vtcSweep.length > 0) {
    columns = ['Input Voltage V_in (V)', 'Output Voltage V_out (V)'];
    for (const pt of ws.vtcSweep) {
      if (!isValidFiniteNumber(pt?.vinV) || !isValidFiniteNumber(pt?.voutV)) continue;
      dataRows.push(formatCsvRow([pt.vinV, pt.voutV]));
    }
  } else if (simulator.type === 'battery_bms' && Array.isArray(ws.socSweep) && ws.socSweep.length > 0) {
    columns = ['SOC (%)', 'Pack OCV (V)', 'Terminal Voltage V_t (V)', 'Pack Power (W)'];
    for (const pt of ws.socSweep) {
      if (!isValidFiniteNumber(pt?.socPct) || !isValidFiniteNumber(pt?.ocvPackV) || !isValidFiniteNumber(pt?.terminalV)) continue;
      dataRows.push(formatCsvRow([pt.socPct, pt.ocvPackV, pt.terminalV, isValidFiniteNumber(pt.powerW) ? pt.powerW : '']));
    }
  } else if (simulator.type === 'wheatstone_bridge' && Array.isArray(ws.strainSweep) && ws.strainSweep.length > 0) {
    columns = ['Applied Strain (ue)', 'Bridge Output V_br (mV)', 'INA Output V_out (V)'];
    for (const pt of ws.strainSweep) {
      if (!isValidFiniteNumber(pt?.microstrain) || !isValidFiniteNumber(pt?.vBridgeMv) || !isValidFiniteNumber(pt?.vOutV)) continue;
      dataRows.push(formatCsvRow([pt.microstrain, pt.vBridgeMv, pt.vOutV]));
    }
  } else if (simulator.type === 'centrifugal_pump' && Array.isArray(ws.pumpSweep) && ws.pumpSweep.length > 0) {
    columns = ['Flow Rate Q (m3/h)', 'Pump Head H (m)', 'System Head H_sys (m)', 'Hydraulic Efficiency (%)'];
    for (const pt of ws.pumpSweep) {
      if (!isValidFiniteNumber(pt?.flowM3h) || !isValidFiniteNumber(pt?.headPumpM) || !isValidFiniteNumber(pt?.headSysM)) continue;
      dataRows.push(formatCsvRow([pt.flowM3h, pt.headPumpM, pt.headSysM, isValidFiniteNumber(pt.efficiencyPct) ? pt.efficiencyPct : '']));
    }
  } else if (simulator.type === 'open_channel' && Array.isArray(ws.energySweep) && ws.energySweep.length > 0) {
    columns = ['Flow Depth y (m)', 'Specific Energy E (m)'];
    for (const pt of ws.energySweep) {
      if (!isValidFiniteNumber(pt?.depthM) || !isValidFiniteNumber(pt?.specificEnergyM)) continue;
      dataRows.push(formatCsvRow([pt.depthM, pt.specificEnergyM]));
    }
  }

  let usedFallbackSteadyState = false;

  // TYPE C (or graceful fallback if a Type A/B array was not yet populated)
  if (dataRows.length === 0) {
    if (declaredType !== 'TYPE_C_STEADY_STATE') {
      usedFallbackSteadyState = true;
      note = 'Array samples unavailable; exported actual steady-state inputs and calculated results without fabricating curves.';
    }
    actualCategory = 'TYPE_C_STEADY_STATE';
    columns = ['Record Section', 'Name', 'Symbol', 'Value', 'Unit', 'Details'];

    for (const p of simulator.parameters) {
      const val = params[p.id] ?? p.default;
      dataRows.push(formatCsvRow(['Input Parameter', p.name, p.symbol, isValidFiniteNumber(val) ? val : '', p.unit || '-', p.description]));
    }

    for (const [key, val] of Object.entries(ws)) {
      if (Array.isArray(val) || (val !== null && typeof val === 'object')) continue;
      if (typeof val === 'number' && !Number.isFinite(val)) continue;
      dataRows.push(formatCsvRow(['Worker State Output', key, key, val, '-', 'Computed solver state']));
    }

    for (const m of effectiveMetrics) {
      dataRows.push(formatCsvRow(['Engineering Metric', m.label, '-', m.value, m.unit || '-', m.description]));
    }
  }

  appendMetadataHeader(actualCategory, note);
  lines.push(formatCsvRow(columns));
  lines.push(...dataRows);

  const suffix = actualCategory === 'TYPE_A_TIME_SERIES'
    ? 'timeseries'
    : actualCategory === 'TYPE_B_PARAMETER_SWEEP'
      ? 'sweep'
      : 'results';

  return {
    csv: `\uFEFF${lines.join('\r\n')}\r\n`,
    exportType: actualCategory,
    rowCount: dataRows.length,
    usedFallbackSteadyState,
    filename: `${simulator.id}_${suffix}_${Date.now()}.csv`,
  };
}
