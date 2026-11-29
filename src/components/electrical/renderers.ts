// High-Fidelity Canvas Renderers for Electrical & Electronic Engineering Simulators
// Adheres strictly to IEEE, IEC, and NIST Standards

import { drawThermalShimmer, drawFaultPulseRing } from '../../utils/canvasEffects';

export interface RenderContext {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  dt: number;
  t: number;
}

// ---------------------------------------------------------------------------
// 1. RLC RESONANT CIRCUIT & OSCILLOSCOPE RENDERER
// ---------------------------------------------------------------------------
export interface RlcParams {
  resistance: number; // ohm
  inductance: number; // mH
  capacitance: number; // uF
  frequency: number; // Hz
}

export function renderRlcCircuit(rc: RenderContext, p: RlcParams) {
  const { ctx, w, h, t } = rc;
  const { resistance, inductance, capacitance, frequency } = p;

  const R = resistance;
  const L = inductance * 1e-3;
  const C = capacitance * 1e-6;
  const f = frequency;
  const omega = 2 * Math.PI * f;
  const omega0 = 1 / Math.sqrt(L * C);
  const f0 = omega0 / (2 * Math.PI);
  const XL = omega * L;
  const XC = 1 / (omega * C);
  const Z = Math.sqrt(R * R + (XL - XC) * (XL - XC));
  const phi = Math.atan2(XL - XC, R);
  const I_peak = Math.min(2.0, 20 / Z);

  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#06b6d4';
  ctx.fillText('IEEE 1459-2010 • SERIES RLC NETWORK SCHEMATIC & DUAL-CHANNEL PHOSPHOR SCOPE', 18, 22);

  // Left Section: Interactive Physical Schematic
  const hasSplit = w > 620;
  const schemX = 20;
  const schemY = 40;
  const schemW = hasSplit ? Math.min(320, Math.max(240, w * 0.36)) : w - 40;
  const schemH = hasSplit ? Math.min(h - 55, 420) : Math.min(180, h * 0.4);

  // Schematic Enclosure Box
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(schemX, schemY, schemW, schemH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.font = '10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('CIRCUIT TOPOLOGY', schemX + 14, schemY + 18);

  // Draw Series Circuit Loop (Proportional and centered)
  const loopW = schemW - 44;
  const loopH = Math.min(220, Math.max(120, schemH - 60));
  const loopX = schemX + 22;
  const loopY = schemY + 28 + Math.max(0, (schemH - 45 - loopH) / 2);

  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(loopX, loopY, loopW, loopH);

  // 1. AC Voltage Source (Left branch)
  const srcY = loopY + loopH / 2;
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(loopX, srcY, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#06b6d4';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Sine symbol inside source
  ctx.beginPath();
  ctx.moveTo(loopX - 8, srcY);
  ctx.quadraticCurveTo(loopX - 4, srcY - 8, loopX, srcY);
  ctx.quadraticCurveTo(loopX + 4, srcY + 8, loopX + 8, srcY);
  ctx.stroke();

  ctx.font = 'bold 12px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#06b6d4';
  ctx.fillText(`AC Source: ${f} Hz`, loopX - 25, srcY - 24);

  // 2. Resistor R (Top branch)
  const rX = loopX + loopW * 0.3;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(rX - 18, loopY - 10, 36, 20);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.strokeRect(rX - 18, loopY - 10, 36, 20);
  ctx.font = 'bold 12px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#f59e0b';
  ctx.fillText(`R = ${R} Ω`, rX - 16, loopY - 16);

  // 3. Inductor L (Top branch right)
  const lX = loopX + loopW * 0.72;
  ctx.strokeStyle = '#a855f7';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(lX - 8, loopY, 7, Math.PI, 0);
  ctx.arc(lX + 6, loopY, 7, Math.PI, 0);
  ctx.stroke();
  ctx.font = 'bold 12px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#c084fc';
  ctx.fillText(`L = ${inductance} mH`, lX - 20, loopY - 16);

  // 4. Capacitor C (Right branch)
  const capY = loopY + loopH / 2;
  ctx.strokeStyle = '#ec4899';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(loopX + loopW - 14, capY - 12);
  ctx.lineTo(loopX + loopW + 14, capY - 12);
  ctx.moveTo(loopX + loopW - 14, capY + 12);
  ctx.lineTo(loopX + loopW + 14, capY + 12);
  ctx.stroke();
  ctx.font = 'bold 12px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#f472b6';
  ctx.fillText(`C = ${capacitance} µF`, loopX + loopW - 22, capY + 34);

  // Dynamic Current Charge Particles moving around the loop
  const currentSpeed = I_peak * 80;
  const loopPerimeter = 2 * (loopW + loopH);
  ctx.fillStyle = '#38bdf8';
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 6;
  const numParticles = 8;
  for (let i = 0; i < numParticles; i++) {
    const dist = ((t * currentSpeed + (i * loopPerimeter) / numParticles) % loopPerimeter + loopPerimeter) % loopPerimeter;
    let px = loopX;
    let py = loopY;
    if (dist < loopW) {
      px = loopX + dist;
      py = loopY;
    } else if (dist < loopW + loopH) {
      px = loopX + loopW;
      py = loopY + (dist - loopW);
    } else if (dist < 2 * loopW + loopH) {
      px = loopX + loopW - (dist - (loopW + loopH));
      py = loopY + loopH;
    } else {
      px = loopX;
      py = loopY + loopH - (dist - (2 * loopW + loopH));
    }
    ctx.beginPath();
    ctx.arc(px, py, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;

  // Right Section: Phosphor Dual Oscilloscope & Phasor Dial
  const scopeX = hasSplit ? schemX + schemW + 20 : schemX;
  const scopeY = hasSplit ? schemY : schemY + schemH + 15;
  const scopeW = w - scopeX - 30;
  const scopeH = h - scopeY - 30;

  if (scopeW > 80 && scopeH > 60) {
    // Oscilloscope Screen Housing
    ctx.fillStyle = '#020614';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(scopeX, scopeY, scopeW, scopeH, 10);
    ctx.fill();
    ctx.stroke();

    // Oscilloscope Graticule
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.4)';
    ctx.lineWidth = 1;
    const gridSpacing = 28;
    for (let gx = scopeX + gridSpacing; gx < scopeX + scopeW; gx += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(gx, scopeY);
      ctx.lineTo(gx, scopeY + scopeH);
      ctx.stroke();
    }
    for (let gy = scopeY + gridSpacing; gy < scopeY + scopeH; gy += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(scopeX, gy);
      ctx.lineTo(scopeX + scopeW, gy);
      ctx.stroke();
    }

    const scopeMidY = scopeY + scopeH / 2;

    // Center Crosshairs
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.6)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(scopeX, scopeMidY);
    ctx.lineTo(scopeX + scopeW, scopeMidY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Channel 1: Source Voltage v(t) (Cyan Glow)
    const waveW = scopeW > 400 ? scopeW - 130 : scopeW;
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#06b6d4';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    for (let x = 0; x < waveW; x++) {
      const timeVal = t + (x / waveW) * 0.04;
      const vy = scopeMidY - Math.sin(omega * timeVal) * (scopeH * 0.35);
      if (x === 0) ctx.moveTo(scopeX + x, vy);
      else ctx.lineTo(scopeX + x, vy);
    }
    ctx.stroke();

    // Channel 2: Loop Current i(t) (Amber Glow with phase shift phi)
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.2;
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    for (let x = 0; x < waveW; x++) {
      const timeVal = t + (x / waveW) * 0.04;
      const iy = scopeMidY - Math.sin(omega * timeVal - phi) * (scopeH * 0.3 * Math.min(1.4, 30 / Z));
      if (x === 0) ctx.moveTo(scopeX + x, iy);
      else ctx.lineTo(scopeX + x, iy);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Phasor Vector Radar if screen wide
    if (scopeW > 400) {
      const pDialX = scopeX + scopeW - 65;
      const pDialY = scopeMidY;
      const pDialR = Math.min(48, scopeH * 0.35);

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pDialX, pDialY, pDialR, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating Voltage Phasor (Cyan)
      const vAng = (omega * t) % (2 * Math.PI);
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(pDialX, pDialY);
      ctx.lineTo(pDialX + Math.cos(vAng) * pDialR * 0.85, pDialY - Math.sin(vAng) * pDialR * 0.85);
      ctx.stroke();

      // Rotating Current Phasor (Amber with lag phi)
      const iAng = vAng - phi;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(pDialX, pDialY);
      ctx.lineTo(pDialX + Math.cos(iAng) * pDialR * 0.7, pDialY - Math.sin(iAng) * pDialR * 0.7);
      ctx.stroke();

      ctx.font = 'bold 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'center';
      ctx.fillText('PHASOR RADAR', pDialX, pDialY + pDialR + 18);
      ctx.font = '10px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`Δθ = ${(phi * 180 / Math.PI).toFixed(1)}°`, pDialX, pDialY + pDialR + 32);
    }

    // Oscilloscope Legends Header Box
    ctx.fillStyle = 'rgba(8, 14, 27, 0.92)';
    ctx.fillRect(scopeX + 10, scopeY + 8, Math.min(scopeW - 20, 480), 32);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(scopeX + 10, scopeY + 8, Math.min(scopeW - 20, 480), 32);

    ctx.font = 'bold 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#06b6d4';
    ctx.fillText('CH1: Generator v(t)', scopeX + 18, scopeY + 28);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`CH2: Loop Current i(t) [Lag: ${(phi * 180 / Math.PI).toFixed(1)}°]`, scopeX + 185, scopeY + 28);

    // Axis indicator
    ctx.font = 'bold 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#64748b';
    ctx.fillText('Time t (seconds) ►', scopeX + waveW - 120, scopeH + scopeY - 12);
  }
}

// ---------------------------------------------------------------------------
// 2. THREE-PHASE GRID & REVOLVING FIELD RENDERER
// ---------------------------------------------------------------------------
export interface ThreePhaseParams {
  voltage: number; // V
  frequency: number; // Hz
  loadTorque: number; // Nm
  excitationCurrent: number; // A
}

export function renderThreePhase(rc: RenderContext, p: ThreePhaseParams) {
  const { ctx, w, h, t } = rc;
  const { voltage, frequency, loadTorque, excitationCurrent } = p;

  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#ef4444';
  ctx.fillText('IEEE 141 / IEC 60034 • 3-PHASE BALANCED GRID & STATOR REVOLVING MMF', 18, 22);

  const omega = 2 * Math.PI * frequency;
  const midY = h * 0.5;

  const phaseColors = [
    { name: 'R', color: '#ef4444', phi: 0, label: 'Phase R (0°)' },
    { name: 'Y', color: '#eab308', phi: (2 * Math.PI) / 3, label: 'Phase Y (-120°)' },
    { name: 'B', color: '#2563eb', phi: (4 * Math.PI) / 3, label: 'Phase B (-240°)' },
  ];

  const waveW = w > 580 ? Math.max(220, w * 0.56) : w - 40;

  // Waveform Scope Screen
  ctx.fillStyle = '#020614';
  ctx.fillRect(30, 45, waveW - 30, h - 75);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(30, 45, waveW - 30, h - 75);

  // Neutral Zero Line
  ctx.strokeStyle = '#64748b';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(30, midY);
  ctx.lineTo(waveW, midY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Draw 3 Balanced Sinusoids
  phaseColors.forEach((pc) => {
    ctx.strokeStyle = pc.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 30; x <= waveW; x++) {
      const timeVal = t + ((x - 30) / (waveW - 30)) * 0.04;
      const y = midY - Math.sin(omega * timeVal - pc.phi) * (h * 0.32);
      if (x === 30) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  });

  // Stator 2D Revolving Magnetic Field Dial on Right
  if (w > 580) {
    const dialCenterX = waveW + (w - waveW) * 0.5;
    const dialCenterY = midY;
    const dialRadius = Math.min(75, h * 0.36, (w - waveW) * 0.42);

    // Stator Core Ring
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(dialCenterX, dialCenterY, dialRadius, 0, 2 * Math.PI);
    ctx.stroke();

    // 3 Stator Coils (R, Y, B at 120 deg apart)
    const coilAngles = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];
    coilAngles.forEach((ang, idx) => {
      const cx = dialCenterX + Math.cos(ang) * dialRadius;
      const cy = dialCenterY - Math.sin(ang) * dialRadius;
      ctx.fillStyle = phaseColors[idx].color;
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, 2 * Math.PI);
      ctx.fill();
    });

    // Revolving Net Magnetic Field Vector B_net
    const rotAngle = (omega * t) % (2 * Math.PI);
    const bVecX = dialCenterX + Math.cos(rotAngle) * (dialRadius * 0.85);
    const bVecY = dialCenterY - Math.sin(rotAngle) * (dialRadius * 0.85);

    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 3.5;
    ctx.shadowColor = '#10b981';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(dialCenterX, dialCenterY);
    ctx.lineTo(bVecX, bVecY);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Arrowhead
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(bVecX, bVecY, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = 'bold 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#10b981';
    ctx.fillText('B_net: Revolving MMF Vector', dialCenterX - 65, dialCenterY + dialRadius + 22);
  }

  // Legend
  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#ef4444';
  ctx.fillText('[R] Phase R (0° Ref)', 40, 36);
  ctx.fillStyle = '#eab308';
  ctx.fillText('[Y] Phase Y (-120° Lag)', 210, 36);
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('[B] Phase B (-240° Lag)', 400, 36);
}

// ---------------------------------------------------------------------------
// 3. SYNCHRONOUS BUCK-BOOST CONVERTER RENDERER
// ---------------------------------------------------------------------------
export interface BuckBoostParams {
  dutyCycle: number; // D (0.1 - 0.9)
  inputVoltage: number; // Vin (V)
  switchingFreq: number; // kHz
  inductance: number; // uH
  loadResistance?: number; // Ohm
}

export function renderBuckBoost(rc: RenderContext, p: BuckBoostParams) {
  const { ctx, w, h, t } = rc;
  const { dutyCycle: D, inputVoltage: Vin, switchingFreq: fswKhz, inductance: L_uH } = p;
  const Rload = p.loadResistance ?? 20;
  const fsw = fswKhz * 1e3;
  const L = L_uH * 1e-6;

  // Exact CCM vs DCM physics
  const Lcrit = ((1 - D) * (1 - D) * Rload) / (2 * fsw);
  const isCCM = L > Lcrit;
  const deltaIL = (Vin * D) / (L * fsw);

  let Vout = 0;
  let ILavg = 0;
  let Ipeak = 0;
  let Imin = 0;
  let D2 = 1 - D;

  if (isCCM) {
    Vout = -Vin * (D / (1 - D));
    const Iout = Math.abs(Vout) / Rload;
    ILavg = Iout / (1 - D);
    Ipeak = ILavg + deltaIL / 2;
    Imin = Math.max(0, ILavg - deltaIL / 2);
  } else {
    Vout = -Vin * D * Math.sqrt(Rload / (2 * L * fsw));
    Ipeak = deltaIL;
    Imin = 0;
    D2 = Math.min(1 - D, (Vin * D) / Math.max(0.01, Math.abs(Vout)));
    ILavg = 0.5 * Ipeak * (D + D2);
  }

  const Ts_us = 1000 / fswKhz;

  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, w, h);

  // Header Banner + Live Vout & Mode Badge
  ctx.font = 'bold 12px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('IEEE Std 1573 • INVERTING BUCK-BOOST CONVERTER', 20, 24);

  const modeColor = isCCM ? '#10b981' : '#f59e0b';
  const modeLabel = isCCM ? 'CCM (Continuous)' : 'DCM (Discontinuous)';
  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = modeColor;
  ctx.fillText(`${modeLabel} | V_out = ${Vout.toFixed(2)} V | T_s = ${Ts_us.toFixed(1)} µs`, 20, 42);

  const plotLeft = 58;
  const hasSchematic = w >= 620;
  const plotRight = hasSchematic ? Math.round(w * 0.63) : w - 24;
  const plotW = Math.max(120, plotRight - plotLeft);

  // Frequency-scaled timebase: 20 kHz -> ~2.4 cycles, 100 kHz -> ~4.5 cycles, 300 kHz -> ~8.5 cycles
  const visibleCycles = 2.0 + (fswKhz / 45);
  const periodW = plotW / visibleCycles;
  const scrollOffset = (t * 45) % periodW;

  // --- CHANNEL 1: MOSFET Gate Drive PWM v_GS(t) ---
  const ch1Top = 64;
  const ch1Bot = Math.round(h * 0.36);
  const ch1HighY = ch1Top + 26;
  const ch1LowY = ch1Bot - 10;

  // Channel 1 Badge
  ctx.fillStyle = 'rgba(6, 182, 212, 0.16)';
  ctx.strokeStyle = '#06b6d4';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(20, ch1Top - 2, 38, 16, 4);
  ctx.fill();
  ctx.stroke();
  ctx.font = 'bold 10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#22d3ee';
  ctx.fillText('CH1', 27, ch1Top + 10);

  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#22d3ee';
  ctx.fillText(`Gate PWM v_GS(t)  [D = ${(D * 100).toFixed(0)}%, f_sw = ${fswKhz} kHz]`, 64, ch1Top + 10);

  // 0V baseline for CH1
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(plotLeft, ch1LowY);
  ctx.lineTo(plotRight, ch1LowY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = '9px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#64748b';
  ctx.fillText('12V', 24, ch1HighY + 4);
  ctx.fillText('0V', 28, ch1LowY + 4);

  ctx.strokeStyle = '#06b6d4';
  ctx.lineWidth = 2.5;
  ctx.shadowColor = '#06b6d4';
  ctx.shadowBlur = 5;
  ctx.beginPath();
  for (let px = 0; px <= plotW; px++) {
    const x = plotLeft + px;
    const phase = ((px + scrollOffset) % periodW) / periodW;
    const y = phase < D ? ch1HighY : ch1LowY;
    if (px === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;

  // --- CHANNEL 2: Inductor Current i_L(t) (Scaled by I_peak, I_min, CCM vs DCM) ---
  const ch2Top = Math.round(h * 0.44);
  const ch2Bot = h - 58;
  const ch2ZeroY = ch2Bot - 10;
  const ch2MaxY = ch2Top + 28;
  const ch2AmpH = Math.max(40, ch2ZeroY - ch2MaxY);

  // Dynamic current scale so ripple & DC offset changes are clearly visible
  const scaleMaxA = Math.max(2.0, Math.ceil(Ipeak * 1.2 * 2) / 2);
  const mapCurrentToY = (amps: number) => ch2ZeroY - Math.min(1.05, amps / scaleMaxA) * ch2AmpH;

  // Channel 2 Badge
  ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(20, ch2Top - 2, 38, 16, 4);
  ctx.fill();
  ctx.stroke();
  ctx.font = 'bold 10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#fbbf24';
  ctx.fillText('CH2', 27, ch2Top + 10);

  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#fbbf24';
  ctx.fillText(
    `Inductor Current i_L(t)  [I_pk=${Ipeak.toFixed(2)}A, I_avg=${ILavg.toFixed(2)}A, ΔI_L=${deltaIL.toFixed(2)}A]`,
    64,
    ch2Top + 10
  );

  // 0 A baseline
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(plotLeft, ch2ZeroY);
  ctx.lineTo(plotRight, ch2ZeroY);
  ctx.stroke();

  // I_avg reference line
  const avgY = mapCurrentToY(ILavg);
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
  ctx.beginPath();
  ctx.moveTo(plotLeft, avgY);
  ctx.lineTo(plotRight, avgY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Y-axis scale ticks
  ctx.font = '9px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#64748b';
  ctx.fillText(`${scaleMaxA.toFixed(1)}A`, 20, ch2MaxY + 4);
  ctx.fillText('0.0A', 24, ch2ZeroY + 3);
  ctx.fillStyle = '#fbbf24';
  ctx.fillText(`avg`, 28, Math.max(ch2MaxY + 14, Math.min(ch2ZeroY - 8, avgY + 3)));

  // Plot actual i_L(t) in Amps
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.5;
  ctx.shadowColor = '#f59e0b';
  ctx.shadowBlur = 5;
  ctx.beginPath();
  for (let px = 0; px <= plotW; px++) {
    const x = plotLeft + px;
    const phase = ((px + scrollOffset) % periodW) / periodW;
    let iAmps = 0;
    if (isCCM) {
      if (phase < D) {
        iAmps = Imin + (phase / Math.max(0.001, D)) * (Ipeak - Imin);
      } else {
        iAmps = Ipeak - ((phase - D) / Math.max(0.001, 1 - D)) * (Ipeak - Imin);
      }
    } else {
      if (phase < D) {
        iAmps = (phase / Math.max(0.001, D)) * Ipeak;
      } else if (phase < D + D2) {
        iAmps = Ipeak * (1 - (phase - D) / Math.max(0.001, D2));
      } else {
        iAmps = 0; // DCM zero-current dead-time
      }
    }
    const y = mapCurrentToY(iAmps);
    if (px === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;

  // --- Bottom Telemetry & Physics Summary Bar ---
  const legY = h - 42;
  ctx.fillStyle = 'rgba(8, 14, 27, 0.95)';
  ctx.fillRect(20, legY, w - 40, 34);
  ctx.strokeStyle = isCCM ? 'rgba(16, 185, 129, 0.4)' : 'rgba(245, 158, 11, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(20, legY, w - 40, 34);

  ctx.font = '10.5px "IBM Plex Mono", monospace';
  ctx.fillStyle = modeColor;
  const statusDesc = isCCM
    ? `CCM ACTIVE (L=${L_uH}µH > L_crit=${(Lcrit * 1e6).toFixed(1)}µH) | I_min=${Imin.toFixed(2)}A > 0`
    : `DCM ACTIVE (L=${L_uH}µH ≤ L_crit=${(Lcrit * 1e6).toFixed(1)}µH) | Zero-current dead-time = ${((1 - D - D2) * 100).toFixed(0)}%`;
  ctx.fillText(statusDesc, 30, legY + 21);

  // --- RIGHT PANEL: Live Animated Power-Stage Topology Schematic ---
  if (hasSchematic) {
    const schX = plotRight + 16;
    const schY = 54;
    const schW = w - schX - 20;
    const schH = legY - schY - 10;

    ctx.fillStyle = 'rgba(11, 18, 32, 0.92)';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(schX, schY, schW, schH, 10);
    ctx.fill();
    ctx.stroke();

    // Slowed switching phase (0..1) so human eye can track Q1 ON vs D1 OFF vs DCM dead-time
    const simPhase = (t * 0.45) % 1;
    const isOn = simPhase < D;
    const isFreewheel = !isOn && (isCCM || simPhase < D + D2);
    const isDeadTime = !isOn && !isFreewheel;

    ctx.font = 'bold 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('POWER STAGE TOPOLOGY', schX + 12, schY + 18);

    // Schematic coordinates
    const leftRailX = schX + 28;
    const midRailX = schX + Math.round(schW * 0.46);
    const capRailX = schX + Math.round(schW * 0.72);
    const rightRailX = schX + schW - 24;
    const topBusY = schY + 58;
    const botBusY = schY + schH - 54;
    const midBusY = Math.round((topBusY + botBusY) / 2);

    // Base wires (dimmed)
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    // Bottom ground rail
    ctx.moveTo(leftRailX, botBusY);
    ctx.lineTo(rightRailX, botBusY);
    // Input source vertical
    ctx.moveTo(leftRailX, botBusY);
    ctx.lineTo(leftRailX, topBusY);
    // Top rail from Vin to Q1 to node A (midRailX)
    ctx.moveTo(leftRailX, topBusY);
    ctx.lineTo(midRailX, topBusY);
    // Inductor shunt branch (midRailX)
    ctx.moveTo(midRailX, topBusY);
    ctx.lineTo(midRailX, botBusY);
    // Diode branch (midRailX -> capRailX)
    ctx.moveTo(midRailX, topBusY);
    ctx.lineTo(rightRailX, topBusY);
    // Cap & Load vertical branches
    ctx.moveTo(capRailX, topBusY);
    ctx.lineTo(capRailX, botBusY);
    ctx.moveTo(rightRailX, topBusY);
    ctx.lineTo(rightRailX, botBusY);
    ctx.stroke();

    // Highlight active conduction loop
    ctx.lineWidth = 2.5;
    if (isOn) {
      ctx.strokeStyle = '#06b6d4';
      ctx.beginPath();
      ctx.moveTo(leftRailX, botBusY);
      ctx.lineTo(leftRailX, topBusY);
      ctx.lineTo(midRailX, topBusY);
      ctx.lineTo(midRailX, botBusY);
      ctx.lineTo(leftRailX, botBusY);
      ctx.stroke();
    } else if (isFreewheel) {
      ctx.strokeStyle = '#10b981';
      ctx.beginPath();
      ctx.moveTo(midRailX, botBusY);
      ctx.lineTo(midRailX, topBusY);
      ctx.lineTo(rightRailX, topBusY);
      ctx.lineTo(rightRailX, botBusY);
      ctx.lineTo(midRailX, botBusY);
      ctx.stroke();
    }

    // Animated current dots along active loop
    const dotPhase = (t * 2.2) % 1;
    const drawDot = (x: number, y: number, color: string) => {
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    };
    if (isOn) {
      drawDot(leftRailX + (midRailX - leftRailX) * dotPhase, topBusY, '#22d3ee');
      drawDot(midRailX, topBusY + (botBusY - topBusY) * dotPhase, '#fbbf24');
    } else if (isFreewheel) {
      drawDot(midRailX + (rightRailX - midRailX) * dotPhase, topBusY, '#34d399');
      drawDot(rightRailX, topBusY + (botBusY - topBusY) * dotPhase, '#34d399');
    }

    // Component 1: V_in Source circle
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = isOn ? '#22d3ee' : '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(leftRailX, midBusY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = 'bold 9px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`${Vin}V`, leftRailX - 9, midBusY + 3);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Vin', leftRailX - 8, topBusY - 8);

    // Component 2: MOSFET Q1 (top rail between leftRailX & midRailX)
    const q1X = Math.round((leftRailX + midRailX) / 2);
    ctx.fillStyle = isOn ? '#083344' : '#0f172a';
    ctx.strokeStyle = isOn ? '#22d3ee' : '#475569';
    ctx.beginPath();
    ctx.roundRect(q1X - 16, topBusY - 10, 32, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isOn ? '#22d3ee' : '#64748b';
    ctx.fillText(isOn ? 'Q1 ON' : 'Q1', q1X - (isOn ? 13 : 6), topBusY + 3);

    // Component 3: Shunt Inductor L (vertical on midRailX)
    ctx.fillStyle = !isDeadTime ? '#451a03' : '#0f172a';
    ctx.strokeStyle = !isDeadTime ? '#f59e0b' : '#475569';
    ctx.beginPath();
    ctx.roundRect(midRailX - 13, midBusY - 18, 26, 36, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = !isDeadTime ? '#fbbf24' : '#64748b';
    ctx.fillText('L', midRailX - 3, midBusY - 2);
    ctx.font = '8px "IBM Plex Mono", monospace';
    ctx.fillText(`${L_uH}µH`, midRailX - 11, midBusY + 10);

    // Component 4: Diode D1 (top rail between midRailX & capRailX)
    const d1X = Math.round((midRailX + capRailX) / 2);
    ctx.fillStyle = isFreewheel ? '#064e3b' : '#0f172a';
    ctx.strokeStyle = isFreewheel ? '#10b981' : '#475569';
    ctx.beginPath();
    ctx.roundRect(d1X - 16, topBusY - 10, 32, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.font = 'bold 9px "IBM Plex Mono", monospace';
    ctx.fillStyle = isFreewheel ? '#34d399' : '#64748b';
    ctx.fillText(isFreewheel ? 'D1 ON' : 'D1', d1X - (isFreewheel ? 13 : 6), topBusY + 3);

    // Component 5: C_out & R_load + Inverted Output Readout
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#64748b';
    ctx.beginPath();
    ctx.roundRect(capRailX - 10, midBusY - 12, 20, 24, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('C', capRailX - 3, midBusY + 3);

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#f43f5e';
    ctx.beginPath();
    ctx.roundRect(rightRailX - 13, midBusY - 14, 26, 28, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fda4af';
    ctx.fillText(`${Rload}Ω`, rightRailX - 10, midBusY + 3);
    ctx.fillStyle = '#f43f5e';
    ctx.fillText(`${Vout.toFixed(1)}V`, rightRailX - 24, topBusY - 8);

    // Bottom Live State Badge inside Schematic Card
    const badgeY = schY + schH - 34;
    ctx.fillStyle = isOn ? 'rgba(6, 182, 212, 0.14)' : isFreewheel ? 'rgba(16, 185, 129, 0.14)' : 'rgba(245, 158, 11, 0.14)';
    ctx.strokeStyle = isOn ? '#06b6d4' : isFreewheel ? '#10b981' : '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(schX + 10, badgeY, schW - 20, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.font = 'bold 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = isOn ? '#22d3ee' : isFreewheel ? '#34d399' : '#fbbf24';
    const phaseText = isOn
      ? `PHASE: DT_s (Q1 ON -> L Charging)`
      : isFreewheel
        ? `PHASE: (1-D)T_s (D1 ON -> Load)`
        : `PHASE: DCM Dead-Time (i_L = 0 A)`;
    ctx.fillText(phaseText, schX + 18, badgeY + 15);
  }
}

// ---------------------------------------------------------------------------
// 4. SALLEN-KEY ACTIVE FILTER RENDERER
// ---------------------------------------------------------------------------
export interface SallenKeyParams {
  cutoffFreq: number; // Hz
  qualityFactor: number; // Q
  gain: number; // Av
  testFreq: number; // Hz
}

export function renderSallenKey(rc: RenderContext, p: SallenKeyParams) {
  const { ctx, w, h, t } = rc;
  const { cutoffFreq, qualityFactor, gain, testFreq } = p;

  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#8b5cf6';
  ctx.fillText('ACTIVE SALLEN-KEY 2ND-ORDER LOW-PASS FILTER • BODE PLOT & TIME PROBE', 18, 22);

  const plotX = 50;
  const plotY = 55;
  const plotW = Math.max(160, Math.min(360, w * 0.48));
  const plotH = h - 95;

  // Bode Box
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(plotX, plotY, plotW, plotH);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(plotX, plotY, plotW, plotH);

  ctx.font = '10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#c084fc';
  ctx.fillText(`BODE MAGNITUDE CURVE (Q = ${qualityFactor.toFixed(2)})`, plotX + 12, plotY + 20);

  // Bode Magnitude Curve
  ctx.strokeStyle = '#a855f7';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i < plotW; i++) {
    const fPlot = 50 * Math.pow(200, i / plotW);
    const r = fPlot / cutoffFreq;
    const mag = 1 / Math.sqrt(Math.pow(1 - r * r, 2) + Math.pow(r / qualityFactor, 2));
    const db = 20 * Math.log10(Math.max(0.001, mag));
    const py = plotY + 30 - db * 2.5;
    const clampedY = Math.min(plotY + plotH - 5, Math.max(plotY + 5, py));
    if (i === 0) ctx.moveTo(plotX + i, clampedY);
    else ctx.lineTo(plotX + i, clampedY);
  }
  ctx.stroke();

  // Test Frequency Cursor
  const testRatio = Math.max(0, Math.min(1, Math.log10(testFreq / 50) / Math.log10(200)));
  const curX = plotX + testRatio * plotW;
  ctx.strokeStyle = '#06b6d4';
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(curX, plotY);
  ctx.lineTo(curX, plotY + plotH);
  ctx.stroke();
  ctx.setLineDash([]);

  // Time Domain Oscilloscope Probe (Right)
  if (w > 540) {
    const scopeX = plotX + plotW + 30;
    const scopeW = w - scopeX - 30;
    const scopeMidY = plotY + plotH / 2;

    ctx.fillStyle = '#020614';
    ctx.fillRect(scopeX, plotY, scopeW, plotH);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(scopeX, plotY, scopeW, plotH);

    const rIn = testFreq / cutoffFreq;
    const probeMag = 1 / Math.sqrt(Math.pow(1 - rIn * rIn, 2) + Math.pow(rIn / qualityFactor, 2));

    // Input Signal (Ghost cyan)
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = scopeX; x < scopeX + scopeW; x++) {
      const timeVal = t + ((x - scopeX) / scopeW) * 0.03;
      const y = scopeMidY - Math.sin(2 * Math.PI * testFreq * timeVal * 0.05) * 40;
      if (x === scopeX) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Filtered Output Signal (Solid purple)
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = scopeX; x < scopeX + scopeW; x++) {
      const timeVal = t + ((x - scopeX) / scopeW) * 0.03;
      const y = scopeMidY - Math.sin(2 * Math.PI * testFreq * timeVal * 0.05) * (probeMag * 40);
      if (x === scopeX) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.font = '10px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#06b6d4';
    ctx.fillText('┄ Input Test Tone', scopeX + 14, plotY + 20);
    ctx.fillStyle = '#c084fc';
    ctx.fillText('— Filtered Output', scopeX + 160, plotY + 20);
  }
}

// ---------------------------------------------------------------------------
// 5. RF TRANSMISSION LINE & TEM STANDING WAVE RENDERER
// ---------------------------------------------------------------------------
export interface TransmissionLineParams {
  loadImpedance: number; // ZL
  lineImpedance: number; // Z0
  frequency: number; // MHz
  lineLength?: number; // m
}

export function renderTransmissionLine(rc: RenderContext, p: TransmissionLineParams) {
  const { ctx, w, h, t } = rc;
  const { loadImpedance, lineImpedance, frequency } = p;
  const l = Math.max(0, p.lineLength !== undefined ? p.lineLength : 2.0);

  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('RF TRANSMISSION LINE • TEM PROPAGATION & VOLTAGE STANDING WAVE RATIO (VSWR)', 18, 22);

  const ZL = loadImpedance;
  const Z0 = lineImpedance;
  const gamma = (ZL - Z0) / (ZL + Z0);
  const absGamma = Math.abs(gamma);
  const vswr = (1 + absGamma) / Math.max(0.001, 1 - absGamma);

  const midY = h * 0.5;
  const lineStart = 45;
  const lineEnd = w - 45;
  const lineW = lineEnd - lineStart;

  // Waveguide Boundary Box
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(lineStart, midY - 60, lineW, 120);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(lineStart, midY - 60, lineW, 120);

  // Center Conductor Line
  ctx.strokeStyle = '#475569';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(lineStart, midY);
  ctx.lineTo(lineEnd, midY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Forward Wave (Ghost Cyan) & Net Standing Wave scaled by RF frequency (lambda = c / f)
  const spatialCycles = Math.max(1.5, Math.min(12.0, (frequency / 300) * 4.0));
  const wavelengthM = 300 / Math.max(1, frequency);

  ctx.strokeStyle = 'rgba(6, 182, 212, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let x = 0; x <= lineW; x++) {
    const pos = (x / lineW) * spatialCycles * 2 * Math.PI;
    const inc = Math.sin(pos - t * 6);
    const y = midY - inc * 35;
    if (x === 0) ctx.moveTo(lineStart + x, y);
    else ctx.lineTo(lineStart + x, y);
  }
  ctx.stroke();

  // Net Standing Wave (Solid Sky Blue)
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 0; x <= lineW; x++) {
    const pos = (x / lineW) * spatialCycles * 2 * Math.PI;
    const inc = Math.sin(pos - t * 6);
    const ref = gamma * Math.sin(pos + t * 6);
    const y = midY - (inc + ref) * 35;
    if (x === 0) ctx.moveTo(lineStart + x, y);
    else ctx.lineTo(lineStart + x, y);
  }
  ctx.stroke();

  // Load Termination Symbol at Far Right
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(lineEnd - 6, midY - 25, 12, 50);
  ctx.font = 'bold 10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#ef4444';
  ctx.fillText(`Z_L: ${ZL}Ω`, lineEnd - 45, midY - 35);

  // VSWR, Wavelength & Input Impedance Overlay
  const betaL = (2 * Math.PI * l) / wavelengthM;
  const cB = Math.cos(betaL);
  const sB = Math.sin(betaL);
  const denR = Z0 * cB;
  const denI = ZL * sB;
  const denSq = Math.max(1e-12, denR * denR + denI * denI);
  const zinR = (Z0 * ZL * cB * denR + Z0 * Z0 * sB * denI) / denSq;
  const zinX = (Z0 * Z0 * sB * denR - Z0 * ZL * cB * denI) / denSq;
  const xSign = zinX >= 0 ? '+' : '-';

  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = vswr > 2 ? '#ef4444' : '#10b981';
  ctx.fillText(`VSWR = ${vswr.toFixed(2)}:1 | |Γ| = ${absGamma.toFixed(3)} | λ = ${wavelengthM.toFixed(2)} m | Z_in = ${zinR.toFixed(1)}${xSign}j${Math.abs(zinX).toFixed(1)}Ω (l=${l.toFixed(2)}m)`, lineStart + 10, midY - 70);
}

// ---------------------------------------------------------------------------
// 6. OPERATIONAL AMPLIFIER (OP-AMP) CIRCUITS RENDERER
// ---------------------------------------------------------------------------
export interface OpAmpParams {
  config: number; // 0=inverting, 1=non-inverting, 2=integrator, 3=differentiator
  rf: number; // kOhm
  rin: number; // kOhm
  vin: number; // V
  freq: number; // Hz
  vsupply: number; // V
}

export function renderOpAmp(rc: RenderContext, p: OpAmpParams) {
  const { ctx, w, h, t } = rc;
  const config = Math.round(p.config || 0);
  const Rf = (p.rf || 10) * 1e3;
  const Rin = (p.rin || 2) * 1e3;
  const Vin = p.vin || 2.0;
  const freq = p.freq || 1000;
  const Vsupply = p.vsupply || 15.0;

  const vRail = Vsupply - 1.2;
  const omega = 2 * Math.PI * freq;
  let gain = 1.0;
  if (config === 0) gain = -Rf / Rin;
  else if (config === 1) gain = 1.0 + Rf / Rin;
  else if (config === 2) gain = 1.0 / (omega * Rin * 10e-9);
  else gain = omega * Rf * 10e-9;

  const vOutPeakUnclipped = Math.abs(gain) * Vin;
  const isSaturated = vOutPeakUnclipped >= vRail;
  const vOutPeak = Math.min(vRail, vOutPeakUnclipped);

  const configNames = ['Inverting Amplifier', 'Non-Inverting Amplifier', 'Active Integrator', 'Active Differentiator'];

  // Background
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, w, h);

  // Divide canvas into Left: Schematic, Right: Oscilloscope
  const splitX = Math.floor(w * 0.46);

  // --- LEFT: SCHEMATIC ---
  ctx.save();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1;
  ctx.strokeRect(12, 12, splitX - 24, h - 24);

  // Title
  ctx.font = 'bold 12px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#06b6d4';
  ctx.fillText(configNames[config].toUpperCase(), 24, 34);
  ctx.font = '10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#64748b';
  ctx.fillText('ANALOG ACTIVE OP-AMP KERNEL', 24, 48);

  // Op-Amp Triangle coordinates
  const triX = splitX * 0.58;
  const triY = h * 0.52;
  const triW = 80;
  const triH = 90;

  // Triangle body
  ctx.strokeStyle = '#38bdf8';
  ctx.fillStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(triX - triW / 2, triY - triH / 2);
  ctx.lineTo(triX - triW / 2, triY + triH / 2);
  ctx.lineTo(triX + triW / 2, triY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inverting (-) and Non-inverting (+) text
  ctx.font = 'bold 16px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#f87171';
  ctx.fillText('–', triX - triW / 2 + 10, triY - 14);
  ctx.fillStyle = '#34d399';
  ctx.fillText('+', triX - triW / 2 + 10, triY + 24);

  // Power rails (+Vcc, -Vee)
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(triX, triY - triH / 4 - 6);
  ctx.lineTo(triX, triY - triH / 2 - 20);
  ctx.moveTo(triX, triY + triH / 4 + 6);
  ctx.lineTo(triX, triY + triH / 2 + 20);
  ctx.stroke();
  ctx.font = '9px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#ef4444';
  ctx.fillText(`+${Vsupply}V`, triX - 12, triY - triH / 2 - 24);
  ctx.fillStyle = '#3b82f6';
  ctx.fillText(`-${Vsupply}V`, triX - 12, triY + triH / 2 + 32);

  // Terminal pins
  const invPinY = triY - 18;
  const nonPinY = triY + 18;
  const pinStartX = triX - triW / 2;
  const outPinX = triX + triW / 2;

  // Output wire
  ctx.strokeStyle = isSaturated ? '#ef4444' : '#06b6d4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(outPinX, triY);
  ctx.lineTo(splitX - 30, triY);
  ctx.stroke();
  ctx.fillStyle = isSaturated ? '#ef4444' : '#06b6d4';
  ctx.beginPath();
  ctx.arc(splitX - 30, triY, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillText(`Vout`, splitX - 25, triY - 6);

  // Circuit Wiring based on config
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.8;

  if (config === 0 || config === 2 || config === 3) {
    // Inverting / Integrator / Differentiator: Non-inverting (+) connected to GND
    ctx.beginPath();
    ctx.moveTo(pinStartX, nonPinY);
    ctx.lineTo(pinStartX - 35, nonPinY);
    ctx.lineTo(pinStartX - 35, nonPinY + 30);
    ctx.stroke();
    // GND symbol
    const gX = pinStartX - 35;
    const gY = nonPinY + 30;
    ctx.beginPath();
    ctx.moveTo(gX - 10, gY); ctx.lineTo(gX + 10, gY);
    ctx.moveTo(gX - 6, gY + 3); ctx.lineTo(gX + 6, gY + 3);
    ctx.moveTo(gX - 2, gY + 6); ctx.lineTo(gX + 2, gY + 6);
    ctx.stroke();

    // Input branch to (-)
    const inJuncX = pinStartX - 60;
    ctx.beginPath();
    ctx.moveTo(pinStartX, invPinY);
    ctx.lineTo(inJuncX, invPinY);
    ctx.stroke();

    // Input Component (Rin or Cin)
    ctx.beginPath();
    ctx.moveTo(inJuncX, invPinY);
    ctx.lineTo(inJuncX - 60, invPinY);
    ctx.stroke();
    // Box
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(inJuncX - 48, invPinY - 10, 36, 20);
    ctx.strokeRect(inJuncX - 48, invPinY - 10, 36, 20);
    ctx.font = '9px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(config === 3 ? '10nF' : `${(Rin / 1e3).toFixed(1)}k`, inJuncX - 44, invPinY + 4);

    // AC Vin source
    const srcX = inJuncX - 85;
    ctx.beginPath();
    ctx.moveTo(inJuncX - 60, invPinY);
    ctx.lineTo(srcX, invPinY);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(srcX - 12, invPinY, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('~', srcX - 16, invPinY + 4);
    ctx.fillText(`Vin ${Vin}V`, srcX - 35, invPinY - 18);

    // Feedback Loop (above triangle)
    const fbTopY = triY - triH / 2 - 35;
    const fbOutX = outPinX + 25;
    ctx.beginPath();
    ctx.moveTo(inJuncX, invPinY);
    ctx.lineTo(inJuncX, fbTopY);
    ctx.lineTo(fbOutX, fbTopY);
    ctx.lineTo(fbOutX, triY);
    ctx.stroke();
    // Feedback Component (Rf or Cf)
    const fbCompX = (inJuncX + fbOutX) / 2;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(fbCompX - 22, fbTopY - 10, 44, 20);
    ctx.strokeRect(fbCompX - 22, fbTopY - 10, 44, 20);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(config === 2 ? '10nF (Cf)' : `${(Rf / 1e3).toFixed(0)}k (Rf)`, fbCompX - 18, fbTopY + 4);

    // Virtual ground label
    ctx.font = 'bold 9px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#a855f7';
    ctx.fillText('V_– ≈ 0V (Virtual GND)', inJuncX - 20, invPinY - 8);
  } else {
    // Non-inverting amplifier
    // Vin connected to (+)
    ctx.beginPath();
    ctx.moveTo(pinStartX, nonPinY);
    ctx.lineTo(pinStartX - 60, nonPinY);
    ctx.stroke();
    const srcX = pinStartX - 80;
    ctx.beginPath();
    ctx.arc(srcX, nonPinY, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('~', srcX - 4, nonPinY + 4);
    ctx.fillText(`Vin ${Vin}V`, srcX - 25, nonPinY - 18);

    // Feedback network to (-)
    const fbNodeX = pinStartX - 40;
    const fbTopY = triY - triH / 2 - 35;
    const fbOutX = outPinX + 25;
    ctx.beginPath();
    ctx.moveTo(pinStartX, invPinY);
    ctx.lineTo(fbNodeX, invPinY);
    ctx.lineTo(fbNodeX, fbTopY);
    ctx.lineTo(fbOutX, fbTopY);
    ctx.lineTo(fbOutX, triY);
    ctx.stroke();

    // Rf box
    const fbCompX = (fbNodeX + fbOutX) / 2;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(fbCompX - 22, fbTopY - 10, 44, 20);
    ctx.strokeRect(fbCompX - 22, fbTopY - 10, 44, 20);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`${(Rf / 1e3).toFixed(0)}k (Rf)`, fbCompX - 18, fbTopY + 4);

    // Rin from (-) down to GND
    const gndY = triY + 50;
    ctx.beginPath();
    ctx.moveTo(fbNodeX, invPinY);
    ctx.lineTo(fbNodeX, gndY);
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(fbNodeX - 12, (invPinY + gndY) / 2 - 12, 24, 24);
    ctx.strokeRect(fbNodeX - 12, (invPinY + gndY) / 2 - 12, 24, 24);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`${(Rin / 1e3).toFixed(1)}k`, fbNodeX - 10, (invPinY + gndY) / 2 + 4);
  }
  ctx.restore();

  // --- RIGHT: DUAL-TRACE OSCILLOSCOPE ---
  ctx.save();
  const oscX = splitX + 8;
  const oscY = 12;
  const oscW = w - splitX - 20;
  const oscH = h - 24;

  ctx.fillStyle = '#020617';
  ctx.fillRect(oscX, oscY, oscW, oscH);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(oscX, oscY, oscW, oscH);

  // CRT Scope Grid
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.6)';
  ctx.lineWidth = 1;
  const gridDivsX = 10;
  const gridDivsY = 8;
  for (let gx = 1; gx < gridDivsX; gx++) {
    const x = oscX + (gx / gridDivsX) * oscW;
    ctx.beginPath();
    ctx.moveTo(x, oscY);
    ctx.lineTo(x, oscY + oscH);
    ctx.stroke();
  }
  for (let gy = 1; gy < gridDivsY; gy++) {
    const y = oscY + (gy / gridDivsY) * oscH;
    ctx.beginPath();
    ctx.moveTo(oscX, y);
    ctx.lineTo(oscX + oscW, y);
    ctx.stroke();
  }

  // Center axes
  const midY = oscY + oscH / 2;
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.7)';
  ctx.setLineDash([2, 2]);
  ctx.beginPath();
  ctx.moveTo(oscX, midY); ctx.lineTo(oscX + oscW, midY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Rail Clipping Lines
  const vScale = (oscH * 0.4) / (Vsupply + 2);
  const railTopY = midY - vRail * vScale;
  const railBotY = midY + vRail * vScale;
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(oscX, railTopY); ctx.lineTo(oscX + oscW, railTopY);
  ctx.moveTo(oscX, railBotY); ctx.lineTo(oscX + oscW, railBotY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = '9px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#ef4444';
  ctx.fillText(`+V_SAT (+${vRail.toFixed(1)}V)`, oscX + 10, railTopY - 4);
  ctx.fillText(`-V_SAT (-${vRail.toFixed(1)}V)`, oscX + 10, railBotY + 12);

  // Waveform 1: Vin (Amber #f59e0b)
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const pts = 120;
  for (let i = 0; i <= pts; i++) {
    const phase = (i / pts) * 4 * Math.PI - t * 4;
    const v = Vin * Math.sin(phase);
    const x = oscX + (i / pts) * oscW;
    const y = midY - v * vScale;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Waveform 2: Vout (Cyan #06b6d4, Clipped in Red if saturated)
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i <= pts; i++) {
    const phase = (i / pts) * 4 * Math.PI - t * 4;
    let vOut = 0;
    if (config === 0) vOut = -(Rf / Rin) * Vin * Math.sin(phase);
    else if (config === 1) vOut = (1 + Rf / Rin) * Vin * Math.sin(phase);
    else if (config === 2) vOut = -vOutPeakUnclipped * Math.cos(phase);
    else vOut = vOutPeakUnclipped * Math.cos(phase);

    // Apply rail saturation clipping
    vOut = Math.max(-vRail, Math.min(vRail, vOut));
    const x = oscX + (i / pts) * oscW;
    const y = midY - vOut * vScale;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = isSaturated ? '#f43f5e' : '#06b6d4';
  ctx.stroke();

  // Legend & Telemetry box
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fillRect(oscX + 10, oscY + 10, oscW - 20, 36);
  ctx.strokeStyle = '#334155';
  ctx.strokeRect(oscX + 10, oscY + 10, oscW - 20, 36);

  ctx.font = 'bold 10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#f59e0b';
  ctx.fillText(`CH1 (Amber): Vin = ${Vin.toFixed(1)} Vpk`, oscX + 20, oscY + 24);
  ctx.fillStyle = isSaturated ? '#f43f5e' : '#06b6d4';
  ctx.fillText(`CH2: Vout = ${vOutPeak.toFixed(2)} Vpk | Av = ${gain.toFixed(2)}`, oscX + 20, oscY + 38);

  ctx.font = 'bold 10px "IBM Plex Mono", monospace';
  ctx.fillStyle = isSaturated ? '#ef4444' : '#10b981';
  ctx.fillText(isSaturated ? 'ALERT: RAIL SATURATION CLIPPING' : 'STATUS: LINEAR ACTIVE MODE', oscX + oscW - 220, oscY + 28);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// 7. RC & RL TRANSIENT RESPONSE RENDERER
// ---------------------------------------------------------------------------
export interface RcTransientParams {
  circuitType: number; // 0=RC, 1=RL
  resistance: number; // Ohm
  reactanceVal: number; // uF for RC, mH for RL
  vSource: number; // V
  switchingFreq: number; // Hz
}

export function renderRcTransient(rc: RenderContext, p: RcTransientParams) {
  const { ctx, w, h, t } = rc;
  const circuitType = Math.round(p.circuitType || 0);
  const R = p.resistance || 100;
  const reactanceVal = p.reactanceVal || 100;
  const V0 = p.vSource || 10;
  const f_sw = p.switchingFreq || 10;

  let tau = 0;
  if (circuitType === 0) tau = R * (reactanceVal * 1e-6);
  else tau = (reactanceVal * 1e-3) / R;

  const period = 1.0 / f_sw;
  const halfT = period / 2.0;
  const cycleTime = (t * 0.4) % period;
  const isCharging = cycleTime < halfT;
  const locT = isCharging ? cycleTime : cycleTime - halfT;
  const expTerm = Math.exp(-locT / Math.max(1e-5, tau));

  // Background
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, w, h);

  const splitX = Math.floor(w * 0.44);

  // --- LEFT: CIRCUIT SCHEMATIC ---
  ctx.save();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1;
  ctx.strokeRect(12, 12, splitX - 24, h - 24);

  // Title
  ctx.font = 'bold 12px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#06b6d4';
  ctx.fillText(circuitType === 0 ? 'RC CAPACITIVE TRANSIENT' : 'RL INDUCTIVE TRANSIENT', 24, 34);
  ctx.font = '10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#64748b';
  ctx.fillText('FIRST-ORDER ODE SWITCHING DYNAMICS', 24, 48);

  const cx = splitX * 0.48;
  const cy = h * 0.52;

  // Circuit loop
  const loopW = 160;
  const loopH = 130;
  const leftX = cx - loopW / 2;
  const rightX = cx + loopW / 2;
  const topY = cy - loopH / 2;
  const botY = cy + loopH / 2;

  // Bottom conductor to GND
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(leftX, botY);
  ctx.lineTo(rightX, botY);
  ctx.stroke();

  // DC Source on left
  ctx.beginPath();
  ctx.moveTo(leftX, botY);
  ctx.lineTo(leftX, cy + 20);
  ctx.moveTo(leftX, cy - 20);
  ctx.lineTo(leftX, topY);
  ctx.stroke();

  // Battery symbol
  ctx.strokeStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(leftX - 16, cy - 8); ctx.lineTo(leftX + 16, cy - 8); // + plate
  ctx.moveTo(leftX - 9, cy + 8); ctx.lineTo(leftX + 9, cy + 8);   // - plate
  ctx.stroke();
  ctx.font = 'bold 10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(`+${V0}V`, leftX - 45, cy + 4);

  // SPDT Switch on top left
  const swX1 = leftX + 25;
  const swX2 = leftX + 60;
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  if (isCharging) {
    ctx.moveTo(swX1, topY);
    ctx.lineTo(swX2, topY); // closed connection to V0
  } else {
    ctx.moveTo(swX1, topY);
    ctx.lineTo(swX2, topY - 18); // open to ground discharge
  }
  ctx.stroke();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(swX1, topY, 4, 0, Math.PI * 2);
  ctx.arc(swX2, topY, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '9px "IBM Plex Mono", monospace';
  ctx.fillText(isCharging ? 'STATE: CHARGE' : 'STATE: DISCHARGE', leftX + 10, topY - 24);

  // Resistor R in top branch
  const rX = cx + 15;
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(swX2, topY);
  ctx.lineTo(rX - 25, topY);
  ctx.moveTo(rX + 25, topY);
  ctx.lineTo(rightX, topY);
  ctx.stroke();

  // Resistor symbol box
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(rX - 22, topY - 12, 44, 24);
  ctx.strokeStyle = '#f59e0b';
  ctx.strokeRect(rX - 22, topY - 12, 44, 24);
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 10px "IBM Plex Mono", monospace';
  ctx.fillText(`${R}Ω`, rX - 14, topY + 4);

  // Right vertical branch (Capacitor or Inductor)
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rightX, topY);
  ctx.lineTo(rightX, cy - 20);
  ctx.moveTo(rightX, cy + 20);
  ctx.lineTo(rightX, botY);
  ctx.stroke();

  if (circuitType === 0) {
    // Capacitor parallel plates
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rightX - 16, cy - 8); ctx.lineTo(rightX + 16, cy - 8);
    ctx.moveTo(rightX - 16, cy + 8); ctx.lineTo(rightX + 16, cy + 8);
    ctx.stroke();
    ctx.font = 'bold 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#06b6d4';
    ctx.fillText(`${reactanceVal}µF`, rightX + 18, cy + 4);

    // Charge glow
    const qLevel = isCharging ? (1 - expTerm) : expTerm;
    ctx.fillStyle = `rgba(6, 182, 212, ${qLevel * 0.4})`;
    ctx.fillRect(rightX - 14, cy - 6, 28, 12);
  } else {
    // Inductor coils
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let c = 0; c < 4; c++) {
      const coilY = cy - 16 + c * 10;
      ctx.arc(rightX, coilY, 6, Math.PI * 1.5, Math.PI * 0.5, false);
    }
    ctx.stroke();
    ctx.font = 'bold 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#10b981';
    ctx.fillText(`${reactanceVal}mH`, rightX + 18, cy + 4);
  }
  ctx.restore();

  // --- RIGHT: TRANSIENT OSCILLOSCOPE ---
  ctx.save();
  const oscX = splitX + 8;
  const oscY = 12;
  const oscW = w - splitX - 20;
  const oscH = h - 24;

  ctx.fillStyle = '#020617';
  ctx.fillRect(oscX, oscY, oscW, oscH);
  ctx.strokeStyle = '#1e293b';
  ctx.strokeRect(oscX, oscY, oscW, oscH);

  // Grid
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.6)';
  ctx.lineWidth = 1;
  for (let gx = 1; gx < 10; gx++) {
    const x = oscX + (gx / 10) * oscW;
    ctx.beginPath(); ctx.moveTo(x, oscY); ctx.lineTo(x, oscY + oscH); ctx.stroke();
  }
  for (let gy = 1; gy < 8; gy++) {
    const y = oscY + (gy / 8) * oscH;
    ctx.beginPath(); ctx.moveTo(oscX, y); ctx.lineTo(oscX + oscW, y); ctx.stroke();
  }

  const pBot = oscY + oscH - 35;
  const pTop = oscY + 45;
  const pHeight = pBot - pTop;

  // Waveform plot
  const pts = 140;
  ctx.strokeStyle = '#06b6d4';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i <= pts; i++) {
    const normT = (i / pts) * period;
    const inCharge = normT < halfT;
    const lT = inCharge ? normT : normT - halfT;
    const factor = Math.exp(-lT / Math.max(1e-5, tau));
    const val = inCharge ? V0 * (1 - factor) : V0 * factor;

    const x = oscX + (i / pts) * oscW;
    const y = pBot - (val / (V0 * 1.15)) * pHeight;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Current Waveform (Emerald #10b981)
  const Imax = V0 / R;
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let i = 0; i <= pts; i++) {
    const normT = (i / pts) * period;
    const inCharge = normT < halfT;
    const lT = inCharge ? normT : normT - halfT;
    const factor = Math.exp(-lT / Math.max(1e-5, tau));
    const curVal = inCharge ? Imax * factor : -Imax * factor;

    const x = oscX + (i / pts) * oscW;
    const y = pBot - ((curVal + Imax) / (2.3 * Imax)) * pHeight;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // 63.2% tau marker line
  const tauX = oscX + (tau / period) * oscW;
  if (tauX < oscX + oscW * 0.48) {
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(tauX, pTop); ctx.lineTo(tauX, pBot);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = 'bold 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`τ = ${(tau * 1e3).toFixed(2)}ms (63.2%)`, tauX + 4, pTop + 16);
  }

  // Active time probe line
  const curProbeX = oscX + (cycleTime / period) * oscW;
  ctx.strokeStyle = '#f43f5e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(curProbeX, pTop);
  ctx.lineTo(curProbeX, pBot);
  ctx.stroke();

  // Header telemetry bar
  ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
  ctx.fillRect(oscX + 10, oscY + 8, oscW - 20, 34);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(oscX + 10, oscY + 8, oscW - 20, 34);
  ctx.font = 'bold 12px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#06b6d4';
  ctx.fillText(`CH1 V(t): ${(circuitType === 0 ? (isCharging ? V0 * (1 - expTerm) : V0 * expTerm) : 0).toFixed(2)} V`, oscX + 20, oscY + 30);
  ctx.fillStyle = '#10b981';
  ctx.fillText(`CH2 i(t): ${(Imax * expTerm * 1e3).toFixed(1)} mA`, oscX + 215, oscY + 30);
  ctx.fillStyle = '#f59e0b';
  ctx.fillText(`τ = ${(tau * 1e3).toFixed(2)} ms`, oscX + oscW - 140, oscY + 30);

  // Bottom Color Legend Strip
  const rcLegY = oscY + oscH - 30;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  ctx.fillRect(oscX + 10, rcLegY, oscW - 20, 24);
  ctx.strokeRect(oscX + 10, rcLegY, oscW - 20, 24);

  ctx.font = 'bold 10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#06b6d4';
  ctx.fillText('CH1 CYAN = Voltage V(t)', oscX + 20, rcLegY + 16);
  ctx.fillStyle = '#10b981';
  ctx.fillText('CH2 GREEN = Current i(t)', oscX + 200, rcLegY + 16);
  ctx.fillStyle = '#f59e0b';
  ctx.fillText('DASHED = Time Constant τ (63.2% rise)', oscX + 380, rcLegY + 16);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// 8. TRANSFORMER OPEN-CIRCUIT & SHORT-CIRCUIT TEST RENDERER
// ---------------------------------------------------------------------------
export interface TransformerTestParams {
  voc?: number;
  ioc?: number;
  poc?: number;
  vsc?: number;
  isc?: number;
  psc?: number;
  loadPowerFactor?: number;
  ratedKva?: number;
  vPrimary?: number;
  vSecondary?: number;
  pCoreOc?: number;
  iOcPercent?: number;
  pCopperSc?: number;
  vScPercent?: number;
  loadFraction?: number;
  powerFactor?: number;
}

export function renderTransformerTest(rc: RenderContext, p: TransformerTestParams) {
  const { ctx, w, h, t } = rc;
  const Voc = p.voc || p.vPrimary || 230;
  const Ioc = p.ioc || 1.2;
  const Poc = p.poc || p.pCoreOc || 85;
  const Vsc = p.vsc || 24;
  const Isc = p.isc || 10;
  const Psc = p.psc || p.pCopperSc || 140;
  const pf = p.loadPowerFactor !== undefined ? p.loadPowerFactor : (p.powerFactor !== undefined ? p.powerFactor : 0.85);
  const xLoad = p.loadFraction !== undefined ? p.loadFraction : 1.0;

  const S_rated = (p.ratedKva ? p.ratedKva * 1e3 : Voc * Isc);
  const V1 = Voc;
  const V2 = p.vSecondary || Math.round(Voc / 2);
  const I1_rated = Isc;
  const Req = Psc / Math.max(1e-3, Isc * Isc);
  const Zeq = Vsc / Math.max(1e-3, Isc);
  const Xeq = Math.sqrt(Math.max(0, Zeq * Zeq - Req * Req));

  const cosPhi0 = Math.min(1.0, Poc / Math.max(1, Voc * Ioc));
  const Ic = Ioc * cosPhi0;
  const Im = Ioc * Math.sqrt(Math.max(0, 1 - cosPhi0 * cosPhi0));
  const Rc_calc = Voc / Math.max(1e-3, Ic);
  const Xm_calc = Voc / Math.max(1e-3, Im);

  const sinPhi = Math.sqrt(Math.max(0, 1.0 - pf * pf));
  const Pout = xLoad * S_rated * pf;
  const Pcu = xLoad * xLoad * Psc;
  const eta = (Pout / Math.max(1, Pout + Poc + Pcu)) * 100.0;
  const vReg = ((xLoad * (I1_rated * Req * pf + I1_rated * Xeq * sinPhi)) / V1) * 100.0;

  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, w, h);

  const splitX = Math.floor(w * 0.48);

  // Left: Transformer Core & Winding Schematic
  ctx.save();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1;
  ctx.strokeRect(12, 12, splitX - 24, h - 24);

  ctx.font = 'bold 12px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#06b6d4';
  ctx.fillText('TRANSFORMER OC / SC EQUIVALENT CIRCUIT', 24, 34);
  ctx.font = '10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#64748b';
  ctx.fillText('IEEE C57.12 / IEC 60076 TESTING STANDARD', 24, 48);

  // Laminated Core
  const coreX = splitX * 0.5;
  const coreY = h * 0.50;
  const coreW = 140;
  const coreH = 150;
  const limbW = 28;

  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(coreX - coreW / 2, coreY - coreH / 2, coreW, coreH);
  ctx.fillRect(coreX - coreW / 2, coreY - coreH / 2, coreW, coreH);

  // Inner window
  ctx.fillStyle = '#090d16';
  ctx.fillRect(coreX - coreW / 2 + limbW, coreY - coreH / 2 + limbW, coreW - 2 * limbW, coreH - 2 * limbW);
  ctx.strokeRect(coreX - coreW / 2 + limbW, coreY - coreH / 2 + limbW, coreW - 2 * limbW, coreH - 2 * limbW);

  // Animated Magnetic Flux (Pulsing dashed loop inside core)
  const fluxAlpha = 0.4 + 0.4 * Math.sin(t * 5);
  ctx.strokeStyle = `rgba(6, 182, 212, ${fluxAlpha})`;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.lineDashOffset = -t * 20;
  const fX = coreX - coreW / 2 + limbW / 2;
  const fY = coreY - coreH / 2 + limbW / 2;
  const fW = coreW - limbW;
  const fH = coreH - limbW;
  ctx.strokeRect(fX, fY, fW, fH);
  ctx.setLineDash([]);

  // Primary Winding (Copper Coils on left limb)
  const pLimbX = coreX - coreW / 2;
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 4;
  for (let c = 0; c < 8; c++) {
    const yC = coreY - coreH / 2 + limbW + 8 + c * 11;
    ctx.beginPath();
    ctx.moveTo(pLimbX - 8, yC);
    ctx.lineTo(pLimbX + limbW + 8, yC);
    ctx.stroke();
  }
  ctx.font = 'bold 9px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#f59e0b';
  ctx.fillText(`Primary: ${V1}V`, pLimbX - 45, coreY - coreH / 2 - 8);

  // Secondary Winding (Cyan Coils on right limb)
  const sLimbX = coreX + coreW / 2 - limbW;
  ctx.strokeStyle = '#06b6d4';
  ctx.lineWidth = 5;
  for (let c = 0; c < 5; c++) {
    const yC = coreY - coreH / 2 + limbW + 15 + c * 16;
    ctx.beginPath();
    ctx.moveTo(sLimbX - 8, yC);
    ctx.lineTo(sLimbX + limbW + 8, yC);
    ctx.stroke();
  }
  ctx.fillStyle = '#06b6d4';
  ctx.fillText(`Secondary: ${V2}V`, sLimbX - 10, coreY - coreH / 2 - 8);

  // Voltmeter / Wattmeter Telemetry below
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(24, h - 68, splitX - 48, 44);
  ctx.strokeStyle = '#334155';
  ctx.strokeRect(24, h - 68, splitX - 48, 44);
  ctx.font = '9px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#f59e0b';
  ctx.fillText(`OC TEST: Poc = ${Poc} W (Core Loss) | I0 = ${Ioc.toFixed(2)} A (Rc = ${Rc_calc.toFixed(0)} Ω, Xm = ${Xm_calc.toFixed(0)} Ω)`, 34, h - 50);
  ctx.fillStyle = '#06b6d4';
  ctx.fillText(`SC TEST: Psc = ${Psc} W (Cu Loss) | Req = ${Req.toFixed(2)} Ω, Xeq = ${Xeq.toFixed(2)} Ω`, 34, h - 34);

  ctx.restore();

  // Right: Efficiency & Voltage Regulation Curves
  ctx.save();
  const rightX = splitX + 8;
  const rightW = w - splitX - 20;

  // Top Graph: Efficiency vs Load Factor x (0 to 1.3)
  const g1Y = 12;
  const g1H = Math.floor((h - 32) * 0.48);
  ctx.fillStyle = '#020617';
  ctx.fillRect(rightX, g1Y, rightW, g1H);
  ctx.strokeStyle = '#1e293b';
  ctx.strokeRect(rightX, g1Y, rightW, g1H);

  ctx.font = 'bold 10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#10b981';
  ctx.fillText('EFFICIENCY CURVE η vs LOAD FACTOR x', rightX + 12, g1Y + 20);

  const plot1Left = rightX + 45;
  const plot1Right = rightX + rightW - 20;
  const plot1Top = g1Y + 32;
  const plot1Bot = g1Y + g1H - 24;

  ctx.strokeStyle = 'rgba(71, 85, 105, 0.5)';
  ctx.beginPath();
  ctx.moveTo(plot1Left, plot1Top); ctx.lineTo(plot1Left, plot1Bot);
  ctx.lineTo(plot1Right, plot1Bot);
  ctx.stroke();

  // Efficiency curve plot
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const eSteps = 50;
  for (let i = 0; i <= eSteps; i++) {
    const xF = 0.05 + (i / eSteps) * 1.25;
    const pO = xF * S_rated * pf;
    const pC = xF * xF * Psc;
    const e = (pO / (pO + Poc + pC)) * 100.0;
    const sx = plot1Left + (xF / 1.3) * (plot1Right - plot1Left);
    const sy = plot1Bot - ((e - 85) / 15) * (plot1Bot - plot1Top);
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, Math.max(plot1Top, Math.min(plot1Bot, sy)));
  }
  ctx.stroke();

  // Operating Point Dot on Efficiency
  const curEtaX = plot1Left + (xLoad / 1.3) * (plot1Right - plot1Left);
  const curEtaY = plot1Bot - ((eta - 85) / 15) * (plot1Bot - plot1Top);
  ctx.fillStyle = '#f43f5e';
  ctx.beginPath();
  ctx.arc(curEtaX, Math.max(plot1Top, Math.min(plot1Bot, curEtaY)), 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '9px "IBM Plex Mono", monospace';
  ctx.fillText(`η=${eta.toFixed(1)}%`, curEtaX + 8, curEtaY - 4);

  // Bottom Graph: Voltage Regulation %VR vs Load Factor
  const g2Y = g1Y + g1H + 8;
  const g2H = h - 20 - g2Y;
  ctx.fillStyle = '#020617';
  ctx.fillRect(rightX, g2Y, rightW, g2H);
  ctx.strokeStyle = '#1e293b';
  ctx.strokeRect(rightX, g2Y, rightW, g2H);

  ctx.font = 'bold 10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('VOLTAGE REGULATION %VR (IEC / IEEE STANDARD)', rightX + 12, g2Y + 20);

  const plot2Left = rightX + 45;
  const plot2Right = rightX + rightW - 20;
  const plot2Top = g2Y + 32;
  const plot2Bot = g2Y + g2H - 24;

  ctx.strokeStyle = 'rgba(71, 85, 105, 0.5)';
  ctx.beginPath();
  ctx.moveTo(plot2Left, plot2Top); ctx.lineTo(plot2Left, plot2Bot);
  ctx.lineTo(plot2Right, plot2Bot);
  ctx.stroke();

  // %VR Line
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i <= eSteps; i++) {
    const xF = (i / eSteps) * 1.3;
    const vrVal = ((xF * (I1_rated * Req * pf + I1_rated * Xeq * sinPhi)) / V1) * 100.0;
    const sx = plot2Left + (xF / 1.3) * (plot2Right - plot2Left);
    const sy = plot2Bot - (vrVal / 8.0) * (plot2Bot - plot2Top);
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, Math.max(plot2Top, Math.min(plot2Bot, sy)));
  }
  ctx.stroke();

  // Current VR Dot
  const curVrX = plot2Left + (xLoad / 1.3) * (plot2Right - plot2Left);
  const curVrY = plot2Bot - (vReg / 8.0) * (plot2Bot - plot2Top);
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(curVrX, Math.max(plot2Top, Math.min(plot2Bot, curVrY)), 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '9px "IBM Plex Mono", monospace';
  ctx.fillText(`VR=${vReg.toFixed(2)}%`, curVrX + 8, curVrY - 4);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// 9. DC MOTOR SPEED CONTROL & FLUX WEAKENING RENDERER
// ---------------------------------------------------------------------------
export interface DcMotorParams {
  armatureVoltage?: number;
  fieldCurrentRel?: number;
  extArmatureR?: number;
  loadTorque?: number;
  vArmature?: number;
  iField?: number;
  rArmature?: number;
  fluxConstant?: number;
}

export function renderDcMotor(rc: RenderContext, p: DcMotorParams) {
  const { ctx, w, h, t } = rc;
  const Va = p.armatureVoltage || p.vArmature || 220;
  const phiRel = p.fieldCurrentRel !== undefined ? p.fieldCurrentRel : (p.iField !== undefined ? p.iField : 1.0);
  const TL = p.loadTorque !== undefined ? p.loadTorque : 25;
  const Rext = p.extArmatureR || 0;
  const Ra = (p.rArmature || 0.6) + Rext;
  const kPhi = p.fluxConstant || 1.05;

  const phi = kPhi * phiRel;
  const Kt = phi;
  const Ke = Kt;
  const Ia = TL / Math.max(0.01, Kt);
  const Eb = Math.max(0, Va - Ia * Ra);
  const omega = Math.max(0, Eb / Math.max(0.01, Ke));
  const rpm = (omega * 60.0) / (2.0 * Math.PI);
  const Pmech = TL * omega;

  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, w, h);

  const splitX = Math.floor(w * 0.46);

  // Left: DC Motor Rotor & Commutator Animation
  ctx.save();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1;
  ctx.strokeRect(12, 12, splitX - 24, h - 24);

  ctx.font = 'bold 12px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#06b6d4';
  ctx.fillText('DC SHUNT MOTOR ELECTRODYNAMICS', 24, 34);
  ctx.font = '10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#64748b';
  ctx.fillText('WARD-LEONARD & FIELD FLUX WEAKENING', 24, 48);

  const rotCenterX = splitX * 0.5;
  const rotCenterY = h * 0.48;
  const rotorRadius = 65;

  // Stator Field Poles (North on Left, South on Right)
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  // N Pole
  ctx.beginPath();
  ctx.arc(rotCenterX - 95, rotCenterY, 35, -Math.PI * 0.4, Math.PI * 0.4);
  ctx.lineTo(rotCenterX - 110, rotCenterY);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.font = 'bold 14px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#ef4444';
  ctx.fillText('N', rotCenterX - 85, rotCenterY + 5);

  // S Pole
  ctx.beginPath();
  ctx.arc(rotCenterX + 95, rotCenterY, 35, Math.PI * 0.6, Math.PI * 1.4);
  ctx.lineTo(rotCenterX + 110, rotCenterY);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('S', rotCenterX + 75, rotCenterY + 5);

  // Rotating Armature Core
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(rotCenterX, rotCenterY, rotorRadius, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Rotating Armature Slots & Conductors
  const rotAngle = t * (rpm / 60) * 2 * Math.PI * 0.15;
  const slots = 12;
  for (let s = 0; s < slots; s++) {
    const a = rotAngle + (s / slots) * 2 * Math.PI;
    const condX = rotCenterX + Math.cos(a) * (rotorRadius - 10);
    const condY = rotCenterY + Math.sin(a) * (rotorRadius - 10);
    ctx.fillStyle = s < 6 ? '#f59e0b' : '#06b6d4';
    ctx.beginPath();
    ctx.arc(condX, condY, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Commutator Segments & Carbon Brushes
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(rotCenterX, rotCenterY, 18, 0, Math.PI * 2);
  ctx.fill();
  // Brushes (Top and Bottom)
  ctx.fillStyle = '#64748b';
  ctx.fillRect(rotCenterX - 6, rotCenterY - 26, 12, 8);
  ctx.fillRect(rotCenterX - 6, rotCenterY + 18, 12, 8);

  // Telemetry HUD below
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(20, h - 56, splitX - 40, 36);
  ctx.strokeStyle = '#334155';
  ctx.strokeRect(20, h - 56, splitX - 40, 36);
  ctx.font = 'bold 10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#10b981';
  ctx.fillText(`SPEED: ${rpm.toFixed(0)} RPM`, 30, h - 34);
  ctx.fillStyle = '#f59e0b';
  ctx.fillText(`Ia: ${Ia.toFixed(1)} A`, 160, h - 34);
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(`Eb: ${Eb.toFixed(1)} V`, 250, h - 34);

  ctx.restore();

  // Right: Torque-Speed Curve (T vs N)
  ctx.save();
  const rightX = splitX + 8;
  const rightW = w - splitX - 20;
  const plotY = 12;
  const plotH = h - 24;

  ctx.fillStyle = '#020617';
  ctx.fillRect(rightX, plotY, rightW, plotH);
  ctx.strokeStyle = '#1e293b';
  ctx.strokeRect(rightX, plotY, rightW, plotH);

  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#06b6d4';
  ctx.fillText('TORQUE-SPEED CHARACTERISTIC CURVE (N vs T)', rightX + 16, plotY + 24);

  const pLeft = rightX + 50;
  const pRight = rightX + rightW - 25;
  const pTop = plotY + 45;
  const pBot = plotY + plotH - 35;

  ctx.strokeStyle = 'rgba(71, 85, 105, 0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pLeft, pTop); ctx.lineTo(pLeft, pBot);
  ctx.lineTo(pRight, pBot);
  ctx.stroke();

  ctx.font = '9px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('TORQUE T (Nm) →', pRight - 80, pBot + 20);
  ctx.fillText('SPEED N (RPM)', pLeft - 10, pTop - 12);

  const noLoadN = (Va / Math.max(0.01, Ke)) * (60.0 / (2.0 * Math.PI));
  const stallT = Kt * (Va / Ra);

  // Speed-Torque Linear drooping curve
  ctx.strokeStyle = '#06b6d4';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const maxPlotT = Math.max(100, TL * 2.2);
  for (let s = 0; s <= 40; s++) {
    const tVal = (s / 40) * maxPlotT;
    const nVal = Math.max(0, noLoadN * (1.0 - (tVal / stallT)));
    const sx = pLeft + (tVal / maxPlotT) * (pRight - pLeft);
    const sy = pBot - (nVal / (noLoadN * 1.15)) * (pBot - pTop);
    if (s === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, Math.max(pTop, Math.min(pBot, sy)));
  }
  ctx.stroke();

  // Operating Point Dot
  const opX = pLeft + (TL / maxPlotT) * (pRight - pLeft);
  const opY = pBot - (rpm / (noLoadN * 1.15)) * (pBot - pTop);
  ctx.fillStyle = '#f43f5e';
  ctx.beginPath();
  ctx.arc(opX, Math.max(pTop, Math.min(pBot, opY)), 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 9px "IBM Plex Mono", monospace';
  ctx.fillText(`OPERATING POINT (${TL}Nm, ${rpm.toFixed(0)}RPM)`, opX - 50, opY - 12);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// 10. 3-PHASE INDUCTION MOTOR TORQUE-SLIP RENDERER
// ---------------------------------------------------------------------------
export interface InductionMotorParams {
  appliedVoltage: number;
  poles: number;
  rStator: number;
  xStator: number;
  rRotor: number;
  xRotor: number;
  slip: number;
}

export function renderInductionMotor(rc: RenderContext, p: InductionMotorParams) {
  const { ctx, w, h } = rc;
  const VL = p.appliedVoltage || 400;
  const P = Math.round(p.poles || 4);
  const R1 = p.rStator || 0.4;
  const X1 = p.xStator || 0.8;
  const R2 = p.rRotor || 0.35;
  const X2 = p.xRotor || 0.75;
  const s = p.slip !== undefined ? p.slip : 0.04;

  const f = 50.0;
  const Ns = (120.0 * f) / P;
  const ws = (4.0 * Math.PI * f) / P;
  const V1ph = VL / Math.sqrt(3.0);
  const Xeq = X1 + X2;
  const sMax = R2 / Math.sqrt(R1 * R1 + Xeq * Xeq);
  const Tmax = (3.0 * V1ph * V1ph) / (2.0 * ws * (R1 + Math.sqrt(R1 * R1 + Xeq * Xeq)));

  const calcT = (slipVal: number) => {
    const r2Eff = R2 / Math.max(1e-4, slipVal);
    const i2 = V1ph / Math.sqrt(Math.pow(R1 + r2Eff, 2) + Xeq * Xeq);
    return (3.0 * i2 * i2 * r2Eff) / ws;
  };

  const Top = calcT(s);
  const Tstart = calcT(1.0);
  const Nr = Ns * (1.0 - s);

  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, w, h);

  const plotLeft = 60;
  const plotRight = w - 40;
  const plotTop = 45;
  const plotBottom = h - 55;
  const plotW = plotRight - plotLeft;
  const plotH = plotBottom - plotTop;

  // Grid & Axes
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(plotLeft, plotTop, plotW, plotH);

  // Torque-Slip Curve
  ctx.strokeStyle = '#06b6d4';
  ctx.lineWidth = 3;
  ctx.beginPath();
  const steps = 100;
  const maxPlotT = Tmax * 1.25;

  for (let i = 0; i <= steps; i++) {
    const slipStep = (i / steps); // 0 to 1
    const tVal = calcT(slipStep);
    const sx = plotLeft + slipStep * plotW;
    const sy = plotBottom - (tVal / maxPlotT) * plotH;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();

  // Peak Breakdown Torque Marker
  const tmaxSx = plotLeft + sMax * plotW;
  const tmaxSy = plotBottom - (Tmax / maxPlotT) * plotH;
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(tmaxSx, tmaxSy, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 9px "IBM Plex Mono", monospace';
  ctx.fillText(`BREAKDOWN Tmax = ${Tmax.toFixed(0)}Nm (s = ${(sMax * 100).toFixed(0)}%)`, tmaxSx - 40, tmaxSy - 10);

  // Starting Torque Marker (s = 1.0)
  const tstartSx = plotRight;
  const tstartSy = plotBottom - (Tstart / maxPlotT) * plotH;
  ctx.fillStyle = '#ec4899';
  ctx.beginPath();
  ctx.arc(tstartSx, tstartSy, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillText(`Tstart = ${Tstart.toFixed(0)}Nm`, tstartSx - 85, tstartSy + 16);

  // Active Operating Point
  const curSx = plotLeft + s * plotW;
  const curSy = plotBottom - (Top / maxPlotT) * plotH;
  ctx.fillStyle = '#f43f5e';
  ctx.beginPath();
  ctx.arc(curSx, curSy, 6, 0, Math.PI * 2);
  ctx.fill();

  // Telemetry HUD Bar at top
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(plotLeft, 10, plotW, 30);
  ctx.strokeStyle = '#334155';
  ctx.strokeRect(plotLeft, 10, plotW, 30);

  ctx.font = 'bold 10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#06b6d4';
  ctx.fillText(`ROTOR SPEED Nr = ${Nr.toFixed(0)} RPM (Ns = ${Ns.toFixed(0)})`, plotLeft + 15, 28);
  ctx.fillStyle = '#f59e0b';
  ctx.fillText(`TORQUE = ${Top.toFixed(1)} Nm`, plotLeft + 300, 28);
  ctx.fillStyle = '#10b981';
  ctx.fillText(`SLIP s = ${(s * 100).toFixed(1)}%`, plotLeft + plotW - 140, 28);
}

// ---------------------------------------------------------------------------
// 11. SOLAR PV I-V & MAXIMUM POWER POINT TRACKER (MPPT) RENDERER
// ---------------------------------------------------------------------------
export interface SolarPvSweepPoint {
  voltageV: number;
  currentA: number;
  powerW: number;
}

export interface SolarPvParams {
  irradiance: number;
  cellTemp: number;
  seriesCells: number;
  rSeries: number;
  rShunt: number;
  ivSweep?: SolarPvSweepPoint[];
  workerVoc?: number;
  workerIph?: number;
  workerPmax?: number;
  workerVmpp?: number;
  workerImpp?: number;
}

export function renderSolarPv(rc: RenderContext, p: SolarPvParams) {
  const { ctx, w, h } = rc;
  const G = p.irradiance || 1000;
  const Tc = p.cellTemp !== undefined ? p.cellTemp : 25;
  const Ns = Math.round(p.seriesCells || 60);
  const Rs = Math.max(1e-4, p.rSeries !== undefined ? p.rSeries : 0.25);
  const Rsh = Math.max(1.0, p.rShunt !== undefined ? p.rShunt : 350);

  let Voc = p.workerVoc ?? 0;
  let Iph = p.workerIph ?? 0;
  let Pmax = p.workerPmax ?? 0;
  let Vmpp = p.workerVmpp ?? 0;
  let Impp = p.workerImpp ?? 0;
  let sweep: SolarPvSweepPoint[] = [];

  if (p.ivSweep && p.ivSweep.length >= 2 && Voc > 0 && Iph > 0) {
    // Authoritative worker sweep (matches CSV export & metrics 1:1)
    sweep = p.ivSweep;
    if (Pmax <= 0) {
      for (const pt of sweep) {
        if (pt.powerW > Pmax) {
          Pmax = pt.powerW;
          Vmpp = pt.voltageV;
          Impp = pt.currentA;
        }
      }
    }
  } else {
    // Identical 60-step fallback sampling when worker state is not yet populated
    const Tk = Tc + 273.15;
    const q = 1.602176634e-19;
    const kB = 1.380649e-23;
    const A = 1.25;
    const Vt = (kB * Tk) / q;
    const nNsVt = Ns * A * Vt;
    Iph = (9.2 + 0.0005 * (Tk - 298.15)) * (G / 1000.0);
    const I0 = 2.78e-8 * Math.pow(Tk / 298.15, 3) * Math.exp((q * 1.12 / (A * kB)) * (1.0 / 298.15 - 1.0 / Tk));

    const calcI = (v: number) => {
      const rhsAtZero = Iph - I0 * (Math.exp(Math.min(50, v / nNsVt)) - 1.0) - v / Rsh;
      if (rhsAtZero <= 0) return 0;
      let lo = 0;
      let hi = Iph;
      for (let iter = 0; iter < 40; iter++) {
        const mid = 0.5 * (lo + hi);
        const vPlusIRs = v + mid * Rs;
        const rhs = Iph - I0 * (Math.exp(Math.min(50, vPlusIRs / nNsVt)) - 1.0) - vPlusIRs / Rsh;
        if (mid - rhs < 0) lo = mid;
        else hi = mid;
      }
      return 0.5 * (lo + hi);
    };

    let vLo = 0;
    let vHi = Math.max(10, Ns * 0.9);
    for (let iter = 0; iter < 40; iter++) {
      const vMid = 0.5 * (vLo + vHi);
      const iZero = Iph - I0 * (Math.exp(Math.min(50, vMid / nNsVt)) - 1.0) - vMid / Rsh;
      if (iZero > 0) vLo = vMid;
      else vHi = vMid;
    }
    Voc = 0.5 * (vLo + vHi);

    const steps = 60;
    for (let s = 0; s <= steps; s++) {
      const v = (s / steps) * Voc;
      const i = calcI(v);
      const pow = v * i;
      sweep.push({ voltageV: v, currentA: i, powerW: pow });
      if (pow > Pmax) {
        Pmax = pow;
        Vmpp = v;
        Impp = i;
      }
    }
  }

  const sampleAtFrac = (frac: number) => {
    const idx = Math.min(sweep.length - 1, Math.max(0, Math.round(frac * (sweep.length - 1))));
    return sweep[idx];
  };

  // Deep tech background
  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, w, h);

  // Responsive plotting frame
  const isCompact = w < 650;
  const plotLeft = isCompact ? 60 : 75;
  const plotRight = isCompact ? w - 60 : w - 80;
  const plotTop = 75;
  // Leave room for the bottom legend card
  const legendH = isCompact ? 80 : 65;
  const plotBottom = h - legendH - 45;
  const plotW = Math.max(100, plotRight - plotLeft);
  const plotH = Math.max(100, plotBottom - plotTop);

  // 1. Grid Background & Axes
  ctx.fillStyle = '#0a101d';
  ctx.fillRect(plotLeft, plotTop, plotW, plotH);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(plotLeft, plotTop, plotW, plotH);

  // Sub-grid divisions (5 vertical, 4 horizontal)
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.4)';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);

  // Horizontal ticks & values (Current on left, Power on right)
  const maxI = Iph * 1.15;
  const maxP = Pmax * 1.25;

  for (let g = 0; g <= 4; g++) {
    const gy = plotBottom - (g / 4) * plotH;
    ctx.beginPath();
    ctx.moveTo(plotLeft, gy);
    ctx.lineTo(plotRight, gy);
    ctx.stroke();

    // Left Y-Axis Ticks: Current (Cyan)
    const iVal = (g / 4) * maxI;
    ctx.font = 'bold 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.textAlign = 'right';
    ctx.fillText(`${iVal.toFixed(1)} A`, plotLeft - 8, gy + 4);

    // Right Y-Axis Ticks: Power (Amber)
    const pVal = (g / 4) * maxP;
    ctx.fillStyle = '#fbbf24';
    ctx.textAlign = 'left';
    ctx.fillText(`${pVal.toFixed(0)} W`, plotRight + 8, gy + 4);
  }

  // Vertical ticks & values (Voltage along bottom)
  for (let vStep = 0; vStep <= 5; vStep++) {
    const vx = plotLeft + (vStep / 5) * plotW;
    ctx.beginPath();
    ctx.moveTo(vx, plotTop);
    ctx.lineTo(vx, plotBottom);
    ctx.stroke();

    const vVal = (vStep / 5) * Voc;
    ctx.font = 'bold 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    ctx.fillText(`${vVal.toFixed(0)} V`, vx, plotBottom + 18);
  }
  ctx.setLineDash([]);

  // 2. Bold Axis Labels with Explicit Color References
  // Left Axis Title: Current
  ctx.save();
  ctx.translate(plotLeft - 48, plotTop + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.font = 'bold 12px "Inter", "IBM Plex Mono", sans-serif';
  ctx.fillStyle = '#06b6d4';
  ctx.textAlign = 'center';
  ctx.fillText('◄ CURRENT I (Amperes) [BLUE LINE]', 0, 0);
  ctx.restore();

  // Right Axis Title: Power
  ctx.save();
  ctx.translate(plotRight + 52, plotTop + plotH / 2);
  ctx.rotate(Math.PI / 2);
  ctx.font = 'bold 12px "Inter", "IBM Plex Mono", sans-serif';
  ctx.fillStyle = '#f59e0b';
  ctx.textAlign = 'center';
  ctx.fillText('POWER P (Watts) [YELLOW LINE] ►', 0, 0);
  ctx.restore();

  // Bottom Axis Title: Voltage
  ctx.font = 'bold 12px "Inter", "IBM Plex Mono", sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.textAlign = 'center';
  ctx.fillText('OUTPUT TERMINAL VOLTAGE V (Volts) ►', plotLeft + plotW / 2, plotBottom + 35);

  // 3. CURVE 1: Blue/Cyan Line (I-V Current vs Voltage)
  ctx.strokeStyle = '#06b6d4';
  ctx.lineWidth = 3.5;
  ctx.shadowColor = '#06b6d4';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  for (let s = 0; s < sweep.length; s++) {
    const pt = sweep[s];
    const sx = plotLeft + (pt.voltageV / Voc) * plotW;
    const sy = plotBottom - (pt.currentA / maxI) * plotH;
    if (s === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Direct Inline Callout on Blue Curve
  const ivLabelX = plotLeft + plotW * 0.22;
  const ivLabelY = plotBottom - (sampleAtFrac(0.22).currentA / maxI) * plotH - 14;
  ctx.fillStyle = 'rgba(6, 182, 212, 0.2)';
  ctx.strokeStyle = '#06b6d4';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(ivLabelX - 6, ivLabelY - 14, 155, 20, 4);
  ctx.fill();
  ctx.stroke();
  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#38bdf8';
  ctx.textAlign = 'left';
  ctx.fillText('● BLUE: I-V Current Curve', ivLabelX, ivLabelY);

  // 4. CURVE 2: Yellow/Amber Line (P-V Power vs Voltage)
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3.5;
  ctx.shadowColor = '#f59e0b';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  for (let s = 0; s < sweep.length; s++) {
    const pt = sweep[s];
    const sx = plotLeft + (pt.voltageV / Voc) * plotW;
    const sy = plotBottom - (pt.powerW / maxP) * plotH;
    if (s === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Direct Inline Callout on Yellow Curve
  const pvLabelX = plotLeft + plotW * 0.42;
  const pvLabelY = plotBottom - (sampleAtFrac(0.42).powerW / maxP) * plotH - 16;
  ctx.fillStyle = 'rgba(245, 158, 11, 0.2)';
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(pvLabelX - 6, pvLabelY - 14, 160, 20, 4);
  ctx.fill();
  ctx.stroke();
  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#fbbf24';
  ctx.textAlign = 'left';
  ctx.fillText('● YELLOW: P-V Power Curve', pvLabelX, pvLabelY);

  // 5. MAXIMUM POWER POINT (MPP) HIGHLIGHT
  const mppSx = plotLeft + (Vmpp / Voc) * plotW;
  const mppSy = plotBottom - (Pmax / maxP) * plotH;

  // Vertical guideline from MPP to X-axis
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(mppSx, mppSy);
  ctx.lineTo(mppSx, plotBottom);
  ctx.stroke();
  ctx.setLineDash([]);

  // Pulsing Outer Reticle Ring
  ctx.strokeStyle = '#f43f5e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(mppSx, mppSy, 10, 0, Math.PI * 2);
  ctx.stroke();

  // Solid Center Dot
  ctx.fillStyle = '#f43f5e';
  ctx.beginPath();
  ctx.arc(mppSx, mppSy, 5, 0, Math.PI * 2);
  ctx.fill();

  // MPP Callout Badge Box
  const badgeW = 210;
  const badgeH = 46;
  const badgeX = Math.min(plotRight - badgeW, Math.max(plotLeft + 10, mppSx - badgeW / 2));
  const badgeY = Math.max(plotTop + 10, mppSy - 58);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
  ctx.strokeStyle = '#f43f5e';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 6);
  ctx.fill();
  ctx.stroke();

  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#f43f5e';
  ctx.textAlign = 'left';
  ctx.fillText('MAXIMUM POWER POINT (MPP)', badgeX + 10, badgeY + 18);

  ctx.font = 'bold 12px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`P_max: ${Pmax.toFixed(1)}W`, badgeX + 10, badgeY + 36);
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(`@ ${Vmpp.toFixed(1)}V, ${Impp.toFixed(2)}A`, badgeX + 115, badgeY + 36);

  // 6. TOP TELEMETRY RIBBON
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(plotLeft, 14, plotW, 46);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  ctx.strokeRect(plotLeft, 14, plotW, 46);

  const colW = plotW / 4;
  // Box 1: Solar Irradiance
  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#f59e0b';
  ctx.textAlign = 'left';
  ctx.fillText('IRRADIANCE G', plotLeft + 12, 34);
  ctx.font = 'bold 13px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${G.toFixed(0)} W/m²`, plotLeft + 12, 52);

  // Box 2: Temperature
  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('CELL TEMP Tc', plotLeft + colW + 12, 34);
  ctx.font = 'bold 13px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${Tc.toFixed(0)} °C`, plotLeft + colW + 12, 52);

  // Box 3: Limits (Voc, Isc)
  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#06b6d4';
  ctx.fillText('LIMITS (Voc / Isc)', plotLeft + colW * 2 + 12, 34);
  ctx.font = 'bold 13px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${Voc.toFixed(1)}V | ${Iph.toFixed(2)}A`, plotLeft + colW * 2 + 12, 52);

  // Box 4: Peak Wattage
  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#10b981';
  ctx.fillText('PEAK HARVEST (P_MPP)', plotLeft + colW * 3 + 12, 34);
  ctx.font = 'bold 14px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#34d399';
  ctx.fillText(`${Pmax.toFixed(1)} Watts`, plotLeft + colW * 3 + 12, 52);

  // 7. COMPREHENSIVE ON-CANVAS DIAGRAM GUIDE & COLOR LEGEND
  const legY = h - legendH - 10;
  ctx.fillStyle = 'rgba(8, 14, 27, 0.95)';
  ctx.fillRect(plotLeft, legY, plotW, legendH);
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(plotLeft, legY, plotW, legendH);

  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#38bdf8';
  ctx.textAlign = 'left';
  ctx.fillText('DIAGRAM GUIDE & CURVE IDENTIFIER:', plotLeft + 12, legY + 18);

  ctx.font = '11px "Inter", "IBM Plex Mono", sans-serif';

  // Item 1: Blue Line
  ctx.fillStyle = '#06b6d4';
  ctx.fillText('CH1 CYAN = I-V Curve (Current vs Voltage)', plotLeft + 12, legY + 36);
  ctx.font = '11px "Inter", "IBM Plex Mono", sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(': Generated DC Current (Amperes). Flat until the knee voltage, then drops to 0 at Voc.', plotLeft + 320, legY + 36);

  // Item 2: Yellow Line
  ctx.font = '11px "Inter", "IBM Plex Mono", sans-serif';
  ctx.fillStyle = '#f59e0b';
  ctx.fillText('CH2 AMBER = P-V Curve (Power vs Voltage)', plotLeft + 12, legY + 54);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(': Usable Electrical Power (Watts = Volts × Amps). Peaks at the Maximum Power Point (MPP).', plotLeft + 320, legY + 54);
}

// ---------------------------------------------------------------------------
// 12. 3-PHASE POWER FACTOR CORRECTION & CAPACITOR BANK RENDERER
// ---------------------------------------------------------------------------
export interface PowerFactorParams {
  activePowerKw: number;
  initialPf: number;
  targetPf: number;
  lineVoltage: number;
  frequency: number;
}

export function renderPowerFactor(rc: RenderContext, p: PowerFactorParams) {
  const { ctx, w, h, t } = rc;
  const P = p.activePowerKw;
  const pf1 = Math.min(0.999, Math.max(0.3, p.initialPf));
  const pf2 = Math.min(1.0, Math.max(pf1, p.targetPf));
  const VL = p.lineVoltage;
  const f = p.frequency;

  const theta1 = Math.acos(pf1);
  const theta2 = Math.acos(pf2);
  const Q1 = P * Math.tan(theta1);
  const Q2 = P * Math.tan(theta2);
  const Qc = Math.max(0, Q1 - Q2);
  const S1 = P / pf1;
  const S2 = P / pf2;
  const I1 = (S1 * 1000) / (Math.sqrt(3) * VL);
  const I2 = (S2 * 1000) / (Math.sqrt(3) * VL);
  const iSavePct = I1 > 0 ? ((I1 - I2) / I1) * 100 : 0;
  const cDeltaUf = ((Qc * 1000) / (3 * 2 * Math.PI * f * VL * VL)) * 1e6;

  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, w, h);

  ctx.font = 'bold 12px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('IEEE Std 18 / IEEE 519 • 3-PHASE POWER FACTOR CORRECTION & PHASOR TRIANGLE', 20, 24);

  const hasSplit = w >= 620;
  const leftW = hasSplit ? Math.round(w * 0.52) : w - 40;

  // --- LEFT PANEL: PHASOR POWER TRIANGLE (P, Q1, Q2, Qc, S1, S2) ---
  const triX = 20;
  const triY = 42;
  const triH = h - 94;
  ctx.fillStyle = 'rgba(11, 18, 32, 0.9)';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(triX, triY, leftW, triH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('PHASOR POWER TRIANGLE (kW / kVAR / kVA)', triX + 14, triY + 20);

  const originX = triX + 44;
  const originY = triY + triH - 38;
  const maxSpanX = leftW - 96;
  const maxSpanY = triH - 86;
  const scale = Math.min(maxSpanX / Math.max(1, P), maxSpanY / Math.max(1, Q1, P * 0.6));

  const pEndX = originX + P * scale;
  const q1TopY = originY - Q1 * scale;
  const q2TopY = originY - Q2 * scale;

  // Active Power P vector (Emerald)
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(originX, originY);
  ctx.lineTo(pEndX, originY);
  ctx.stroke();

  // Uncorrected S1 vector (Amber dashed)
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.7)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(originX, originY);
  ctx.lineTo(pEndX, q1TopY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Initial Reactive Q1 vertical (Amber)
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(pEndX, originY);
  ctx.lineTo(pEndX, q1TopY);
  ctx.stroke();

  // Capacitor Compensation Qc downward arrow (Cyan)
  if (Qc > 0.5) {
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pEndX + 10, q1TopY);
    ctx.lineTo(pEndX + 10, q2TopY);
    ctx.stroke();
    ctx.font = 'bold 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#22d3ee';
    ctx.fillText(`-Qc=${Qc.toFixed(0)}`, pEndX + 14, (q1TopY + q2TopY) / 2 + 4);
  }

  // Compensated Apparent S2 vector (Cyan solid)
  ctx.strokeStyle = '#06b6d4';
  ctx.lineWidth = 3.5;
  ctx.shadowColor = '#06b6d4';
  ctx.shadowBlur = 6;
  ctx.beginPath();
  ctx.moveTo(originX, originY);
  ctx.lineTo(pEndX, q2TopY);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Labels on Triangle
  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#10b981';
  ctx.fillText(`P = ${P.toFixed(0)} kW`, originX + (pEndX - originX) * 0.35, originY + 18);
  ctx.fillStyle = '#f59e0b';
  ctx.fillText(`S₁ = ${S1.toFixed(0)} kVA (${pf1.toFixed(2)})`, originX + 12, q1TopY + 14);
  ctx.fillStyle = '#22d3ee';
  ctx.fillText(`S₂ = ${S2.toFixed(0)} kVA (${pf2.toFixed(2)})`, originX + 12, Math.max(triY + 42, q2TopY - 8));

  // --- RIGHT PANEL: V vs I PHASE SHIFT SCOPE ---
  if (hasSplit) {
    const scX = triX + leftW + 14;
    const scY = triY;
    const scW = w - scX - 20;
    const scH = triH;

    ctx.fillStyle = 'rgba(11, 18, 32, 0.9)';
    ctx.strokeStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(scX, scY, scW, scH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`LINE CURRENT PHASE & REDUCTION (-${iSavePct.toFixed(1)}%)`, scX + 14, scY + 20);

    const midY = scY + scH * 0.52;
    const waveLeft = scX + 16;
    const waveW = scW - 32;
    const ampV = scH * 0.28;
    const ampI1 = ampV * 0.9;
    const ampI2 = ampI1 * (I2 / Math.max(0.1, I1));

    // Zero line
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(waveLeft, midY);
    ctx.lineTo(waveLeft + waveW, midY);
    ctx.stroke();
    ctx.setLineDash([]);

    const omegaAnim = (f / 50) * 4.5;
    // Voltage Wave (Slate/White)
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let px = 0; px <= waveW; px++) {
      const ang = (px / waveW) * 4 * Math.PI - t * omegaAnim;
      const y = midY - Math.sin(ang) * ampV;
      if (px === 0) ctx.moveTo(waveLeft + px, y);
      else ctx.lineTo(waveLeft + px, y);
    }
    ctx.stroke();

    // Uncorrected Current I1 (Amber lagging by theta1)
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    for (let px = 0; px <= waveW; px++) {
      const ang = (px / waveW) * 4 * Math.PI - t * omegaAnim - theta1;
      const y = midY - Math.sin(ang) * ampI1;
      if (px === 0) ctx.moveTo(waveLeft + px, y);
      else ctx.lineTo(waveLeft + px, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Compensated Current I2 (Cyan lagging by theta2)
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let px = 0; px <= waveW; px++) {
      const ang = (px / waveW) * 4 * Math.PI - t * omegaAnim - theta2;
      const y = midY - Math.sin(ang) * ampI2;
      if (px === 0) ctx.moveTo(waveLeft + px, y);
      else ctx.lineTo(waveLeft + px, y);
    }
    ctx.stroke();

    ctx.font = 'bold 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('V_bus (Ref 0°)', scX + 14, scY + 42);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`I₁=${I1.toFixed(0)}A (-${(theta1 * 180 / Math.PI).toFixed(1)}°)`, scX + 118, scY + 42);
    ctx.fillStyle = '#22d3ee';
    ctx.fillText(`I₂=${I2.toFixed(0)}A (-${(theta2 * 180 / Math.PI).toFixed(1)}°)`, scX + 14, scY + scH - 14);
  }

  // Bottom Summary Bar
  const legY = h - 42;
  ctx.fillStyle = 'rgba(8, 14, 27, 0.95)';
  ctx.fillRect(20, legY, w - 40, 34);
  ctx.strokeStyle = 'rgba(6, 182, 212, 0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(20, legY, w - 40, 34);
  ctx.font = 'bold 10.5px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#22d3ee';
  ctx.fillText(
    `CAP BANK: Q_C = ${Qc.toFixed(1)} kVAR | C_Δ = ${cDeltaUf.toFixed(1)} µF/ph @ ${VL}V ${f}Hz | S: ${S1.toFixed(0)} -> ${S2.toFixed(0)} kVA`,
    30,
    legY + 21
  );
}

// ---------------------------------------------------------------------------
// 13. PROTECTION RELAY COORDINATION (IEC 60255 IDMT TCC) RENDERER
// ---------------------------------------------------------------------------
export interface RelayTccParams {
  faultCurrentA: number;
  pickupDownA: number;
  tmsDown: number;
  pickupUpA: number;
  tmsUp: number;
}

export function renderRelayTcc(rc: RenderContext, p: RelayTccParams) {
  const { ctx, w, h } = rc;
  const { faultCurrentA: If, pickupDownA: Ip1, tmsDown: tms1, pickupUpA: Ip2, tmsUp: tms2 } = p;

  const tripTime = (I: number, Ip: number, tms: number) => {
    if (I <= Ip * 1.03) return 999.0;
    return tms * (0.14 / (Math.pow(I / Ip, 0.02) - 1));
  };
  const t1 = tripTime(If, Ip1, tms1);
  const t2 = tripTime(If, Ip2, tms2);
  const margin = t2 - t1;
  const isCoordinated = t1 < 500 && margin >= 0.30;

  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, w, h);

  ctx.font = 'bold 12px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('IEC 60255-151 • IDMT TIME-CURRENT CHARACTERISTIC (TCC) COORDINATION', 20, 24);

  const gLeft = 64;
  const gRight = w - 26;
  const gTop = 44;
  const gBot = h - 56;
  const gW = Math.max(120, gRight - gLeft);
  const gH = Math.max(100, gBot - gTop);

  ctx.fillStyle = 'rgba(11, 18, 32, 0.9)';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.2;
  ctx.fillRect(gLeft, gTop, gW, gH);
  ctx.strokeRect(gLeft, gTop, gW, gH);

  const logIMin = 2.0; // 100 A
  const logIMax = 4.0; // 10000 A
  const logTMin = Math.log10(0.05);
  const logTMax = Math.log10(20);
  const mapX = (I: number) => gLeft + ((Math.log10(Math.max(100, Math.min(10000, I))) - logIMin) / (logIMax - logIMin)) * gW;
  const mapY = (tVal: number) => gBot - ((Math.log10(Math.max(0.05, Math.min(20, tVal))) - logTMin) / (logTMax - logTMin)) * gH;

  // Log-Log Grid
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.45)';
  ctx.lineWidth = 1;
  [100, 200, 500, 1000, 2000, 5000, 10000].forEach((I) => {
    const gx = mapX(I);
    ctx.beginPath(); ctx.moveTo(gx, gTop); ctx.lineTo(gx, gBot); ctx.stroke();
    ctx.font = '9px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#64748b';
    ctx.fillText(I >= 1000 ? `${I / 1000}kA` : `${I}A`, gx - 12, gBot + 13);
  });
  [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20].forEach((tv) => {
    const gy = mapY(tv);
    ctx.beginPath(); ctx.moveTo(gLeft, gy); ctx.lineTo(gRight, gy); ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.fillText(`${tv}s`, 20, gy + 3);
  });

  const drawCurve = (Ip: number, tms: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= 140; i++) {
      const I = Math.pow(10, logIMin + (i / 140) * (logIMax - logIMin));
      const tv = tripTime(I, Ip, tms);
      if (tv > 20) continue;
      const px = mapX(I);
      const py = mapY(tv);
      if (!started) { ctx.moveTo(px, py); started = true; }
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  };

  drawCurve(Ip1, tms1, '#06b6d4');
  drawCurve(Ip2, tms2, '#f59e0b');

  // Fault Current Vertical Cursor
  const fx = mapX(If);
  ctx.strokeStyle = '#f43f5e';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.moveTo(fx, gTop); ctx.lineTo(fx, gBot); ctx.stroke();
  ctx.setLineDash([]);

  // Trip Point Dots
  if (t1 <= 20) {
    const y1 = mapY(t1);
    drawFaultPulseRing(ctx, fx, y1, 18, rc.t, isCoordinated ? '#06b6d4' : '#f43f5e');
    ctx.fillStyle = '#06b6d4';
    ctx.beginPath(); ctx.arc(fx, y1, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.font = 'bold 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#22d3ee';
    ctx.fillText(`R1: ${t1.toFixed(3)}s`, Math.min(gRight - 80, fx + 10), y1 + 4);
  }
  if (t2 <= 20) {
    const y2 = mapY(t2);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.arc(fx, y2, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.font = 'bold 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`R2: ${t2.toFixed(3)}s`, Math.min(gRight - 80, fx + 10), y2 - 6);
  }

  // Bottom Status Bar
  const legY = h - 38;
  ctx.fillStyle = 'rgba(8, 14, 27, 0.95)';
  ctx.fillRect(20, legY, w - 40, 30);
  ctx.strokeStyle = isCoordinated ? '#10b981' : '#f43f5e';
  ctx.lineWidth = 1;
  ctx.strokeRect(20, legY, w - 40, 30);
  ctx.font = 'bold 10.5px "IBM Plex Mono", monospace';
  ctx.fillStyle = isCoordinated ? '#10b981' : '#f43f5e';
  const msg = isCoordinated
    ? `SELECTIVE COORDINATION PASS: Δt = ${margin.toFixed(3)}s ≥ 0.30s @ I_f = ${If}A`
    : `MISCOORDINATION ALERT: Δt = ${margin.toFixed(3)}s (< 0.30s) @ I_f = ${If}A`;
  ctx.fillText(msg, 30, legY + 19);
}

// ---------------------------------------------------------------------------
// 14. LITHIUM-ION BATTERY PACK & BMS THERMAL / SOC RENDERER
// ---------------------------------------------------------------------------
export interface BatteryBmsParams {
  socPct: number;
  cRate: number;
  seriesCells: number;
  cellRintMohm: number;
  ambientTempC: number;
}

export function renderBatteryBms(rc: RenderContext, p: BatteryBmsParams) {
  const { ctx, w, h } = rc;
  const soc = Math.min(100, Math.max(5, p.socPct)) / 100;
  const { cRate, seriesCells: Ns, cellRintMohm, ambientTempC: Tamb } = p;
  const iPack = 5.0 * cRate;
  const rPack = Ns * (cellRintMohm * 1e-3);
  const ocvCell = (s: number) => 3.05 + 1.12 * s - 0.35 * s * s + 0.32 * s * s * s + 0.08 * Math.log(s + 0.05);
  const vOcvPack = Ns * ocvCell(soc);
  const vTerm = Math.max(0, vOcvPack - iPack * rPack);
  const pLoss = iPack * iPack * rPack;
  const tCell = Tamb + pLoss * (0.85 * (12 / Math.max(1, Ns)));

  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, w, h);

  ctx.font = 'bold 12px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#10b981';
  ctx.fillText(`IEC 62660-1 / UL 2580 • ${Ns}S LI-ION NMC PACK & BMS THERMAL MONITOR`, 20, 24);

  const hasSplit = w >= 620;
  const leftW = hasSplit ? Math.round(w * 0.56) : w - 40;
  const cardY = 42;
  const cardH = h - 92;

  // --- LEFT PANEL: OCV vs TERMINAL VOLTAGE CURVE ---
  ctx.fillStyle = 'rgba(11, 18, 32, 0.9)';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(20, cardY, leftW, cardH, 10); ctx.fill(); ctx.stroke();

  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('PACK VOLTAGE SAG: V_OCV vs V_t(SOC)', 34, cardY + 20);

  const gL = 58, gR = 20 + leftW - 20, gT = cardY + 34, gB = cardY + cardH - 34;
  const gW = gR - gL, gH = gB - gT;
  const vMin = Ns * 2.5, vMax = Ns * 4.3;
  const mapX = (s: number) => gL + s * gW;
  const mapY = (v: number) => gB - ((Math.min(vMax, Math.max(vMin, v)) - vMin) / (vMax - vMin)) * gH;

  ctx.strokeStyle = 'rgba(51, 65, 85, 0.45)';
  ctx.lineWidth = 1;
  [0.2, 0.4, 0.6, 0.8, 1.0].forEach((s) => {
    const gx = mapX(s);
    ctx.beginPath(); ctx.moveTo(gx, gT); ctx.lineTo(gx, gB); ctx.stroke();
    ctx.font = '9px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#64748b';
    ctx.fillText(`${(s * 100).toFixed(0)}%`, gx - 10, gB + 13);
  });

  // OCV Curve (Cyan dashed)
  ctx.strokeStyle = '#06b6d4'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
  ctx.beginPath();
  for (let i = 5; i <= 100; i += 2) {
    const s = i / 100;
    const px = mapX(s), py = mapY(Ns * ocvCell(s));
    if (i === 5) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke(); ctx.setLineDash([]);

  // Loaded Terminal Voltage Curve (Emerald solid)
  ctx.strokeStyle = '#10b981'; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 5; i <= 100; i += 2) {
    const s = i / 100;
    const px = mapX(s), py = mapY(Math.max(vMin, Ns * ocvCell(s) - iPack * rPack));
    if (i === 5) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Operating Marker
  const opX = mapX(soc), opY = mapY(vTerm);
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath(); ctx.arc(opX, opY, 6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.font = 'bold 10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#10b981';
  ctx.fillText(`V_t = ${vTerm.toFixed(1)}V`, Math.min(gR - 72, opX + 8), Math.max(gT + 14, opY + 14));

  // --- RIGHT PANEL: THERMAL & SOC GAUGES ---
  if (hasSplit) {
    const rX = 20 + leftW + 14;
    const rW = w - rX - 20;
    ctx.fillStyle = 'rgba(11, 18, 32, 0.9)';
    ctx.strokeStyle = '#1e293b';
    ctx.beginPath(); ctx.roundRect(rX, cardY, rW, cardH, 10); ctx.fill(); ctx.stroke();

    ctx.font = 'bold 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('BMS THERMAL & SOC TELEMETRY', rX + 14, cardY + 20);

    // SOC Bar
    const barW = rW - 28;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(rX + 14, cardY + 46, barW, 20);
    ctx.fillStyle = soc > 0.2 ? '#10b981' : '#f43f5e';
    ctx.fillRect(rX + 14, cardY + 46, barW * soc, 20);
    ctx.font = 'bold 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`SOC: ${(soc * 100).toFixed(0)}% (${Ns}S Pack)`, rX + 20, cardY + 60);

    // Thermal Bar (0..80 C, 60 C Trip)
    const tFrac = Math.min(1, Math.max(0, tCell / 80));
    const tColor = tCell >= 60 ? '#f43f5e' : tCell >= 45 ? '#f59e0b' : '#06b6d4';
    ctx.fillStyle = '#0f172a'; ctx.fillRect(rX + 14, cardY + 96, barW, 20);
    ctx.fillStyle = tColor;
    ctx.fillRect(rX + 14, cardY + 96, barW * tFrac, 20);
    const tripX = rX + 14 + barW * (60 / 80);
    ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tripX, cardY + 92); ctx.lineTo(tripX, cardY + 120); ctx.stroke();
    if (tCell > 38) {
      drawThermalShimmer(ctx, rX + 14, cardY + 76, barW * tFrac, 22, rc.t, (tCell - 38) / 30);
    }
    if (tCell >= 60) {
      drawFaultPulseRing(ctx, tripX, cardY + 106, 16, rc.t, '#f43f5e');
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`T_cell: ${tCell.toFixed(1)}°C (Trip: 60°C)`, rX + 20, cardY + 110);

    ctx.font = 'bold 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`I_pack = ${iPack.toFixed(1)} A (${cRate.toFixed(1)}C)`, rX + 14, cardY + 148);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`I²R Loss = ${pLoss.toFixed(1)} W`, rX + 14, cardY + 168);
  }

  // Bottom Status Bar
  const legY = h - 40;
  const ok = tCell < 60;
  ctx.fillStyle = 'rgba(8, 14, 27, 0.95)';
  ctx.fillRect(20, legY, w - 40, 32);
  ctx.strokeStyle = ok ? '#10b981' : '#f43f5e';
  ctx.lineWidth = 1;
  ctx.strokeRect(20, legY, w - 40, 32);
  ctx.font = 'bold 10.5px "IBM Plex Mono", monospace';
  ctx.fillStyle = ok ? '#10b981' : '#f43f5e';
  ctx.fillText(
    ok
      ? `BMS CONTACTORS CLOSED: V_t=${vTerm.toFixed(2)}V | Sag=${(vOcvPack - vTerm).toFixed(2)}V | T_cell=${tCell.toFixed(1)}°C`
      : `UL 2580 THERMAL TRIP: T_cell=${tCell.toFixed(1)}°C ≥ 60°C — DERATE C-RATE IMMEDIATELY`,
    30,
    legY + 20
  );
}


