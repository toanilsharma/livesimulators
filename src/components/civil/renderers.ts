// High-fidelity HTML5 Canvas Renderers for Civil & Structural Engineering Simulators

import { drawFaultPulseRing } from '../../utils/canvasEffects';

export interface RenderContext {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  dt: number;
  t: number;
}

// =========================================================================
// RENDERER 1: Euler-Bernoulli Beam Deflection, Shear & Moment
// =========================================================================
export interface BeamBendingParams {
  lengthL: number; // m
  supportType: 'simply_supported' | 'cantilever' | 'propped_cantilever';
  pointLoadP: number; // kN
  pointLoadPos: number; // m
  udlQ: number; // kN/m
  elasticModulusE: number; // GPa
  momentOfInertiaI: number; // 10^6 mm^4 = 10^-6 m^4
  beamDepth: number; // mm
  reactionA: number; // kN
  reactionB: number; // kN
  maxDeflectionMm: number; // mm
  maxMomentKnm: number; // kN·m
  maxStressMpa: number; // MPa
  deflectionLimitAisc: number; // mm (L/360)
  isDeflectionPass: boolean;
}

export function renderBeamBending(rc: RenderContext, p: BeamBendingParams) {
  const { ctx, w, h, t } = rc;

  // Title / Schema header watermark
  ctx.font = 'bold 12px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('AISC 360-16 / EUROCODE 3 • EULER-BERNOULLI BEAM SOLVER', 18, 22);

  const startX = 50;
  const endX = w - 50;
  const spanPx = endX - startX;
  const beamY = 100;
  const beamHeight = 12;

  // 1. Draw Supports
  ctx.fillStyle = '#64748b';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;

  if (p.supportType === 'simply_supported') {
    // Left Support: Pin Hinge
    ctx.beginPath();
    ctx.moveTo(startX, beamY + beamHeight / 2);
    ctx.lineTo(startX - 12, beamY + beamHeight / 2 + 20);
    ctx.lineTo(startX + 12, beamY + beamHeight / 2 + 20);
    ctx.closePath();
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.stroke();

    // Ground hatching under pin
    ctx.beginPath();
    ctx.moveTo(startX - 18, beamY + beamHeight / 2 + 20);
    ctx.lineTo(startX + 18, beamY + beamHeight / 2 + 20);
    ctx.stroke();

    // Reaction arrow RA
    ctx.strokeStyle = '#38bdf8';
    ctx.fillStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(startX, beamY + beamHeight / 2 + 45);
    ctx.lineTo(startX, beamY + beamHeight / 2 + 22);
    ctx.stroke();
    // Arrowhead
    ctx.beginPath();
    ctx.moveTo(startX, beamY + beamHeight / 2 + 22);
    ctx.lineTo(startX - 5, beamY + beamHeight / 2 + 30);
    ctx.lineTo(startX + 5, beamY + beamHeight / 2 + 30);
    ctx.closePath();
    ctx.fill();
    ctx.font = 'bold 11px "IBM Plex Mono", monospace';
    ctx.fillText(`RA = ${p.reactionA.toFixed(1)} kN`, startX - 28, beamY + beamHeight / 2 + 58);

    // Right Support: Roller
    ctx.beginPath();
    ctx.moveTo(endX, beamY + beamHeight / 2);
    ctx.lineTo(endX - 12, beamY + beamHeight / 2 + 15);
    ctx.lineTo(endX + 12, beamY + beamHeight / 2 + 15);
    ctx.closePath();
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.stroke();

    // Roller wheels
    ctx.beginPath();
    ctx.arc(endX - 6, beamY + beamHeight / 2 + 19, 3, 0, Math.PI * 2);
    ctx.arc(endX + 6, beamY + beamHeight / 2 + 19, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#94a3b8';
    ctx.fill();

    // Reaction arrow RB
    ctx.strokeStyle = '#38bdf8';
    ctx.fillStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(endX, beamY + beamHeight / 2 + 45);
    ctx.lineTo(endX, beamY + beamHeight / 2 + 24);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(endX, beamY + beamHeight / 2 + 24);
    ctx.lineTo(endX - 5, beamY + beamHeight / 2 + 32);
    ctx.lineTo(endX + 5, beamY + beamHeight / 2 + 32);
    ctx.closePath();
    ctx.fill();
    ctx.font = 'bold 11px "IBM Plex Mono", monospace';
    ctx.fillText(`RB = ${p.reactionB.toFixed(1)} kN`, endX - 28, beamY + beamHeight / 2 + 58);

  } else if (p.supportType === 'cantilever') {
    // Left Support: Fixed Wall Clamped
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(startX - 20, beamY - 40, 20, 90);
    ctx.strokeStyle = '#475569';
    ctx.strokeRect(startX - 20, beamY - 40, 20, 90);

    // Wall hatching
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    for (let y = beamY - 35; y <= beamY + 45; y += 8) {
      ctx.beginPath();
      ctx.moveTo(startX - 20, y);
      ctx.lineTo(startX - 10, y - 8);
      ctx.stroke();
    }

    // Fixed wall moment & reaction
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 11px "IBM Plex Mono", monospace';
    ctx.fillText(`RA = ${p.reactionA.toFixed(1)} kN`, startX + 6, beamY + 40);
    ctx.fillText(`MA = ${p.maxMomentKnm.toFixed(1)} kN·m`, startX + 6, beamY + 54);

  } else {
    // Propped cantilever (Left fixed, right roller)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(startX - 20, beamY - 40, 20, 90);
    ctx.strokeStyle = '#475569';
    ctx.strokeRect(startX - 20, beamY - 40, 20, 90);

    // Roller at endX
    ctx.beginPath();
    ctx.moveTo(endX, beamY + beamHeight / 2);
    ctx.lineTo(endX - 12, beamY + beamHeight / 2 + 15);
    ctx.lineTo(endX + 12, beamY + beamHeight / 2 + 15);
    ctx.closePath();
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = '10px monospace';
    ctx.fillText(`RB = ${p.reactionB.toFixed(1)} kN`, endX - 25, beamY + beamHeight / 2 + 42);
  }

  // 2. Draw Uniformly Distributed Load (UDL q)
  if (p.udlQ > 0) {
    const udlY = beamY - 30;
    ctx.strokeStyle = '#f59e0b';
    ctx.fillStyle = '#f59e0b';
    ctx.lineWidth = 1.2;

    // Horizontal distributor line
    ctx.beginPath();
    ctx.moveTo(startX, udlY);
    ctx.lineTo(endX, udlY);
    ctx.stroke();

    // Arrows downward
    const numArrows = 16;
    for (let i = 0; i <= numArrows; i++) {
      const ax = startX + (i / numArrows) * spanPx;
      ctx.beginPath();
      ctx.moveTo(ax, udlY);
      ctx.lineTo(ax, beamY - 2);
      ctx.stroke();

      // Arrowhead
      ctx.beginPath();
      ctx.moveTo(ax, beamY - 2);
      ctx.lineTo(ax - 3, beamY - 7);
      ctx.lineTo(ax + 3, beamY - 7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.font = 'bold 10px monospace';
    ctx.fillText(`UDL q = ${p.udlQ.toFixed(1)} kN/m`, (startX + endX) / 2 - 50, udlY - 6);
  }

  // 3. Draw Concentrated Point Load (P)
  if (p.pointLoadP > 0) {
    const frac = Math.max(0, Math.min(1, p.pointLoadPos / p.lengthL));
    const px = startX + frac * spanPx;
    const py = beamY - 55;

    ctx.strokeStyle = '#ec4899';
    ctx.fillStyle = '#ec4899';
    ctx.lineWidth = 2.5;

    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, beamY - 2);
    ctx.stroke();

    // Big Arrowhead
    ctx.beginPath();
    ctx.moveTo(px, beamY - 2);
    ctx.lineTo(px - 5, beamY - 12);
    ctx.lineTo(px + 5, beamY - 12);
    ctx.closePath();
    ctx.fill();

    ctx.font = 'bold 11px monospace';
    ctx.fillText(`P = ${p.pointLoadP.toFixed(0)} kN`, px - 25, py - 4);
    ctx.font = '9px monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`x = ${p.pointLoadPos.toFixed(1)} m`, px - 20, py + 12);
  }

  // 4. Elastic Deflection Curve (Deformed Shape)
  // Scale deflection visibly on canvas
  const deflectionScale = 1.2; // visual multiplier
  ctx.beginPath();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#38bdf8';

  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const xRatio = i / steps;
    const xMeters = xRatio * p.lengthL;
    const canvasX = startX + xRatio * spanPx;

    // Approximate analytical deflection function for display
    let localDeflection = 0;
    if (p.supportType === 'simply_supported') {
      // w(x) = (q*x/(24*E*I))*(L^3 - 2*L*x^2 + x^3) + point load component
      const uShape = Math.sin(Math.PI * xRatio);
      localDeflection = p.maxDeflectionMm * uShape;
    } else if (p.supportType === 'cantilever') {
      // Max at tip: w(x) ~ x^2*(3L - x)
      const cShape = Math.pow(xRatio, 2) * (3 - xRatio) / 2;
      localDeflection = p.maxDeflectionMm * cShape;
    } else {
      const pShape = Math.sin(Math.PI * Math.pow(xRatio, 0.8)) * (1 - 0.3 * xRatio);
      localDeflection = p.maxDeflectionMm * pShape;
    }

    const canvasY = beamY + localDeflection * deflectionScale;

    if (i === 0) {
      ctx.moveTo(canvasX, canvasY);
    } else {
      ctx.lineTo(canvasX, canvasY);
    }
  }
  ctx.stroke();

  // Neutral axis / undeflected reference line
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(startX, beamY);
  ctx.lineTo(endX, beamY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Max deflection marker
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillText(`δ_max = ${p.maxDeflectionMm.toFixed(2)} mm (Allowable L/360: ${p.deflectionLimitAisc.toFixed(1)} mm)`, startX + spanPx * 0.28, beamY + 36);

  // =========================================================================
  // 5. SHEAR FORCE DIAGRAM (SFD)
  // =========================================================================
  const sfdBaseY = 205;
  const sfdHeight = 32;
  
  ctx.fillStyle = '#10b981';
  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillText('SHEAR FORCE DIAGRAM V(x) [kN]', startX, sfdBaseY - sfdHeight - 6);

  // SFD Zero Baseline
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(startX, sfdBaseY);
  ctx.lineTo(endX, sfdBaseY);
  ctx.stroke();

  // Calculate and draw SFD curve
  ctx.beginPath();
  ctx.moveTo(startX, sfdBaseY);
  const maxVScale = Math.max(10, Math.abs(p.reactionA), Math.abs(p.reactionB), p.pointLoadP + p.udlQ * p.lengthL);

  for (let i = 0; i <= steps; i++) {
    const xRatio = i / steps;
    const xM = xRatio * p.lengthL;
    const canvasX = startX + xRatio * spanPx;

    // V(x) calculation
    let Vx = 0;
    if (p.supportType === 'simply_supported') {
      Vx = p.reactionA - p.udlQ * xM;
      if (xM > p.pointLoadPos) {
        Vx -= p.pointLoadP;
      }
    } else if (p.supportType === 'cantilever') {
      Vx = -p.udlQ * (p.lengthL - xM);
      if (xM <= p.pointLoadPos) {
        Vx -= p.pointLoadP;
      }
    } else {
      Vx = p.reactionA - p.udlQ * xM;
      if (xM > p.pointLoadPos) Vx -= p.pointLoadP;
    }

    const normY = sfdBaseY - (Vx / maxVScale) * sfdHeight;
    ctx.lineTo(canvasX, normY);
  }
  ctx.lineTo(endX, sfdBaseY);
  ctx.closePath();

  // SFD Fill & Stroke
  ctx.fillStyle = 'rgba(16, 185, 129, 0.2)';
  ctx.fill();
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Label V_max
  ctx.fillStyle = '#10b981';
  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillText(`+${p.reactionA.toFixed(1)} kN`, startX + 4, sfdBaseY - (p.reactionA / maxVScale) * sfdHeight - 4);
  if (p.supportType === 'simply_supported') {
    ctx.fillText(`-${p.reactionB.toFixed(1)} kN`, endX - 65, sfdBaseY + (p.reactionB / maxVScale) * sfdHeight + 14);
  }

  // =========================================================================
  // 6. BENDING MOMENT DIAGRAM (BMD)
  // =========================================================================
  const bmdBaseY = 295;
  const bmdHeight = 35;

  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillText('BENDING MOMENT DIAGRAM M(x) [kN·m]', startX, bmdBaseY - bmdHeight - 6);

  // BMD Zero Baseline
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(startX, bmdBaseY);
  ctx.lineTo(endX, bmdBaseY);
  ctx.stroke();

  // Calculate and draw BMD curve
  ctx.beginPath();
  ctx.moveTo(startX, bmdBaseY);
  const maxMScale = Math.max(5, p.maxMomentKnm * 1.15);

  for (let i = 0; i <= steps; i++) {
    const xRatio = i / steps;
    const xM = xRatio * p.lengthL;
    const canvasX = startX + xRatio * spanPx;

    let Mx = 0;
    if (p.supportType === 'simply_supported') {
      Mx = p.reactionA * xM - 0.5 * p.udlQ * Math.pow(xM, 2);
      if (xM > p.pointLoadPos) {
        Mx -= p.pointLoadP * (xM - p.pointLoadPos);
      }
    } else if (p.supportType === 'cantilever') {
      const distFromTip = p.lengthL - xM;
      Mx = -0.5 * p.udlQ * Math.pow(distFromTip, 2);
      if (p.pointLoadPos >= xM) {
        Mx -= p.pointLoadP * (p.pointLoadPos - xM);
      }
    } else {
      Mx = p.reactionA * xM - 0.5 * p.udlQ * Math.pow(xM, 2);
      if (xM > p.pointLoadPos) Mx -= p.pointLoadP * (xM - p.pointLoadPos);
      Mx -= 0.15 * p.maxMomentKnm;
    }

    const normY = bmdBaseY + (Mx / maxMScale) * bmdHeight;
    ctx.lineTo(canvasX, normY);
  }
  ctx.lineTo(endX, bmdBaseY);
  ctx.closePath();

  // BMD Fill & Stroke
  ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Peak moment marker
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillText(`M_max = ${p.maxMomentKnm.toFixed(1)} kN·m`, startX + spanPx * 0.42, bmdBaseY + bmdHeight + 14);

  // Status Chip (AISC Deflection Check)
  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  if (p.isDeflectionPass) {
    ctx.fillStyle = '#10b981';
    ctx.fillText('PASS: AISC L/360 SERVICEABILITY', endX - 230, 22);
  } else {
    ctx.fillStyle = '#f43f5e';
    ctx.fillText('FAIL: DEFLECTION EXCEEDS AISC L/360', endX - 245, 22);
  }

  // 7. On-Canvas Color Guide Box
  const legY = Math.min(h - 36, bmdBaseY + bmdHeight + 22);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  ctx.fillRect(startX, legY, spanPx, 30);
  ctx.strokeRect(startX, legY, spanPx, 30);

  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('CYAN = Deflection δ(x)', startX + 12, legY + 19);
  ctx.fillStyle = '#10b981';
  ctx.fillText('GREEN = Shear Force V(x)', startX + 220, legY + 19);
  ctx.fillStyle = '#f59e0b';
  ctx.fillText('AMBER = Bending Moment M(x)', startX + 430, legY + 19);
}

// =========================================================================
// RENDERER 2: Warren & Pratt Truss Bridge Analysis
// =========================================================================
export interface TrussParams {
  trussType: 'warren' | 'pratt' | 'howe';
  spanM: number;
  heightM: number;
  truckPosFraction: number; // 0.0 to 1.0
  liveLoadP: number; // kN
  deadLoadNode: number; // kN per bottom node
  materialYieldMpa: number; // MPa
  members: {
    id: string;
    from: [number, number];
    to: [number, number];
    forceKn: number;
    isTension: boolean;
    isZero: boolean;
    stressRatio: number;
  }[];
  reactionLeftKn: number;
  reactionRightKn: number;
  maxTensionKn: number;
  maxCompressionKn: number;
  eulerCriticalKn: number;
}

export function renderTrussAnalysis(rc: RenderContext, p: TrussParams) {
  const { ctx, w, h, t } = rc;

  // Header Title
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = '#10b981';
  ctx.fillText('AASHTO LRFD / METHOD OF JOINTS • PLANE TRUSS BRIDGE SOLVER', 18, 22);

  const startX = 60;
  const endX = w - 60;
  const bridgeSpanPx = endX - startX;
  const botY = 240;
  const topY = 110;
  const riverY = botY + 45;

  // 1. Draw River & Abutment Piers
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(startX - 30, botY, 30, 80);
  ctx.fillRect(endX, botY, 30, 80);
  ctx.strokeStyle = '#334155';
  ctx.strokeRect(startX - 30, botY, 30, 80);
  ctx.strokeRect(endX, botY, 30, 80);

  // Water background
  ctx.fillStyle = '#082f49';
  ctx.fillRect(startX, riverY, bridgeSpanPx, 50);
  // Animated water ripples
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const yW = riverY + 12 + i * 10;
    ctx.beginPath();
    for (let x = startX; x <= endX; x += 15) {
      const dy = Math.sin(x * 0.04 + t * 2 + i) * 2;
      if (x === startX) ctx.moveTo(x, yW + dy);
      else ctx.lineTo(x, yW + dy);
    }
    ctx.stroke();
  }

  // 2. Abutment Reactions (Upward Vectors)
  ctx.strokeStyle = '#10b981';
  ctx.fillStyle = '#10b981';
  ctx.lineWidth = 2.5;

  // RA
  ctx.beginPath();
  ctx.moveTo(startX, botY + 45);
  ctx.lineTo(startX, botY + 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(startX, botY + 8);
  ctx.lineTo(startX - 4, botY + 16);
  ctx.lineTo(startX + 4, botY + 16);
  ctx.closePath();
  ctx.fill();
  ctx.font = '10px monospace';
  ctx.fillText(`RA = ${p.reactionLeftKn.toFixed(1)} kN`, startX - 25, botY + 58);

  // RB
  ctx.beginPath();
  ctx.moveTo(endX, botY + 45);
  ctx.lineTo(endX, botY + 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(endX, botY + 8);
  ctx.lineTo(endX - 4, botY + 16);
  ctx.lineTo(endX + 4, botY + 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillText(`RB = ${p.reactionRightKn.toFixed(1)} kN`, endX - 25, botY + 58);

  // 3. Draw Truss Members (Color-coded: Blue/Cyan = Tension, Red/Orange = Compression, Gray = Zero-force)
  p.members.forEach((m) => {
    const x1 = startX + m.from[0] * bridgeSpanPx;
    const y1 = botY - m.from[1] * (botY - topY);
    const x2 = startX + m.to[0] * bridgeSpanPx;
    const y2 = botY - m.to[1] * (botY - topY);

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);

    if (m.isZero) {
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (m.isTension) {
      // Tension (T) -> Cyan
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 1.5 + Math.min(4, m.stressRatio * 4.5);
      ctx.stroke();
    } else {
      // Compression (C) -> Orange / Coral
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 1.5 + Math.min(4, m.stressRatio * 4.5);
      ctx.stroke();
    }
  });

  // 4. Draw Truss Joints / Nodal Pins
  const nodes = [
    // Bottom Chord (y=0)
    [0, 0], [0.166, 0], [0.333, 0], [0.5, 0], [0.666, 0], [0.833, 0], [1.0, 0],
    // Top Chord (y=1)
    [0.166, 1], [0.333, 1], [0.5, 1], [0.666, 1], [0.833, 1]
  ];

  nodes.forEach(([nx, ny]) => {
    const cx = startX + nx * bridgeSpanPx;
    const cy = botY - ny * (botY - topY);

    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Central bolt
    ctx.beginPath();
    ctx.arc(cx, cy, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = '#06b6d4';
    ctx.fill();
  });

  // 5. Draw Moving Live Truck / Concentrated Load along bridge deck
  const truckX = startX + p.truckPosFraction * bridgeSpanPx;
  const truckY = botY - 14;

  // Truck Icon / Body
  ctx.fillStyle = '#eab308';
  ctx.fillRect(truckX - 16, truckY - 10, 32, 10);
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(truckX + 4, truckY - 18, 12, 8); // Cabin
  // Wheels
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(truckX - 10, truckY, 3.5, 0, Math.PI * 2);
  ctx.arc(truckX + 10, truckY, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Live Load Downward Force Arrow
  ctx.strokeStyle = '#eab308';
  ctx.fillStyle = '#eab308';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(truckX, truckY - 32);
  ctx.lineTo(truckX, truckY - 20);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(truckX, truckY - 20);
  ctx.lineTo(truckX - 4, truckY - 26);
  ctx.lineTo(truckX + 4, truckY - 26);
  ctx.closePath();
  ctx.fill();

  ctx.font = 'bold 12px "IBM Plex Mono", monospace';
  ctx.fillText(`P_live = ${p.liveLoadP} kN`, truckX - 35, truckY - 36);

  // 6. Member State Legend & Critical Euler Buckling Inspection Strip
  const legendY = 320;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
  ctx.fillRect(startX, legendY, bridgeSpanPx, 52);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(startX, legendY, bridgeSpanPx, 52);

  // Legend Items
  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  // Tension
  ctx.fillStyle = '#06b6d4';
  ctx.fillRect(startX + 15, legendY + 13, 16, 5);
  ctx.fillText(`TENSION (+T): Max +${p.maxTensionKn.toFixed(1)} kN (Elongation Force)`, startX + 38, legendY + 20);

  // Compression
  ctx.fillStyle = '#f97316';
  ctx.fillRect(startX + 15, legendY + 31, 16, 5);
  ctx.fillText(`COMPRESSION (-C): Max -${p.maxCompressionKn.toFixed(1)} kN (Euler P_cr = ${p.eulerCriticalKn.toFixed(1)} kN)`, startX + 38, legendY + 38);

  // Zero-force and buckling
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('DASHED: Zero-Force Member', startX + bridgeSpanPx - 240, legendY + 20);
  const bucklingOk = p.maxCompressionKn <= p.eulerCriticalKn;
  ctx.fillStyle = bucklingOk ? '#10b981' : '#f43f5e';
  ctx.fillText(bucklingOk ? 'STATUS: BUCKLING SAFE' : 'ALERT: BUCKLING COLLAPSE RISK', startX + bridgeSpanPx - 240, legendY + 38);
}

// =========================================================================
// RENDERER 3: Seismic Base Isolation & Dynamic Response
// =========================================================================
export interface SeismicParams {
  systemType: 'fixed_base' | 'isolated';
  pgaG: number; // g
  earthquakeFreqHz: number; // Hz
  soilStiffness: 'rock' | 'dense_soil' | 'soft_clay';
  leadCoreDiameterMm: number;
  dampingRatioZeta: number; // %
  timePeriodTn: number; // s
  maxRoofDriftMm: number;
  baseShearVbKn: number;
  driftLimitAsce: number; // mm
  isDriftPass: boolean;
  seismicHistory: number[];
  driftHistory: number[];
}

export function renderSeismicIsolation(rc: RenderContext, p: SeismicParams) {
  const { ctx, w, h, t } = rc;

  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = '#ec4899';
  ctx.fillText('ASCE 7-22 / EUROCODE 8 • SEISMIC MULTI-STORY ISOLATION DYNAMICS', 18, 22);

  const groundY = 270;
  const groundShaking = Math.sin(t * p.earthquakeFreqHz * 2 * Math.PI) * (p.pgaG * 25);

  // 1. Shaking Bedrock / Soil Foundation
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(30, groundY, w - 60, 95);
  ctx.strokeStyle = '#334155';
  ctx.strokeRect(30, groundY, w - 60, 95);

  // Soil seismic shear wave propagation lines
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1;
  for (let y = groundY + 15; y < groundY + 90; y += 16) {
    ctx.beginPath();
    for (let x = 30; x <= w - 30; x += 10) {
      const wave = Math.sin(x * 0.05 - t * 6 + y * 0.1) * (p.pgaG * 4);
      if (x === 30) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  // Foundation Ground Acceleration Vector
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '10px monospace';
  ctx.fillText(`GROUND EXCITATION: PGA = ${p.pgaG.toFixed(2)}g (f = ${p.earthquakeFreqHz.toFixed(1)} Hz)`, 45, groundY + 30);
  ctx.fillText(`SOIL DEPOSIT: ${p.soilStiffness.toUpperCase()} | Tn = ${p.timePeriodTn.toFixed(2)} s`, 45, groundY + 48);

  // 2. Comparison Building Frame Setup
  // We draw the active building model in the center
  const bldgWidth = 140;
  const storyHeight = 38;
  const numStories = 4;
  const centerX = w / 2 + groundShaking;

  if (p.systemType === 'isolated') {
    // -------------------------------------------------------------
    // BASE-ISOLATED BUILDING (with Elastomeric Lead-Rubber Bearings)
    // -------------------------------------------------------------
    const isolatorY = groundY - 18;
    const bearingHeight = 18;
    const isolatorShearX = -groundShaking * 0.82; // Bearing accommodates shear strain

    // Draw Left & Right Isolator Bearings
    const bearingLeftX = centerX - bldgWidth / 2 + 10;
    const bearingRightX = centerX + bldgWidth / 2 - 30;

    [bearingLeftX, bearingRightX].forEach((bx) => {
      // Bottom mounting plate
      ctx.fillStyle = '#475569';
      ctx.fillRect(bx, groundY - 4, 28, 4);

      // Rubber-Steel alternating laminate layers (distorted by shear)
      for (let lyr = 0; lyr < 5; lyr++) {
        const lyY = groundY - 4 - (lyr + 1) * 2.8;
        const shiftX = (lyr / 5) * isolatorShearX;
        ctx.fillStyle = lyr % 2 === 0 ? '#1e293b' : '#64748b';
        ctx.fillRect(bx + shiftX, lyY, 28, 2.5);
      }

      // Central Lead Core Plug
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(bx + 11 + isolatorShearX * 0.5, groundY - 16, 6, 12);

      // Top mounting plate
      ctx.fillStyle = '#475569';
      ctx.fillRect(bx + isolatorShearX, isolatorY, 28, 4);
    });

    // Rigid Superstructure Base Slab
    const superstructureBaseX = centerX + isolatorShearX;
    const baseSlabY = isolatorY - 8;
    ctx.fillStyle = '#334155';
    ctx.fillRect(superstructureBaseX - bldgWidth / 2, baseSlabY, bldgWidth, 8);

    // Superstructure floors (nearly rigid body motion - minimal inter-story drift!)
    for (let s = 0; s < numStories; s++) {
      const flY = baseSlabY - (s + 1) * storyHeight;
      // Slight elastic drift
      const storyDrift = (s / numStories) * (p.maxRoofDriftMm * 0.15);
      const floorX = superstructureBaseX + storyDrift;

      // Floor slab
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(floorX - bldgWidth / 2, flY, bldgWidth, 6);
      ctx.strokeStyle = '#06b6d4';
      ctx.strokeRect(floorX - bldgWidth / 2, flY, bldgWidth, 6);

      // Columns
      const prevY = flY + storyHeight;
      const prevX = superstructureBaseX + ((s - 1) / numStories) * (p.maxRoofDriftMm * 0.15);

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      // Left Column
      ctx.beginPath();
      ctx.moveTo(prevX - bldgWidth / 2 + 10, prevY);
      ctx.lineTo(floorX - bldgWidth / 2 + 10, flY + 6);
      ctx.stroke();

      // Right Column
      ctx.beginPath();
      ctx.moveTo(prevX + bldgWidth / 2 - 10, prevY);
      ctx.lineTo(floorX + bldgWidth / 2 - 10, flY + 6);
      ctx.stroke();

      // Interior Cross Bracing or windows
      ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
      ctx.fillRect(floorX - 35, flY + 10, 30, 20);
      ctx.fillRect(floorX + 5, flY + 10, 30, 20);
    }

    // Label on structure
    ctx.fillStyle = '#10b981';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('BASE-ISOLATED: 85% SEISMIC ENERGY ABSORBED IN BEARINGS', superstructureBaseX - 110, 50);

  } else {
    // -------------------------------------------------------------
    // FIXED-BASE BUILDING (Violent Inter-Story Racking Shear Drift)
    // -------------------------------------------------------------
    const baseSlabY = groundY - 6;
    ctx.fillStyle = '#475569';
    ctx.fillRect(centerX - bldgWidth / 2, baseSlabY, bldgWidth, 6);

    // Columns bending violently with large cumulative racking drift
    let currentDrift = 0;
    for (let s = 0; s < numStories; s++) {
      const flY = baseSlabY - (s + 1) * storyHeight;
      const storyDriftInc = Math.sin(t * p.earthquakeFreqHz * 2 * Math.PI + s * 0.5) * (p.maxRoofDriftMm * 0.6);
      currentDrift += storyDriftInc;
      const floorX = centerX + currentDrift;

      // Floor slab
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(floorX - bldgWidth / 2, flY, bldgWidth, 6);
      ctx.strokeStyle = '#f43f5e';
      ctx.strokeRect(floorX - bldgWidth / 2, flY, bldgWidth, 6);

      // Columns (bent with high plastic hinge stress)
      const prevY = flY + storyHeight;
      const prevX = centerX + (currentDrift - storyDriftInc);

      ctx.strokeStyle = Math.abs(storyDriftInc) > 8 ? '#f43f5e' : '#f59e0b';
      ctx.lineWidth = 3;

      // Left Column
      ctx.beginPath();
      ctx.moveTo(prevX - bldgWidth / 2 + 10, prevY);
      ctx.bezierCurveTo(
        prevX - bldgWidth / 2 + 10, prevY - 15,
        floorX - bldgWidth / 2 + 10, flY + 20,
        floorX - bldgWidth / 2 + 10, flY + 6
      );
      ctx.stroke();

      // Right Column
      ctx.beginPath();
      ctx.moveTo(prevX + bldgWidth / 2 - 10, prevY);
      ctx.bezierCurveTo(
        prevX + bldgWidth / 2 - 10, prevY - 15,
        floorX + bldgWidth / 2 - 10, flY + 20,
        floorX + bldgWidth / 2 - 10, flY + 6
      );
      ctx.stroke();

      // Flashing Plastic Hinge warning dots
      if (Math.abs(storyDriftInc) > 8) {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(prevX - bldgWidth / 2 + 10, prevY, 4, 0, Math.PI * 2);
        ctx.arc(floorX - bldgWidth / 2 + 10, flY + 6, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = '#f43f5e';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('FIXED-BASE: HIGH INTER-STORY DRIFT & PLASTIC HINGE STRESS', centerX - 130, 50);
  }

  // 3. Right Corner Scope: Real-Time Roof Drift vs ASCE Limit
  const scopeX = w - 210;
  const scopeY = 70;
  ctx.fillStyle = '#020617';
  ctx.fillRect(scopeX, scopeY, 190, 85);
  ctx.strokeStyle = '#334155';
  ctx.strokeRect(scopeX, scopeY, 190, 85);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '9px monospace';
  ctx.fillText('ROOF DRIFT Δ VS ASCE 7-22', scopeX + 8, scopeY + 14);

  // ASCE limit line (red)
  ctx.strokeStyle = '#f43f5e';
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(scopeX + 5, scopeY + 30);
  ctx.lineTo(scopeX + 185, scopeY + 30);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillText(`LIMIT: ${p.driftLimitAsce.toFixed(1)} mm`, scopeX + 110, scopeY + 27);

  // Waveform trace
  ctx.strokeStyle = p.isDriftPass ? '#10b981' : '#f43f5e';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < p.driftHistory.length; i++) {
    const dx = scopeX + 5 + (i / p.driftHistory.length) * 180;
    const dy = scopeY + 55 - (p.driftHistory[i] / Math.max(1, p.driftLimitAsce * 1.5)) * 35;
    if (i === 0) ctx.moveTo(dx, dy);
    else ctx.lineTo(dx, dy);
  }
  ctx.stroke();

  // Drift Pass/Fail badge
  ctx.font = 'bold 10px monospace';
  if (p.isDriftPass) {
    ctx.fillStyle = '#10b981';
    ctx.fillText('ASCE 7-22 DRIFT PASS', scopeX + 8, scopeY + 75);
  } else {
    ctx.fillStyle = '#f43f5e';
    ctx.fillText('EXCEEDS 2% DRIFT LIMIT', scopeX + 8, scopeY + 75);
  }
}

// =========================================================================
// RENDERER 4: Mohr’s Circle of Stress & Soil Shear Failure
// =========================================================================
export interface MohrParams {
  sigmaX: number; // kPa (Normal Stress X)
  sigmaY: number; // kPa (Normal Stress Y)
  tauXy: number; // kPa (Shear Stress XY)
  cohesionC: number; // kPa (Soil cohesion)
  frictionAnglePhiDeg: number; // deg (Soil friction angle)
  planeAngleThetaDeg: number; // deg (User rotated plane)
  sigmaAvg: number; // kPa
  radiusR: number; // kPa
  sigma1: number; // kPa (Major Principal)
  sigma2: number; // kPa (Minor Principal)
  tauMax: number; // kPa
  principalAngleDeg: number; // deg
  sigmaTheta: number; // kPa on plane theta
  tauTheta: number; // kPa on plane theta
  factorOfSafety: number;
  isShearFailure: boolean;
}

export function renderMohrCircle(rc: RenderContext, p: MohrParams) {
  const { ctx, w, h, t } = rc;

  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('ASTM D3080 / EUROCODE 7 • MOHR’S CIRCLE & MOHR-COULOMB SHEAR CRITERION', 18, 22);

  // Left Half: Mohr's Circle in (σ, τ) space
  const circleCenterX = w * 0.32;
  const circleCenterY = 190;
  const maxStressSpan = Math.max(120, p.sigma1 + 40, p.radiusR * 2 + 50);
  const pxPerKpa = 110 / maxStressSpan;

  // Coordinate Axes (Normal Stress σ Horizontal, Shear Stress τ Vertical)
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.2;

  // Horizontal axis (σ)
  ctx.beginPath();
  ctx.moveTo(30, circleCenterY);
  ctx.lineTo(circleCenterX + 160, circleCenterY);
  ctx.stroke();
  ctx.fillStyle = '#94a3b8';
  ctx.font = '10px monospace';
  ctx.fillText('NORMAL STRESS σ [kPa]', circleCenterX + 70, circleCenterY + 16);

  // Vertical axis (τ)
  ctx.beginPath();
  ctx.moveTo(circleCenterX - 110, 45);
  ctx.lineTo(circleCenterX - 110, 335);
  ctx.stroke();
  ctx.fillText('SHEAR τ [kPa]', circleCenterX - 105, 55);

  // Center & Radius in canvas pixels
  const cX = circleCenterX - 110 + p.sigmaAvg * pxPerKpa;
  const cY = circleCenterY;
  const rPx = Math.max(5, p.radiusR * pxPerKpa);

  // 1. Draw Mohr's Circle
  ctx.beginPath();
  ctx.arc(cX, cY, rPx, 0, Math.PI * 2);
  ctx.strokeStyle = p.isShearFailure ? '#f43f5e' : '#06b6d4';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.fillStyle = p.isShearFailure ? 'rgba(244, 63, 94, 0.12)' : 'rgba(6, 182, 212, 0.1)';
  ctx.fill();

  // Circle Center Point
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(cX, cY, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '9px monospace';
  ctx.fillText(`C (${p.sigmaAvg.toFixed(1)}, 0)`, cX - 25, cY + 15);

  // Principal Stresses Points on Axis (σ1 and σ2)
  const s1X = cX + rPx;
  const s2X = cX - rPx;
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(s1X, cY, 4, 0, Math.PI * 2);
  ctx.arc(s2X, cY, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillText(`σ1 = ${p.sigma1.toFixed(1)}`, s1X - 10, cY - 10);
  ctx.fillText(`σ2 = ${p.sigma2.toFixed(1)}`, s2X - 25, cY - 10);

  // 2. Mohr-Coulomb Failure Envelope Line: τ_f = c + σ * tan(φ)
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([4, 4]);

  const tanPhi = Math.tan((p.frictionAnglePhiDeg * Math.PI) / 180);
  const envStartSigma = 0;
  const envStartTau = p.cohesionC;
  const envEndSigma = maxStressSpan * 1.3;
  const envEndTau = p.cohesionC + envEndSigma * tanPhi;

  const envStartX = circleCenterX - 110 + envStartSigma * pxPerKpa;
  const envStartY = circleCenterY - envStartTau * pxPerKpa;
  const envEndX = circleCenterX - 110 + envEndSigma * pxPerKpa;
  const envEndY = circleCenterY - envEndTau * pxPerKpa;

  ctx.beginPath();
  ctx.moveTo(envStartX, envStartY);
  ctx.lineTo(envEndX, envEndY);
  ctx.stroke();

  // Symmetric lower envelope
  ctx.beginPath();
  ctx.moveTo(envStartX, circleCenterY + envStartTau * pxPerKpa);
  ctx.lineTo(envEndX, circleCenterY + envEndTau * pxPerKpa);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#f59e0b';
  ctx.font = '9px monospace';
  ctx.fillText(`MOHR-COULOMB ENVELOPE: τ = ${p.cohesionC.toFixed(0)} + σ·tan(${p.frictionAnglePhiDeg}°)`, envStartX + 10, envStartY - 10);

  // 3. Current Rotated State Point (2θ angle on circle)
  const angleRad2Theta = (2 * p.planeAngleThetaDeg * Math.PI) / 180;
  const ptX = cX + rPx * Math.cos(angleRad2Theta);
  const ptY = cY - rPx * Math.sin(angleRad2Theta);

  ctx.strokeStyle = '#ec4899';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cX, cY);
  ctx.lineTo(ptX, ptY);
  ctx.stroke();

  ctx.fillStyle = '#ec4899';
  ctx.beginPath();
  ctx.arc(ptX, ptY, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '9px monospace';
  ctx.fillText(`PLANE θ (${p.sigmaTheta.toFixed(1)}, ${p.tauTheta.toFixed(1)})`, ptX + 8, ptY - 4);

  // =========================================================================
  // Right Half: 2D Differential Material / Soil Element (Rotated by θ)
  // =========================================================================
  const elemCenterX = w * 0.76;
  const elemCenterY = 190;
  const elemSize = 65;

  ctx.save();
  ctx.translate(elemCenterX, elemCenterY);
  ctx.rotate((-p.planeAngleThetaDeg * Math.PI) / 180);

  // Element body
  ctx.fillStyle = p.isShearFailure ? 'rgba(244, 63, 94, 0.25)' : '#1e293b';
  ctx.fillRect(-elemSize / 2, -elemSize / 2, elemSize, elemSize);
  ctx.strokeStyle = p.isShearFailure ? '#f43f5e' : '#38bdf8';
  ctx.lineWidth = 2;
  ctx.strokeRect(-elemSize / 2, -elemSize / 2, elemSize, elemSize);

  // If failure, draw dynamic rupture slip crack
  if (p.isShearFailure) {
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-elemSize / 2, -elemSize / 4);
    ctx.lineTo(elemSize / 2, elemSize / 4);
    ctx.stroke();
  }

  // Normal Stress Arrows (σ_theta) on faces
  ctx.strokeStyle = '#38bdf8';
  ctx.fillStyle = '#38bdf8';
  ctx.lineWidth = 1.5;

  // Right face normal arrow
  ctx.beginPath();
  ctx.moveTo(elemSize / 2, 0);
  ctx.lineTo(elemSize / 2 + 20, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(elemSize / 2 + 20, 0);
  ctx.lineTo(elemSize / 2 + 14, -4);
  ctx.lineTo(elemSize / 2 + 14, 4);
  ctx.closePath();
  ctx.fill();

  // Left face normal arrow
  ctx.beginPath();
  ctx.moveTo(-elemSize / 2, 0);
  ctx.lineTo(-elemSize / 2 - 20, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-elemSize / 2 - 20, 0);
  ctx.lineTo(-elemSize / 2 - 14, -4);
  ctx.lineTo(-elemSize / 2 - 14, 4);
  ctx.closePath();
  ctx.fill();

  // Shear Stress Arrows (τ_theta) along faces
  if (Math.abs(p.tauTheta) > 1) {
    ctx.strokeStyle = '#f59e0b';
    ctx.fillStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    // Right face shear arrow (pointing up or down depending on sign)
    const sign = p.tauTheta >= 0 ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(elemSize / 2 + 6, -sign * 18);
    ctx.lineTo(elemSize / 2 + 6, sign * 18);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(elemSize / 2 + 6, sign * 18);
    ctx.lineTo(elemSize / 2 + 3, sign * 12);
    ctx.lineTo(elemSize / 2 + 9, sign * 12);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  // Label for the rotated element
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '10px monospace';
  ctx.fillText(`ROTATED STRESS ELEMENT (θ = ${p.planeAngleThetaDeg}°)`, elemCenterX - 110, elemCenterY - elemSize - 18);

  // Factor of Safety HUD Box
  const hudY = 320;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(30, hudY, w - 60, 45);
  ctx.strokeStyle = '#334155';
  ctx.strokeRect(30, hudY, w - 60, 45);

  ctx.font = 'bold 10px monospace';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(`PRINCIPAL STRESSES: σ₁ = ${p.sigma1.toFixed(1)} kPa | σ₂ = ${p.sigma2.toFixed(1)} kPa | τ_max = ${p.tauMax.toFixed(1)} kPa (θp = ${p.principalAngleDeg.toFixed(1)}°)`, 45, hudY + 18);

  ctx.fillStyle = p.isShearFailure ? '#f43f5e' : '#10b981';
  ctx.fillText(
    p.isShearFailure 
      ? `⚠ SHEAR FAILURE (FS = ${p.factorOfSafety.toFixed(2)} < 1.0) • CRITERION EXCEEDED` 
      : `✓ STABLE (FS = ${p.factorOfSafety.toFixed(2)} ≥ 1.0) • MOHR-COULOMB SAFETY MARGIN OK`, 
    45, 
    hudY + 34
  );
}

// ---------------------------------------------------------------------------
// 7. REINFORCED CONCRETE (RC) BEAM FLEXURAL DESIGN RENDERER (ACI 318-19 / Eurocode 2)
// ---------------------------------------------------------------------------
export interface RcBeamParams {
  beamWidth?: number; // mm (b)
  beamDepth?: number; // mm (h)
  cover?: number; // mm
  fc?: number; // concrete strength MPa
  fy?: number; // steel yield MPa
  rebarCount?: number; // number of bars
  barDiameter?: number; // mm
  appliedMoment?: number; // Mu in kNm
}

export function renderRcBeam(rc: RenderContext, p: RcBeamParams) {
  const { ctx, w, h } = rc;
  const b = p.beamWidth || 300.0;
  const depthH = p.beamDepth || 500.0;
  const cover = p.cover || 40.0;
  const fc = p.fc || 30.0;
  const fy = p.fy || 500.0;
  const nBars = Math.round(p.rebarCount || 4);
  const dBar = p.barDiameter || 20.0;
  const Mu = p.appliedMoment || 180.0;

  const d = depthH - cover - dBar / 2.0;
  const Ast = nBars * (Math.PI * dBar * dBar / 4.0);
  const a = (Ast * fy) / (0.85 * fc * b);
  const beta1 = Math.max(0.65, Math.min(0.85, 0.85 - 0.05 * ((fc - 28.0) / 7.0)));
  const c = a / beta1;

  const eps_c = 0.003;
  const eps_t = eps_c * (d - c) / Math.max(1, c);
  const isTensionControlled = eps_t >= 0.005;
  const phi = isTensionControlled ? 0.90 : Math.max(0.65, 0.65 + (eps_t - 0.002) * (0.25 / 0.003));
  const Mn = (Ast * fy * (d - a / 2.0)) * 1e-6;
  const phiMn = phi * Mn;
  const utilization = (Mu / Math.max(1, phiMn)) * 100.0;
  const isSafe = utilization <= 100.0;

  // Background
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, w, h);

  // Layout: 3 Columns
  // Col 1: Concrete Section (w: 30%)
  // Col 2: Strain Diagram (w: 30%)
  // Col 3: Whitney Stress Block & Force Couple (w: 35%)
  const topY = 65;
  const botY = h - 60;
  const viewH = botY - topY;

  // Section scale
  const scale = viewH / depthH;
  const secW = b * scale;
  const secH = depthH * scale;

  // -------------------------------------------------------------
  // COLUMN 1: Cross-Section b x h
  // -------------------------------------------------------------
  const secX = 45;
  const secY = topY;

  // Concrete fill with subtle grid
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(secX, secY, secW, secH);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.strokeRect(secX, secY, secW, secH);

  // Stirrup / Tie bar (greenish outline)
  const stirrupPad = (cover - 10) * scale;
  ctx.strokeStyle = '#059669';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(secX + stirrupPad, secY + stirrupPad, secW - 2 * stirrupPad, secH - 2 * stirrupPad);

  // Neutral axis dashed line across concrete section
  const naY = secY + c * scale;
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(secX - 10, naY);
  ctx.lineTo(secX + secW + 10, naY);
  ctx.stroke();
  ctx.restore();

  ctx.font = 'bold 9px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(`N.A. (c = ${c.toFixed(0)}mm)`, secX + secW + 12, naY + 3);

  // Compression Zone hatched fill
  ctx.fillStyle = 'rgba(239, 68, 68, 0.15)';
  ctx.fillRect(secX, secY, secW, c * scale);

  // Rebar Tension Bars
  const rebarY = secY + d * scale;
  const barSpacing = (secW - 2 * cover * scale) / Math.max(1, nBars - 1);
  ctx.fillStyle = '#38bdf8';
  for (let i = 0; i < nBars; i++) {
    const rx = secX + cover * scale + i * barSpacing;
    ctx.beginPath();
    ctx.arc(rx, rebarY, (dBar / 2) * scale * 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0284c7';
    ctx.stroke();
  }

  // Dimension labels
  ctx.font = '9px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`b = ${b.toFixed(0)}mm`, secX + secW * 0.3, secY - 8);
  ctx.fillText(`h = ${depthH.toFixed(0)}mm`, secX - 35, secY + secH * 0.5);
  ctx.fillText(`${nBars}-Ø${dBar.toFixed(0)} (As=${Ast.toFixed(0)}mm²)`, secX, secY + secH + 20);

  // -------------------------------------------------------------
  // COLUMN 2: Strain Diagram ε
  // -------------------------------------------------------------
  const strainX = secX + secW + 130;
  const zeroStrainX = strainX + 45;

  // Zero axis
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(zeroStrainX, secY);
  ctx.lineTo(zeroStrainX, secY + secH);
  ctx.stroke();

  // Strain Profile line
  const epsTopPx = 45; // corresponds to 0.003
  const epsBotPx = epsTopPx * (eps_t / eps_c);
  ctx.strokeStyle = '#a855f7';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(zeroStrainX - epsTopPx, secY);
  ctx.lineTo(zeroStrainX + Math.min(80, epsBotPx), rebarY);
  ctx.stroke();

  // Strain values
  ctx.font = 'bold 9px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#f43f5e';
  ctx.fillText(`ε_c = 0.003`, zeroStrainX - epsTopPx - 65, secY + 10);
  ctx.fillStyle = '#10b981';
  ctx.fillText(`ε_t = ${eps_t.toFixed(4)}`, zeroStrainX + Math.min(80, epsBotPx) + 8, rebarY + 4);

  ctx.fillStyle = '#94a3b8';
  ctx.fillText('STRAIN PROFILE', strainX - 10, secY - 8);

  // -------------------------------------------------------------
  // COLUMN 3: Whitney Equivalent Stress Block (0.85 f'c) & Forces
  // -------------------------------------------------------------
  const stressX = zeroStrainX + 130;
  const zeroStressX = stressX + 50;
  const aPx = a * scale;

  // Zero stress line
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(zeroStressX, secY);
  ctx.lineTo(zeroStressX, secY + secH);
  ctx.stroke();

  // Whitney Stress Block (Depth a)
  const stressBlockW = 55;
  ctx.fillStyle = 'rgba(249, 115, 22, 0.4)';
  ctx.fillRect(zeroStressX - stressBlockW, secY, stressBlockW, aPx);
  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 2;
  ctx.strokeRect(zeroStressX - stressBlockW, secY, stressBlockW, aPx);

  // Resultant Compressive Force Arrow Cc (at a/2)
  const ccY = secY + aPx / 2.0;
  ctx.strokeStyle = '#f43f5e';
  ctx.fillStyle = '#f43f5e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(zeroStressX + 35, ccY);
  ctx.lineTo(zeroStressX - 10, ccY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(zeroStressX - 10, ccY);
  ctx.lineTo(zeroStressX - 4, ccY - 4);
  ctx.lineTo(zeroStressX - 4, ccY + 4);
  ctx.fill();

  ctx.font = 'bold 9px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#f43f5e';
  ctx.fillText(`Cc = 0.85 f'c b a`, zeroStressX + 42, ccY + 3);

  // Resultant Tensile Force Arrow Ts (at d)
  ctx.strokeStyle = '#06b6d4';
  ctx.fillStyle = '#06b6d4';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(zeroStressX - 10, rebarY);
  ctx.lineTo(zeroStressX + 35, rebarY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(zeroStressX + 35, rebarY);
  ctx.lineTo(zeroStressX + 29, rebarY - 4);
  ctx.lineTo(zeroStressX + 29, rebarY + 4);
  ctx.fill();

  ctx.fillStyle = '#06b6d4';
  ctx.fillText(`Ts = Ast fy`, zeroStressX + 42, rebarY + 3);

  // Lever Arm jd
  ctx.strokeStyle = '#94a3b8';
  ctx.setLineDash([2, 2]);
  ctx.beginPath();
  ctx.moveTo(zeroStressX + 25, ccY);
  ctx.lineTo(zeroStressX + 25, rebarY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillText(`(d - a/2) = ${(d - a/2).toFixed(0)}mm`, zeroStressX + 30, (ccY + rebarY) / 2);

  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`WHITNEY STRESS BLOCK (a = ${a.toFixed(1)}mm)`, stressX - 15, secY - 8);

  // Top Telemetry HUD
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(45, 10, w - 90, 34);
  ctx.strokeStyle = isSafe ? '#10b981' : '#f43f5e';
  ctx.strokeRect(45, 10, w - 90, 34);

  ctx.font = 'bold 10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#10b981';
  ctx.fillText(`φMn = ${phiMn.toFixed(1)} kNm (φ = ${phi.toFixed(2)})`, 60, 31);
  ctx.fillStyle = '#06b6d4';
  ctx.fillText(`Mu = ${Mu.toFixed(1)} kNm`, 260, 31);
  ctx.fillStyle = isSafe ? '#10b981' : '#f43f5e';
  ctx.fillText(`UTILIZATION = ${utilization.toFixed(1)}% (${isSafe ? 'ADEQUATE' : 'OVERLOAD'})`, 420, 31);
  ctx.fillStyle = isTensionControlled ? '#10b981' : '#f59e0b';
  ctx.fillText(isTensionControlled ? 'DUCTILE FAILURE (Tension-controlled)' : 'BRITTLE / TRANSITION', w - 340, 31);
}


export interface ColumnBucklingParams {
  lengthL: number;
  axialLoadP: number;
  kFactor: number;
  elasticModulusE: number;
  momentOfInertiaIy: number;
  imperfectionDelta0: number;
  timeSec: number;
}

export function renderColumnBuckling(
  rc: RenderContext,
  p: ColumnBucklingParams
) {
  const { ctx, w, h } = rc;
  ctx.clearRect(0, 0, w, h);

  // Background
  ctx.fillStyle = '#060b14';
  ctx.fillRect(0, 0, w, h);

  // Split layout
  const splitX = Math.floor(w * 0.46);

  // Calculations
  const E_Pa = p.elasticModulusE * 1e9;
  const I_m4 = p.momentOfInertiaIy * 1e-6;
  const KL = p.kFactor * p.lengthL;
  const Pcr_N = (Math.PI * Math.PI * E_Pa * I_m4) / (KL * KL);
  const Pcr_kN = Pcr_N / 1000;
  const P_kN = p.axialLoadP;
  const loadRatio = Math.min(1.25, P_kN / Math.max(1, Pcr_kN));
  const isBuckled = loadRatio >= 1.0;

  // P-Delta amplification factor
  const pDeltaAmp = loadRatio < 0.98 ? 1 / (1 - loadRatio) : 50;
  const maxLateralMm = Math.min(180, p.imperfectionDelta0 * pDeltaAmp);

  // --- LEFT PANE: Physical Column Elevation & Buckled Shape ---
  const leftW = splitX - 20;
  const colX = 15 + leftW * 0.5;
  const colTopY = 70;
  const colBotY = h - 60;
  const colSpanPx = colBotY - colTopY;

  // Grid
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.4)';
  ctx.lineWidth = 1;
  for (let x = 10; x < splitX - 10; x += 25) {
    ctx.beginPath(); ctx.moveTo(x, 40); ctx.lineTo(x, h - 20); ctx.stroke();
  }

  // Undeflected Plumb Line
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.5)';
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(colX, colTopY); ctx.lineTo(colX, colBotY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Lateral breathing animation
  const breathe = Math.sin(p.timeSec * 3.5) * 4;
  const dynamicLateralMm = maxLateralMm + (isBuckled ? breathe : breathe * 0.3);
  const mmToPx = Math.min(1.2, (leftW * 0.35) / Math.max(10, maxLateralMm));

  // Buckled Column Member Line
  ctx.strokeStyle = isBuckled ? '#f43f5e' : '#06b6d4';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  const numSteps = 60;
  for (let s = 0; s <= numSteps; s++) {
    const frac = s / numSteps;
    const y = colTopY + frac * colSpanPx;
    // Buckling mode shape according to K factor
    let shape = Math.sin(frac * Math.PI);
    if (p.kFactor <= 0.6) shape = 0.5 * (1 - Math.cos(2 * Math.PI * frac)); // Fixed-Fixed
    else if (p.kFactor >= 1.8) shape = 1 - Math.cos(0.5 * Math.PI * frac); // Cantilever
    const latPx = shape * dynamicLateralMm * mmToPx;
    const x = colX + latPx;
    if (s === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Wide-Flange Flange Edges (Visual Thickness)
  ctx.strokeStyle = isBuckled ? 'rgba(244, 63, 94, 0.4)' : 'rgba(6, 182, 212, 0.35)';
  ctx.lineWidth = 1.2;
  for (let side of [-6, 6]) {
    ctx.beginPath();
    for (let s = 0; s <= numSteps; s++) {
      const frac = s / numSteps;
      const y = colTopY + frac * colSpanPx;
      let shape = Math.sin(frac * Math.PI);
      if (p.kFactor <= 0.6) shape = 0.5 * (1 - Math.cos(2 * Math.PI * frac));
      else if (p.kFactor >= 1.8) shape = 1 - Math.cos(0.5 * Math.PI * frac);
      const latPx = shape * dynamicLateralMm * mmToPx;
      const x = colX + latPx + side;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Top Boundary Pin / Roller Hinge
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(colX, colTopY, 6, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Bottom Base Support Plate
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(colX - 18, colBotY); ctx.lineTo(colX + 18, colBotY);
  ctx.lineTo(colX + 12, colBotY + 12); ctx.lineTo(colX - 12, colBotY + 12);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Axial Force Vector Arrow (Rose #f43f5e)
  ctx.strokeStyle = '#f43f5e';
  ctx.fillStyle = '#f43f5e';
  ctx.lineWidth = 2.8;
  const arrowLen = Math.min(45, 15 + loadRatio * 25);
  ctx.beginPath();
  ctx.moveTo(colX, colTopY - arrowLen);
  ctx.lineTo(colX, colTopY - 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(colX, colTopY - 4);
  ctx.lineTo(colX - 6, colTopY - 14);
  ctx.lineTo(colX + 6, colTopY - 14);
  ctx.closePath();
  ctx.fill();

  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#f43f5e';
  ctx.fillText(`P = ${P_kN.toFixed(0)} kN`, colX + 14, colTopY - 18);

  // Lateral Deflection Readout at Mid-Height
  ctx.font = '10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#06b6d4';
  const midY = (colTopY + colBotY) * 0.5;
  ctx.fillText(`Δ_max = ${dynamicLateralMm.toFixed(1)} mm`, colX + (dynamicLateralMm * mmToPx) + 12, midY + 4);

  // Boundary condition note
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`K = ${p.kFactor.toFixed(2)} | L = ${p.lengthL.toFixed(1)}m | KL = ${KL.toFixed(1)}m`, 20, colBotY + 28);

  // --- RIGHT PANE: AISC 360-16 Column Strength Curve ---
  const plotLeft = splitX + 35;
  const plotRight = w - 25;
  const plotTop = 75;
  const plotBot = h - 60;
  const plotW = plotRight - plotLeft;
  const plotH = plotBot - plotTop;

  // Plot Panel
  ctx.fillStyle = '#020617';
  ctx.fillRect(plotLeft - 15, plotTop - 25, plotW + 30, plotH + 45);
  ctx.strokeStyle = '#1e293b';
  ctx.strokeRect(plotLeft - 15, plotTop - 25, plotW + 30, plotH + 45);

  ctx.font = 'bold 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#f59e0b';
  ctx.fillText('AISC 360-16 COLUMN STRENGTH CURVE (F_cr vs SLENDERNESS λ)', plotLeft, plotTop - 10);

  // Axes
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.7)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(plotLeft, plotTop); ctx.lineTo(plotLeft, plotBot);
  ctx.lineTo(plotRight, plotBot);
  ctx.stroke();

  ctx.font = '10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('SLENDERNESS RATIO λ = KL / r', plotLeft + plotW * 0.35, plotBot + 18);

  // AISC Curve: F_y = 350 MPa, λ_c = 4.71 * sqrt(E/Fy) ≈ 112.7
  const Fy = 350;
  const lamTrans = 112.7;
  const maxLam = 200;

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let s = 0; s <= 50; s++) {
    const lam = (s / 50) * maxLam;
    let Fcr = 0;
    const Fe = (Math.PI * Math.PI * 200000) / Math.max(1, lam * lam);
    if (lam <= lamTrans) {
      Fcr = Math.pow(0.658, Fy / Math.max(1, Fe)) * Fy;
    } else {
      Fcr = 0.877 * Fe;
    }
    const x = plotLeft + (lam / maxLam) * plotW;
    const y = plotBot - (Fcr / Fy) * (plotH * 0.9);
    if (s === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Active Operating Slenderness on Plot
  const ry_cm = Math.sqrt(p.momentOfInertiaIy / 1.71); // Radius of gyration for W14x90 (A = 0.0171 m^2)
  const lambdaActual = Math.min(maxLam, (KL * 100) / Math.max(1, ry_cm));
  const FeAct = (Math.PI * Math.PI * 200000) / Math.max(1, lambdaActual * lambdaActual);
  const FcrAct = lambdaActual <= lamTrans ? Math.pow(0.658, Fy / FeAct) * Fy : 0.877 * FeAct;

  const actX = plotLeft + (lambdaActual / maxLam) * plotW;
  const actY = plotBot - (FcrAct / Fy) * (plotH * 0.9);

  if (isBuckled) {
    drawFaultPulseRing(ctx, actX, actY, 18, rc.t, '#f43f5e');
  }
  ctx.fillStyle = isBuckled ? '#f43f5e' : '#10b981';
  ctx.beginPath();
  ctx.arc(actX, actY, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Inelastic vs Elastic Division Line
  const divX = plotLeft + (lamTrans / maxLam) * plotW;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
  ctx.setLineDash([2, 2]);
  ctx.beginPath();
  ctx.moveTo(divX, plotTop); ctx.lineTo(divX, plotBot);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillText('INELASTIC', plotLeft + 20, plotTop + 20);
  ctx.fillText('ELASTIC EULER', divX + 15, plotTop + 20);

  // Top Telemetry HUD
  ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
  ctx.fillRect(20, 10, w - 40, 34);
  ctx.strokeStyle = isBuckled ? '#f43f5e' : '#10b981';
  ctx.strokeRect(20, 10, w - 40, 34);

  ctx.font = 'bold 10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#06b6d4';
  ctx.fillText(`P_cr = ${Pcr_kN.toFixed(0)} kN`, 35, 31);
  ctx.fillStyle = '#f43f5e';
  ctx.fillText(`P = ${P_kN.toFixed(0)} kN (${(loadRatio * 100).toFixed(1)}%)`, 185, 31);
  ctx.fillStyle = '#10b981';
  ctx.fillText(`P-Δ AMP: ${pDeltaAmp.toFixed(2)}x`, 365, 31);
  ctx.fillStyle = isBuckled ? '#f43f5e' : '#10b981';
  ctx.fillText(isBuckled ? 'CRITICAL BUCKLING FAILURE (P ≥ Pcr)' : 'STABLE COMPRESSIVE EQUILIBRIUM (PASS)', w - 380, 31);
}

// ---------------------------------------------------------------------------
// 7. OPEN-CHANNEL HYDRAULICS & HYDRAULIC JUMP RENDERER (USBR / Manning)
// ---------------------------------------------------------------------------
export function renderOpenChannel(
  rc: RenderContext,
  p: {
    dischargeQ: number;
    channelWidthB: number;
    flowDepthY1: number;
    bedSlopeS0: number;
    manningN: number;
  }
) {
  const { ctx, w, h, t } = rc;
  const g = 9.80665;
  const Q = Math.max(0.1, p.dischargeQ);
  const b = Math.max(0.2, p.channelWidthB);
  const y1 = Math.max(0.05, p.flowDepthY1);
  const S0 = Math.max(0.0001, p.bedSlopeS0);
  const n = Math.max(0.005, p.manningN);

  const q = Q / b;
  const V1 = q / y1;
  const Fr1 = V1 / Math.sqrt(g * y1);
  const yCrit = Math.pow((q * q) / g, 1 / 3);
  const E1 = y1 + (V1 * V1) / (2 * g);
  const isJump = Fr1 > 1.02;
  const y2 = isJump ? (y1 / 2) * (Math.sqrt(1 + 8 * Fr1 * Fr1) - 1) : y1;
  const E2 = y2 + Math.pow(q / y2, 2) / (2 * g);
  const deltaE = Math.max(0, E1 - E2);

  // Left Panel: Longitudinal Channel Profile & Hydraulic Jump
  const leftW = w * 0.56;
  const chLeft = 36;
  const chRight = leftW - 20;
  const chW = chRight - chLeft;
  const bedBaseY = h - 42;
  const maxDepthVis = Math.max(yCrit * 1.8, y2 * 1.25, y1 * 1.4, 1.5);
  const yScale = (h - 125) / maxDepthVis;

  // Channel Bed
  const slopeDrop = Math.min(28, S0 * 1400);
  const bedY1 = bedBaseY - slopeDrop;
  const bedY2 = bedBaseY;
  const bedAt = (frac: number) => bedY1 + (bedY2 - bedY1) * frac;

  // Water Surface Profile
  const jumpStart = 0.36;
  const jumpEnd = isJump ? 0.54 : 0.36;
  ctx.beginPath();
  ctx.moveTo(chLeft, bedAt(0));
  ctx.lineTo(chLeft, bedAt(0) - y1 * yScale);
  ctx.lineTo(chLeft + chW * jumpStart, bedAt(jumpStart) - y1 * yScale);
  if (isJump) {
    const midFrac = 0.5 * (jumpStart + jumpEnd);
    const wave = Math.sin(t * 7) * 3;
    ctx.bezierCurveTo(
      chLeft + chW * (jumpStart + 0.06), bedAt(midFrac) - y1 * yScale + wave,
      chLeft + chW * (jumpEnd - 0.06), bedAt(midFrac) - y2 * yScale - wave,
      chLeft + chW * jumpEnd, bedAt(jumpEnd) - y2 * yScale
    );
  }
  ctx.lineTo(chRight, bedAt(1) - y2 * yScale);
  ctx.lineTo(chRight, bedAt(1));
  ctx.closePath();

  const waterGrad = ctx.createLinearGradient(0, bedBaseY - y2 * yScale, 0, bedBaseY);
  waterGrad.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
  waterGrad.addColorStop(1, 'rgba(14, 116, 144, 0.72)');
  ctx.fillStyle = waterGrad;
  ctx.fill();

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(chLeft, bedAt(0) - y1 * yScale);
  ctx.lineTo(chLeft + chW * jumpStart, bedAt(jumpStart) - y1 * yScale);
  if (isJump) {
    const midFrac = 0.5 * (jumpStart + jumpEnd);
    ctx.bezierCurveTo(
      chLeft + chW * (jumpStart + 0.06), bedAt(midFrac) - y1 * yScale,
      chLeft + chW * (jumpEnd - 0.06), bedAt(midFrac) - y2 * yScale,
      chLeft + chW * jumpEnd, bedAt(jumpEnd) - y2 * yScale
    );
  }
  ctx.lineTo(chRight, bedAt(1) - y2 * yScale);
  ctx.stroke();

  // Animated Flow Particles (velocity-coupled: V1 upstream, V2 downstream + jump roller eddies)
  const V2 = q / y2;
  ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
  for (let i = 0; i < 14; i++) {
    const speedAvg = 0.05 * (0.5 * (V1 + V2));
    const frac = ((i / 14) + t * Math.min(0.45, speedAvg)) % 1;
    const px = chLeft + chW * frac;
    const localDepth = frac < jumpStart ? y1 : frac > jumpEnd ? y2 : y1 + ((frac - jumpStart) / Math.max(0.01, jumpEnd - jumpStart)) * (y2 - y1);
    const py = bedAt(frac) - localDepth * yScale * (0.25 + ((i * 37) % 60) / 100);
    ctx.beginPath();
    ctx.arc(px, py, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (isJump) {
    // Turbulent hydraulic jump roller eddies
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
    ctx.lineWidth = 1.4;
    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const rx = chLeft + chW * (jumpStart + 0.05 + rIdx * 0.045);
      const ry = bedAt(jumpStart + 0.09) - (0.5 * (y1 + y2)) * yScale * 0.72;
      const startAng = t * 7 + rIdx * 2.1;
      ctx.beginPath();
      ctx.arc(rx, ry, 7 + rIdx * 2, startAng, startAng + Math.PI * 1.35);
      ctx.stroke();
    }
  }

  // Critical Depth Dashed Reference Line
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(chLeft, bedAt(0) - yCrit * yScale);
  ctx.lineTo(chRight, bedAt(1) - yCrit * yScale);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#f59e0b';
  ctx.font = '10px "IBM Plex Mono", monospace';
  ctx.fillText(`y_c = ${yCrit.toFixed(2)}m`, chLeft + 8, bedAt(0) - yCrit * yScale - 5);

  // Concrete Channel Bed Hatch
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(chLeft, bedY1);
  ctx.lineTo(chRight, bedY2);
  ctx.stroke();

  // Depth Callouts
  ctx.fillStyle = '#22d3ee';
  ctx.fillText(`y₁=${y1.toFixed(2)}m (Fr₁=${Fr1.toFixed(2)})`, chLeft + 10, bedAt(0.15) - y1 * yScale - 8);
  if (isJump) {
    ctx.fillStyle = '#34d399';
    ctx.fillText(`y₂=${y2.toFixed(2)}m`, chLeft + chW * 0.65, bedAt(0.7) - y2 * yScale - 8);
  }

  // Right Panel: Specific Energy Curve E(y) = y + q^2 / (2gy^2)
  const plotLeft = leftW + 30;
  const plotRight = w - 24;
  const plotW = plotRight - plotLeft;
  const plotTop = 58;
  const plotBot = h - 42;
  const plotH = plotBot - plotTop;
  const eMax = Math.max(E1 * 1.25, yCrit * 3.0, 2.5);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(plotLeft, plotTop);
  ctx.lineTo(plotLeft, plotBot);
  ctx.lineTo(plotRight, plotBot);
  ctx.stroke();

  const mapE = (E: number) => plotLeft + Math.min(1, E / eMax) * plotW;
  const mapY = (y: number) => plotBot - Math.min(1, y / maxDepthVis) * plotH;

  // 45-deg E = y asymptote
  const lim = Math.min(eMax, maxDepthVis);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(mapE(0), mapY(0));
  ctx.lineTo(mapE(lim), mapY(lim));
  ctx.stroke();
  ctx.setLineDash([]);

  // E(y) Curve
  ctx.strokeStyle = '#06b6d4';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  let started = false;
  for (let i = 1; i <= 100; i++) {
    const yy = (i / 100) * maxDepthVis;
    const ee = yy + (q * q) / (2 * g * yy * yy);
    if (ee <= eMax) {
      const px = mapE(ee);
      const py = mapY(yy);
      if (!started) { ctx.moveTo(px, py); started = true; }
      else ctx.lineTo(px, py);
    }
  }
  ctx.stroke();

  // Critical Point & State Points
  const eCrit = 1.5 * yCrit;
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath(); ctx.arc(mapE(eCrit), mapY(yCrit), 4.5, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#f43f5e';
  ctx.beginPath(); ctx.arc(mapE(E1), mapY(y1), 5, 0, Math.PI * 2); ctx.fill();
  if (isJump) {
    ctx.fillStyle = '#10b981';
    ctx.beginPath(); ctx.arc(mapE(E2), mapY(y2), 5, 0, Math.PI * 2); ctx.fill();
  }

  ctx.fillStyle = '#94a3b8';
  ctx.font = '10px "IBM Plex Mono", monospace';
  ctx.fillText('Specific Energy E (m) →', plotLeft + plotW * 0.32, plotBot + 18);
  ctx.fillText('E(y) Curve', plotLeft + 10, plotTop + 14);

  // Top HUD Bar
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(20, 10, w - 40, 32);
  ctx.strokeStyle = isJump ? '#06b6d4' : '#10b981';
  ctx.strokeRect(20, 10, w - 40, 32);
  ctx.font = 'bold 10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(`Fr₁: ${Fr1.toFixed(2)} (${Fr1 > 1.02 ? 'SUPERCRITICAL' : Fr1 < 0.98 ? 'SUBCRITICAL' : 'CRITICAL'})`, 32, 30);
  ctx.fillStyle = '#f59e0b';
  ctx.fillText(`y_c: ${yCrit.toFixed(2)} m`, 270, 30);
  ctx.fillStyle = '#10b981';
  ctx.fillText(`y₂: ${y2.toFixed(2)} m`, 375, 30);
  ctx.fillStyle = '#f43f5e';
  ctx.fillText(`ΔE Loss: ${deltaE.toFixed(3)} m`, w - 165, 30);
}
