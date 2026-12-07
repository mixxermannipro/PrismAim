import { relativeLuminanceFromHex } from './sensors';
import {
  NEUTRAL_SENSOR_FRAME,
  type CrosshairProfile,
  type SensorRenderFrame,
} from './types';

interface Metrics {
  lengthX: number;
  lengthY: number;
  thickness: number;
  gap: number;
  rotation: number;
  dotSize: number;
  dotRound: boolean;
  circleRadius: number;
  circleThickness: number;
  circleOpen: number;
  chevronAngle: number;
  chevronLength: number;
  chevronGap: number;
  outerLength: number;
  outerThickness: number;
  outerGap: number;
}

function scaled(logical: number, dpr: number): number {
  return Math.round(logical * dpr);
}

function scaledThickness(logical: number, dpr: number): number {
  return Math.max(1, Math.round(logical * dpr));
}

function hexToRgba(hex: string, layerOpacity: number, globalOpacity: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  const alpha = Math.max(0, Math.min(1, (layerOpacity / 100) * (globalOpacity / 100)));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
) {
  if (radius <= 0.5 || w <= 0 || h <= 0) {
    ctx.fillRect(x, y, w, h);
    return;
  }
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

function metricsFor(p: CrosshairProfile, dpr: number, frame: SensorRenderFrame): Metrics {
  const ads = p.sensors.adsSensorEnabled ? frame.adsFactor : 0;
  const tightenScale = p.sensors.adsBehavior === 'tighten' ? 1 - ads * 0.35 : 1;
  const baseGap =
    p.sensors.adsBehavior === 'tighten' ? p.gap * (1 - ads * 0.75) : p.gap;
  const effectiveGap = Math.max(0, baseGap + frame.dynamicGapOffset);
  const effectiveOuterGap = Math.max(0, p.outerGap + frame.dynamicGapOffset * 1.15);

  return {
    lengthX: scaled(p.lengthX * tightenScale, dpr),
    lengthY: scaled(p.lengthY * tightenScale, dpr),
    thickness: scaledThickness(p.thickness, dpr),
    gap: scaled(effectiveGap, dpr),
    rotation: p.xForm ? p.rotation : 0,
    dotSize: scaledThickness(p.dotSize, dpr),
    dotRound: p.dotShape === 'round',
    circleRadius: scaledThickness(p.circleRadius + frame.dynamicGapOffset * 0.45, dpr),
    circleThickness: scaledThickness(p.circleThickness, dpr),
    circleOpen: p.circleOpen,
    chevronAngle: p.chevronAngle,
    chevronLength: scaledThickness(p.chevronLength, dpr),
    chevronGap: scaled(p.chevronGap + frame.dynamicGapOffset * 0.6, dpr),
    outerLength: scaledThickness(p.outerLength, dpr),
    outerThickness: scaledThickness(p.outerThickness, dpr),
    outerGap: scaled(effectiveOuterGap, dpr),
  };
}

export function crosshairExtent(p: CrosshairProfile, maxDynamicExtra = 0): number {
  let e = 0;
  const extra = Math.max(0, maxDynamicExtra);
  if (p.crossEnabled) {
    e = Math.max(e, p.gap + extra + Math.max(p.lengthX, p.lengthY) + p.thickness / 2);
  }
  if (p.dotEnabled || (p.sensors.adsSensorEnabled && p.sensors.adsBehavior === 'dot-only')) {
    e = Math.max(e, p.dotSize / 2 + 2);
  }
  if (p.circleEnabled) {
    e = Math.max(e, p.circleRadius + extra * 0.45 + p.circleThickness / 2);
  }
  if (p.chevronEnabled) {
    e = Math.max(e, p.chevronGap + extra * 0.6 + p.chevronLength + p.thickness / 2);
  }
  if (p.outerEnabled) {
    e = Math.max(e, p.outerGap + extra * 1.15 + p.outerLength + p.outerThickness / 2);
  }
  if (p.sensors.hitmarkerEnabled) {
    e = Math.max(e, 16);
  }
  if (p.outlineEnabled || p.sensors.adaptiveContrastEnabled) {
    e += Math.max(1, p.outlineThickness);
  }
  return e + 4;
}

function drawCross(
  ctx: CanvasRenderingContext2D,
  p: CrosshairProfile,
  m: Metrics,
  ox: number,
  oy: number,
  expand: number,
  color: string
) {
  if (!p.crossEnabled || (m.lengthX <= 0 && m.lengthY <= 0)) return;

  const t = m.thickness + 2 * expand;
  const lx = m.lengthX + 2 * expand;
  const ly = m.lengthY + 2 * expand;
  const gap = m.gap;
  const capRadius = p.roundedCaps ? t / 2 : 0;

  const oddCenter = m.thickness % 2 === 1 ? 1 : 0;
  const pivotX = ox + oddCenter * 0.5;
  const pivotY = oy + oddCenter * 0.5;

  ctx.save();
  ctx.fillStyle = color;

  const activeRotation = p.xForm ? p.rotation : 0;
  if (activeRotation !== 0) {
    ctx.translate(pivotX, pivotY);
    ctx.rotate((activeRotation * Math.PI) / 180);
    ctx.translate(-pivotX, -pivotY);
  }

  const horizontalTop = oy - Math.floor(t / 2);
  const verticalLeft = ox - Math.floor(t / 2);

  if (m.lengthX > 0) {
    drawRoundedRect(ctx, ox - gap - m.lengthX - expand, horizontalTop, lx, t, capRadius);
    drawRoundedRect(ctx, ox + oddCenter + gap - expand, horizontalTop, lx, t, capRadius);
  }
  if (m.lengthY > 0) {
    if (p.showTopLine) {
      drawRoundedRect(ctx, verticalLeft, oy - gap - m.lengthY - expand, t, ly, capRadius);
    }
    drawRoundedRect(ctx, verticalLeft, oy + oddCenter + gap - expand, t, ly, capRadius);
  }

  ctx.restore();
}

function drawDot(
  ctx: CanvasRenderingContext2D,
  enabled: boolean,
  m: Metrics,
  ox: number,
  oy: number,
  expand: number,
  color: string
) {
  if (!enabled) return;

  const diameter = m.dotSize + 2 * expand;
  const oddCenter = m.dotSize % 2 === 1 ? 0.5 : 0;

  ctx.save();
  ctx.fillStyle = color;

  if (m.dotRound) {
    ctx.beginPath();
    ctx.arc(ox + oddCenter, oy + oddCenter, diameter / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const left = ox - Math.floor(diameter / 2);
    const top = oy - Math.floor(diameter / 2);
    ctx.fillRect(left, top, diameter, diameter);
  }
  ctx.restore();
}

function drawCircle(
  ctx: CanvasRenderingContext2D,
  p: CrosshairProfile,
  m: Metrics,
  ox: number,
  oy: number,
  expand: number,
  color: string
) {
  if (!p.circleEnabled) return;

  const width = m.circleThickness + 2 * expand;
  const radius = m.circleRadius;
  const oddCenter = m.thickness % 2 === 1 ? 0.5 : 0;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = p.roundedCaps ? 'round' : 'butt';
  ctx.lineJoin = 'round';
  if (p.circleDashed) {
    ctx.setLineDash([Math.max(2, width * 2), Math.max(2, width * 2)]);
  }

  ctx.beginPath();
  if (m.circleOpen > 0) {
    const openRad = (m.circleOpen * Math.PI) / 180;
    const startAngle = -Math.PI / 2 + openRad / 2;
    const endAngle = -Math.PI / 2 + Math.PI * 2 - openRad / 2;
    ctx.arc(ox + oddCenter, oy + oddCenter, radius, startAngle, endAngle, false);
  } else {
    ctx.arc(ox + oddCenter, oy + oddCenter, radius, 0, Math.PI * 2);
  }
  ctx.stroke();
  ctx.restore();
}

function drawChevron(
  ctx: CanvasRenderingContext2D,
  p: CrosshairProfile,
  m: Metrics,
  ox: number,
  oy: number,
  expand: number,
  color: string
) {
  if (!p.chevronEnabled) return;

  const halfAngle = ((m.chevronAngle / 2) * Math.PI) / 180;
  const length = m.chevronLength;
  const oddCenter = m.thickness % 2 === 1 ? 0.5 : 0;
  const apexX = ox + oddCenter;
  const apexY = oy + oddCenter - m.chevronGap - length;
  const leftX = apexX - Math.sin(halfAngle) * length;
  const leftY = apexY + Math.cos(halfAngle) * length;
  const rightX = apexX + Math.sin(halfAngle) * length;
  const rightY = apexY + Math.cos(halfAngle) * length;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = m.thickness + 2 * expand;
  ctx.lineCap = p.roundedCaps ? 'round' : 'square';
  ctx.lineJoin = p.roundedCaps ? 'round' : 'miter';
  ctx.beginPath();
  ctx.moveTo(leftX, leftY);
  ctx.lineTo(apexX, apexY);
  ctx.lineTo(rightX, rightY);
  ctx.stroke();
  ctx.restore();
}

function drawOuter(
  ctx: CanvasRenderingContext2D,
  p: CrosshairProfile,
  m: Metrics,
  ox: number,
  oy: number,
  expand: number,
  color: string
) {
  if (!p.outerEnabled) return;

  const t = m.outerThickness + 2 * expand;
  const length = m.outerLength + 2 * expand;
  const gap = m.outerGap;
  const capRadius = p.roundedCaps ? t / 2 : 0;
  const oddCenter = m.outerThickness % 2 === 1 ? 1 : 0;
  const horizontalTop = oy - Math.floor(t / 2);
  const verticalLeft = ox - Math.floor(t / 2);

  ctx.save();
  ctx.fillStyle = color;
  drawRoundedRect(ctx, ox - gap - m.outerLength - expand, horizontalTop, length, t, capRadius);
  drawRoundedRect(ctx, ox + oddCenter + gap - expand, horizontalTop, length, t, capRadius);
  drawRoundedRect(ctx, verticalLeft, oy - gap - m.outerLength - expand, t, length, capRadius);
  drawRoundedRect(ctx, verticalLeft, oy + oddCenter + gap - expand, t, length, capRadius);
  ctx.restore();
}

function drawHitmarker(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  dpr: number,
  alpha: number
) {
  if (alpha <= 0.01) return;
  const inner = (5 + (1 - alpha) * 3) * dpr;
  const outer = inner + 5.5 * dpr;
  const dirs = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ];

  ctx.save();
  ctx.lineCap = 'round';

  // Crisp dark backing for visibility on light backgrounds
  ctx.strokeStyle = `rgba(0, 0, 0, ${alpha * 0.65})`;
  ctx.lineWidth = Math.max(2, 2.2 * dpr);
  for (const [dx, dy] of dirs) {
    ctx.beginPath();
    ctx.moveTo(ox + 0.5 + dx * inner, oy + 0.5 + dy * inner);
    ctx.lineTo(ox + 0.5 + dx * outer, oy + 0.5 + dy * outer);
    ctx.stroke();
  }

  ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.lineWidth = Math.max(1.2, 1.3 * dpr);
  for (const [dx, dy] of dirs) {
    ctx.beginPath();
    ctx.moveTo(ox + 0.5 + dx * inner, oy + 0.5 + dy * inner);
    ctx.lineTo(ox + 0.5 + dx * outer, oy + 0.5 + dy * outer);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Paint a crosshair directly at (cx, cy) on an existing Canvas 2D context.
 * Ideal for 60fps Arena rendering as well as standalone CrosshairCanvas previews.
 */
export function paintCrosshairAt(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  profile: CrosshairProfile,
  dpr = 1,
  sensorFrame: SensorRenderFrame = NEUTRAL_SENSOR_FRAME
) {
  const ox = Math.round(cx);
  const oy = Math.round(cy);

  const ads = profile.sensors.adsSensorEnabled ? sensorFrame.adsFactor : 0;

  // Compute global and per-layer opacity under ADS behavior
  let globalOpacity = profile.opacity;
  let armsOpacityFactor = 1;
  let forceAdsDot = false;

  if (ads > 0.001) {
    if (profile.sensors.adsBehavior === 'hide') {
      globalOpacity = profile.opacity * (1 - ads);
    } else if (profile.sensors.adsBehavior === 'fade') {
      globalOpacity = profile.opacity * (1 - ads * 0.65);
    } else if (profile.sensors.adsBehavior === 'dot-only') {
      armsOpacityFactor = 1 - ads;
      forceAdsDot = true;
    }
  }

  if (globalOpacity <= 1 && sensorFrame.hitmarkerAlpha <= 0.01) return;

  const m = metricsFor(profile, dpr, sensorFrame);

  // Target-Lock Sensor color shift
  const activeHex =
    profile.sensors.targetLockEnabled && sensorFrame.targetLocked
      ? profile.sensors.targetLockColor
      : profile.color;

  // Adaptive Background Contrast Sensor
  let effectiveOutlineEnabled = profile.outlineEnabled;
  let effectiveOutlineColor = profile.outlineColor;
  let effectiveOutlineOpacity = profile.outlineOpacity;
  let effectiveOutlineThickness = profile.outlineThickness;

  if (profile.sensors.adaptiveContrastEnabled) {
    const fgLum = relativeLuminanceFromHex(activeHex);
    const bgLum = sensorFrame.sceneLuminance;
    const diff = Math.abs(fgLum - bgLum);
    // Boost contrast dynamically when background brightness approaches crosshair brightness
    if (diff < 0.42) {
      const boost = Math.min(1, (0.42 - diff) / 0.34);
      effectiveOutlineEnabled = true;
      effectiveOutlineColor = bgLum > 0.48 ? '#000000' : '#FFFFFF';
      effectiveOutlineOpacity = Math.max(profile.outlineEnabled ? profile.outlineOpacity : 0, Math.round(60 + boost * 40));
      effectiveOutlineThickness = Math.max(1, profile.outlineEnabled ? profile.outlineThickness : 1);
    }
  }

  const armsGlobalOpacity = globalOpacity * armsOpacityFactor;
  const mainColor = hexToRgba(activeHex, 100, armsGlobalOpacity);
  const dotHex =
    profile.sensors.targetLockEnabled && sensorFrame.targetLocked
      ? profile.sensors.targetLockColor
      : profile.dotColor || profile.color;

  const showDot = profile.dotEnabled || forceAdsDot;
  const dotOpacity = profile.dotEnabled
    ? globalOpacity
    : forceAdsDot
      ? globalOpacity * ads
      : 0;
  const dotColor = hexToRgba(dotHex, 100, dotOpacity);

  const circleHex =
    profile.sensors.targetLockEnabled && sensorFrame.targetLocked
      ? profile.sensors.targetLockColor
      : profile.circleColor || profile.color;
  const circleColor = hexToRgba(circleHex, profile.circleOpacity, armsGlobalOpacity);
  const outerColor = hexToRgba(activeHex, profile.outerOpacity, armsGlobalOpacity);

  const armsOutlineColor = hexToRgba(effectiveOutlineColor, effectiveOutlineOpacity, armsGlobalOpacity);
  const dotOutlineColor = hexToRgba(effectiveOutlineColor, effectiveOutlineOpacity, dotOpacity);
  const outlinePx = scaledThickness(effectiveOutlineThickness, dpr);

  if (effectiveOutlineEnabled && outlinePx > 0) {
    if (armsGlobalOpacity > 1) {
      drawOuter(ctx, profile, m, ox, oy, outlinePx, armsOutlineColor);
      drawCross(ctx, profile, m, ox, oy, outlinePx, armsOutlineColor);
      drawChevron(ctx, profile, m, ox, oy, outlinePx, armsOutlineColor);
      drawCircle(ctx, profile, m, ox, oy, outlinePx, armsOutlineColor);
    }
    if (showDot && dotOpacity > 1) {
      drawDot(ctx, true, m, ox, oy, outlinePx, dotOutlineColor);
    }
  }

  if (armsGlobalOpacity > 1) {
    drawOuter(ctx, profile, m, ox, oy, 0, outerColor);
    drawCross(ctx, profile, m, ox, oy, 0, mainColor);
    drawChevron(ctx, profile, m, ox, oy, 0, mainColor);
    drawCircle(ctx, profile, m, ox, oy, 0, circleColor);
  }
  if (showDot && dotOpacity > 1) {
    drawDot(ctx, true, m, ox, oy, 0, dotColor);
  }

  if (profile.sensors.hitmarkerEnabled && sensorFrame.hitmarkerAlpha > 0.01) {
    drawHitmarker(ctx, ox, oy, dpr, sensorFrame.hitmarkerAlpha);
  }
}

export function renderCrosshair(
  canvas: HTMLCanvasElement,
  profile: CrosshairProfile,
  zoom = 1,
  sensorFrame: SensorRenderFrame = NEUTRAL_SENSOR_FRAME,
  reserveDynamicPad = 0
): { logicalSize: number } {
  const baseDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const dpr = Math.max(1, Math.min(4, baseDpr * zoom));
  const half = Math.ceil(crosshairExtent(profile, Math.max(reserveDynamicPad, sensorFrame.dynamicGapOffset)) * dpr) + 2;
  const deviceSize = half * 2 + 1;
  const logicalSize = Math.ceil(deviceSize / baseDpr);

  if (canvas.width !== deviceSize || canvas.height !== deviceSize) {
    canvas.width = deviceSize;
    canvas.height = deviceSize;
    canvas.style.width = `${logicalSize}px`;
    canvas.style.height = `${logicalSize}px`;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return { logicalSize };

  ctx.clearRect(0, 0, deviceSize, deviceSize);
  paintCrosshairAt(ctx, half, half, profile, dpr, sensorFrame);

  return { logicalSize };
}
