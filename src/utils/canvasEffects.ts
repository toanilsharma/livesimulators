/**
 * Shared Phase-1 Visual Polish & "Living Instrument" Canvas Effects.
 * Upgrades all 52 simulators uniformly without altering physics equations or worker math.
 */

/**
 * Critically damped exponential parameter interpolation for smooth 60 FPS visual transitions.
 * Telemetry & Web Worker solvers always use exact instantaneous parameters; only canvas visuals glide.
 */
export function lerpParamsMap(
  display: Record<string, number>,
  target: Record<string, number>,
  dt: number,
  speed = 16
): Record<string, number> {
  const alpha = 1 - Math.exp(-speed * Math.min(0.05, Math.max(0.008, dt)));
  const out: Record<string, number> = {};
  for (const key of Object.keys(target)) {
    const tgt = target[key];
    const cur = display[key];
    if (typeof tgt !== 'number' || Number.isNaN(tgt)) {
      out[key] = tgt;
      continue;
    }
    if (typeof cur !== 'number' || Number.isNaN(cur) || Math.abs(tgt - cur) < 1e-6) {
      out[key] = tgt;
    } else {
      out[key] = cur + (tgt - cur) * alpha;
    }
    display[key] = out[key];
  }
  return out;
}

/**
 * Lightweight Canvas2D Proxy adding subtle oscilloscope phosphor bloom to colored strokes
 * on dark backgrounds without modifying any renderer code.
 */
export function createPhosphorBloomContext(baseCtx: CanvasRenderingContext2D): CanvasRenderingContext2D {
  return new Proxy(baseCtx, {
    get(target, prop) {
      if (prop === 'stroke') {
        return function (...args: unknown[]) {
          const prevBlur = target.shadowBlur;
          const prevColor = target.shadowColor;
          const strokeCol = typeof target.strokeStyle === 'string' ? target.strokeStyle : '';
          // Apply subtle phosphor bloom only to vibrant signal strokes (skip faint grid/rgba borders)
          if (
            target.lineWidth >= 1.5 &&
            strokeCol.startsWith('#') &&
            strokeCol !== '#1e293b' &&
            strokeCol !== '#0f172a' &&
            strokeCol !== '#334155' &&
            strokeCol !== '#475569'
          ) {
            target.shadowColor = strokeCol;
            target.shadowBlur = 7;
          }
          const res = Reflect.apply(target.stroke, target, args);
          target.shadowBlur = prevBlur;
          target.shadowColor = prevColor;
          return res;
        };
      }
      const value = Reflect.get(target, prop, target);
      if (typeof value === 'function') {
        return value.bind(target);
      }
      return value;
    },
    set(target, prop, value) {
      return Reflect.set(target, prop, value, target);
    },
  });
}

/**
 * Composites a pinned "Before" ghost snapshot behind the live simulation for instant visual comparison.
 */
export function drawGhostOverlay(
  ctx: CanvasRenderingContext2D,
  ghostCanvas: HTMLCanvasElement,
  w: number,
  h: number
): void {
  if (ghostCanvas.width < 10 || ghostCanvas.height < 10) return;
  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.drawImage(ghostCanvas, 0, 0, w, h);
  ctx.globalAlpha = 1;

  // Subtle badge indicating Ghost Compare Mode is active
  ctx.font = 'bold 9px "IBM Plex Mono", monospace';
  const badgeText = 'GHOST TRACE PINNED (COMPARE)';
  const tw = ctx.measureText(badgeText).width + 16;
  const bx = Math.max(12, w - tw - 12);
  const by = h - 26;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.strokeStyle = 'rgba(168, 85, 247, 0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(bx, by, tw, 18, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#d8b4fe';
  ctx.fillText(badgeText, bx + 8, by + 12);
  ctx.restore();
}

/**
 * Renders precision dashed crosshairs and a glassmorphic coordinate HUD pill on canvas hover.
 */
export function drawHoverCrosshairHUD(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  probeCoord: { x: number; y: number },
  isProjectorMode: boolean
): void {
  const px = Math.max(0, Math.min(w, probeCoord.x));
  const py = Math.max(0, Math.min(h, probeCoord.y));
  const xPct = ((px / Math.max(1, w)) * 100).toFixed(1);
  const yPct = (((h - py) / Math.max(1, h)) * 100).toFixed(1);

  ctx.save();
  ctx.strokeStyle = isProjectorMode ? 'rgba(2, 132, 199, 0.45)' : 'rgba(34, 211, 238, 0.42)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(px, 0);
  ctx.lineTo(px, h);
  ctx.moveTo(0, py);
  ctx.lineTo(w, py);
  ctx.stroke();
  ctx.setLineDash([]);

  // Center reticle dot
  ctx.fillStyle = isProjectorMode ? '#0284c7' : '#22d3ee';
  ctx.beginPath();
  ctx.arc(px, py, 3, 0, Math.PI * 2);
  ctx.fill();

  // Floating HUD Pill (auto-flips near right/top edges)
  const label = `X ${xPct}%  •  Y ${yPct}%`;
  ctx.font = 'bold 9px "IBM Plex Mono", monospace';
  const boxW = ctx.measureText(label).width + 14;
  const boxH = 20;
  const boxX = px + 12 + boxW > w - 8 ? px - boxW - 10 : px + 12;
  const boxY = py - 26 < 8 ? py + 10 : py - 26;

  ctx.fillStyle = isProjectorMode ? 'rgba(241, 245, 249, 0.94)' : 'rgba(6, 11, 19, 0.9)';
  ctx.strokeStyle = isProjectorMode ? '#0284c7' : 'rgba(34, 211, 238, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isProjectorMode ? '#0369a1' : '#67e8f9';
  ctx.fillText(label, boxX + 7, boxY + 13);
  ctx.restore();
}

/**
 * Phase 2: Convective thermal shimmer waves scaled by normalized heat intensity (0..1).
 */
export function drawThermalShimmer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  t: number,
  intensity: number
): void {
  const clamped = Math.max(0, Math.min(1, intensity));
  if (clamped <= 0.05) return;
  ctx.save();
  ctx.strokeStyle = `rgba(249, 115, 22, ${(0.18 + 0.38 * clamped).toFixed(2)})`;
  ctx.lineWidth = 1.4;
  const count = 4;
  for (let i = 0; i < count; i++) {
    const bx = x + ((i + 0.5) / count) * w;
    ctx.beginPath();
    for (let s = 0; s <= 12; s++) {
      const frac = s / 12;
      const py = y + h - frac * h;
      const px = bx + Math.sin(frac * Math.PI * 3 - t * (4 + clamped * 4) + i * 1.4) * (3 + 4 * clamped);
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Phase 2: Collapsing vapor cavitation micro-bubbles around an impeller eye (NPSHa < NPSHr).
 */
export function drawCavitationBubbles(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  t: number,
  severity: number
): void {
  const clamped = Math.max(0, Math.min(1, severity));
  if (clamped <= 0.02) return;
  ctx.save();
  const bubbleCount = Math.round(6 + clamped * 12);
  for (let i = 0; i < bubbleCount; i++) {
    const phase = (t * (2.5 + clamped * 2.5) + i * 0.37) % 1;
    const angle = i * 2.39996 + t * 1.8;
    const r = radius * (0.25 + phase * 0.75);
    const bx = cx + Math.cos(angle) * r;
    const by = cy + Math.sin(angle) * r;
    const bSize = (1 - phase) * (2.2 + clamped * 2.5);
    ctx.strokeStyle = `rgba(244, 63, 94, ${((1 - phase) * 0.85).toFixed(2)})`;
    ctx.fillStyle = `rgba(251, 113, 133, ${((1 - phase) * 0.35).toFixed(2)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(bx, by, Math.max(0.8, bSize), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Phase 2: Concentric pulse ring for protection trips, rail saturation, or critical limits.
 */
export function drawFaultPulseRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  maxRadius: number,
  t: number,
  color = '#f43f5e'
): void {
  const phase = (t * 1.8) % 1;
  const r = 4 + phase * maxRadius;
  ctx.save();
  ctx.globalAlpha = 1 - phase;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * Phase 2: Animated velocity-proportional vector arrow with traveling pulse dot.
 */
export function drawAnimatedFlowArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  t: number,
  color: string,
  speedScale = 1.0
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 6) return;
  const ang = Math.atan2(dy, dx);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Arrowhead
  const head = 6;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(ang - 0.45), y2 - head * Math.sin(ang - 0.45));
  ctx.lineTo(x2 - head * Math.cos(ang + 0.45), y2 - head * Math.sin(ang + 0.45));
  ctx.closePath();
  ctx.fill();

  // Traveling energy packet
  const pulse = (t * Math.max(0.3, speedScale)) % 1;
  ctx.beginPath();
  ctx.arc(x1 + dx * pulse, y1 + dy * pulse, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Phase 3: Direct-on-canvas drag manipulation mapped cleanly to Simulator ParameterDef bounds.
 * Returns { paramId, value, label } for two-way slider & worker synchronization.
 */
export function mapCanvasDragToParam(
  simType: string,
  x: number,
  y: number,
  w: number,
  h: number,
  parameters: Array<{ id: string; name: string; min: number; max: number; step: number }>,
  currentParams: Record<string, number>
): { paramId: string; value: number; label: string } | null {
  if (!parameters || parameters.length === 0 || w < 20 || h < 20) return null;
  const nx = Math.max(0, Math.min(1, x / w));
  const ny = Math.max(0, Math.min(1, 1 - y / h));

  const snap = (p: { id: string; name: string; min: number; max: number; step: number }, ratio: number) => {
    const raw = p.min + Math.max(0, Math.min(1, ratio)) * (p.max - p.min);
    const stepped = Math.round((raw - p.min) / p.step) * p.step + p.min;
    const clamped = Math.max(p.min, Math.min(p.max, Number(stepped.toFixed(4))));
    return { paramId: p.id, value: clamped, label: p.name };
  };

  if (simType === 'mohr_circle') {
    const pAngle = parameters.find((p) => p.id === 'planeAngleThetaDeg' || p.id === 'theta');
    if (pAngle) {
      const cx = w * 0.3;
      const cy = h * 0.52;
      let deg = (Math.atan2(cy - y, x - cx) * 180) / Math.PI / 2;
      if (deg < 0) deg += 180;
      return snap(pAngle, (deg - pAngle.min) / Math.max(1, pAngle.max - pAngle.min));
    }
  }

  if (simType === 'cmos_inverter') {
    const pVin = parameters.find((p) => p.id === 'vin');
    if (pVin) {
      const vdd = currentParams['vdd'] ?? 3.3;
      const plotRatio = Math.max(0, Math.min(1, (x - w * 0.08) / (w * 0.44)));
      const targetVin = plotRatio * vdd;
      return snap(pVin, (targetVin - pVin.min) / Math.max(0.1, pVin.max - pVin.min));
    }
  }

  if (simType === 'wheatstone_bridge') {
    const pStrain = parameters.find((p) => p.id === 'microstrain');
    if (pStrain && x > w * 0.52) {
      const ratio = Math.max(0, Math.min(1, (x - w * 0.56) / (w * 0.4)));
      return snap(pStrain, ratio);
    }
  }

  if (simType === 'open_channel') {
    const pDepth = parameters.find((p) => p.id === 'flowDepthY1');
    if (pDepth && x < w * 0.55) {
      return snap(pDepth, ny);
    }
  }

  if (simType === 'battery_bms') {
    const pSoc = parameters.find((p) => p.id === 'socPct');
    if (pSoc && x < w * 0.58) {
      const ratio = Math.max(0, Math.min(1, (x - 40) / (w * 0.5)));
      return snap(pSoc, ratio);
    }
  }

  // Universal fallback: drag horizontally to scrub primary physical parameter
  return snap(parameters[0], nx);
}

/**
 * Day Theme Phase 2: Lightweight Daylight Canvas2D Proxy for compact card preview thumbnails.
 * Remaps dark background fills & neon strokes to high-contrast daylight inks without altering fonts or line widths.
 */
export function createDaylightPreviewContext(realCtx: CanvasRenderingContext2D): CanvasRenderingContext2D {
  const colorMap: Record<string, string> = {
    '#00ffff': '#0284c7',
    '#22d3ee': '#0284c7',
    '#38bdf8': '#0369a1',
    '#06b6d4': '#0e7490',
    '#10b981': '#047857',
    '#34d399': '#059669',
    '#4ade80': '#15803d',
    '#f59e0b': '#b45309',
    '#fbbf24': '#b45309',
    '#facc15': '#a16207',
    '#ef4444': '#b91c1c',
    '#f43f5e': '#be123c',
    '#a855f7': '#6d28d9',
    '#c084fc': '#7c3aed',
    '#d8b4fe': '#6d28d9',
    '#ffffff': '#0f172a',
    '#f8fafc': '#0f172a',
    '#f1f5f9': '#1e293b',
    '#e2e8f0': '#1e293b',
    '#cbd5e1': '#334155',
    '#94a3b8': '#475569',
    '#0f172a': '#f1f5f9',
    '#0b1120': '#f1f5f9',
    '#090e17': '#f1f5f9',
    '#060b14': '#f8fafc',
    '#060b13': '#f8fafc',
    '#060a12': '#f8fafc',
    '#050914': '#f8fafc',
    '#050811': '#f8fafc',
    'rgba(15, 23, 42, 0.85)': 'rgba(241, 245, 249, 0.94)',
  };

  const transformColor = (c: unknown) => {
    if (typeof c !== 'string') return c;
    const lower = c.trim().toLowerCase();
    return colorMap[lower] || c;
  };

  return new Proxy(realCtx, {
    get(target, prop) {
      const val = Reflect.get(target, prop, target);
      if (typeof val === 'function') {
        return (...args: unknown[]) => val.apply(target, args);
      }
      return val;
    },
    set(target, prop, val) {
      if (prop === 'strokeStyle' || prop === 'fillStyle') {
        val = transformColor(val);
      }
      return Reflect.set(target, prop, val, target);
    },
  });
}
