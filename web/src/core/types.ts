export type DotShape = 'round' | 'square';

export type CrosshairShapeCategory = 'Kreuz' | 'Punkt' | 'T-Form' | 'X-Form' | 'Ring' | 'Dynamisch';

export type PresetSortMode =
  | 'grouped'
  | 'recommended'
  | 'favorites'
  | 'name'
  | 'shape'
  | 'size';

export type RuleSortMode = 'active' | 'name';

export type AdsBehavior = 'dot-only' | 'tighten' | 'fade' | 'hide';

export interface CrosshairSensors {
  // 1. Firing / Recoil Bloom Sensor (Left-Click / Space)
  firingBloomEnabled: boolean;
  firingBloomStrength: number; // 1..24 px max expansion
  firingRecoverySpeed: number; // 1..10 recovery responsiveness

  // 2. Movement Error Sensor (WASD)
  movementSensorEnabled: boolean;
  movementSpread: number; // 1..20 px

  // 3. Mouse Velocity / Flick Sensor
  velocitySensorEnabled: boolean;
  velocitySensitivity: number; // 1..10

  // 4. ADS / Scope Sensor (Right-Click / Shift)
  adsSensorEnabled: boolean;
  adsBehavior: AdsBehavior;

  // 5. Adaptive Background Contrast Sensor
  adaptiveContrastEnabled: boolean;

  // 6. Target-Lock Color & Hitmarker Sensor
  targetLockEnabled: boolean;
  targetLockColor: string;
  hitmarkerEnabled: boolean;
}

export interface CrosshairProfile {
  id: string;
  name: string;

  // Inner cross
  crossEnabled: boolean;
  showTopLine: boolean; // false => T shape
  xForm: boolean; // rotated cross
  rotation: number; // 0..90 degrees
  lengthX: number; // 0..60
  lengthY: number; // 0..60
  linkedLength: boolean;
  thickness: number; // 1..12
  gap: number; // 0..60
  roundedCaps: boolean;

  // Colour and visibility
  color: string;
  opacity: number; // 10..100 percent

  // Centre dot
  dotEnabled: boolean;
  dotShape: DotShape;
  dotSize: number; // 1..12
  dotColor: string; // "" => inherit color

  // Ring / circle
  circleEnabled: boolean;
  circleRadius: number; // 2..60
  circleThickness: number; // 1..12
  circleDashed: boolean;
  circleOpen: number; // 0..180 degrees omitted at top
  circleOpacity: number; // 0..100
  circleColor: string; // "" => inherit color

  // Chevron
  chevronEnabled: boolean;
  chevronAngle: number; // 20..120
  chevronLength: number; // 2..30
  chevronGap: number; // 0..40

  // Outer lines
  outerEnabled: boolean;
  outerLength: number; // 1..40
  outerThickness: number; // 1..12
  outerGap: number; // 0..60
  outerOpacity: number; // 0..100

  // Outline
  outlineEnabled: boolean;
  outlineThickness: number; // 1..4
  outlineColor: string;
  outlineOpacity: number; // 0..100

  // Placement
  offsetX: number; // -50..50
  offsetY: number; // -50..50
  monitor: string; // "" => primary screen

  // Reactive Sensors
  sensors: CrosshairSensors;
}

export interface SensorRenderFrame {
  dynamicGapOffset: number; // additional px gap from firing + movement + velocity
  adsFactor: number; // 0..1 smooth interpolation into ADS state
  sceneLuminance: number; // 0..1 estimated background brightness behind crosshair
  targetLocked: boolean; // true when aiming over a target
  hitmarkerAlpha: number; // 0..1 decaying hitmarker flash
  velocityPxPerSec: number;
  isFiring: boolean;
  isMoving: boolean;
}

export const NEUTRAL_SENSOR_FRAME: SensorRenderFrame = {
  dynamicGapOffset: 0,
  adsFactor: 0,
  sceneLuminance: 0.12,
  targetLocked: false,
  hitmarkerAlpha: 0,
  velocityPxPerSec: 0,
  isFiring: false,
  isMoving: false,
};

export interface GameRule {
  id: string;
  gameName: string;
  pattern: string;
  profileId: string;
  enabled: boolean;
}

export interface ProcessInfo {
  pid: number;
  name: string;
  exe: string;
  pattern: string;
  cmdline: string;
}

export interface PrismAimConfig {
  profiles: CrosshairProfile[];
  activeProfileId: string;
  favoriteIds: string[];
  rules: GameRule[];
  overlayEnabled: boolean;
  paused: boolean;
  autoMode: boolean;
  hideSettingsOnGameStart: boolean;
  monitorName: string;
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'id-' + Math.random().toString(36).slice(2, 10) + '-' + Date.now().toString(36);
}

export function clamp(value: number, low: number, high: number): number {
  if (!Number.isFinite(value)) return low;
  return Math.max(low, Math.min(high, Math.round(value)));
}

export function normalizeHexColor(value: string, fallback = ''): string {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return fallback;
  const prefixed = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (/^#[0-9a-fA-F]{6}$/.test(prefixed)) {
    return prefixed.toUpperCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(prefixed)) {
    const r = prefixed[1];
    const g = prefixed[2];
    const b = prefixed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

export function createDefaultSensors(overrides: Partial<CrosshairSensors> = {}): CrosshairSensors {
  const behavior: AdsBehavior =
    overrides.adsBehavior === 'tighten' ||
    overrides.adsBehavior === 'fade' ||
    overrides.adsBehavior === 'hide'
      ? overrides.adsBehavior
      : 'dot-only';

  return {
    firingBloomEnabled: overrides.firingBloomEnabled ?? false,
    firingBloomStrength: clamp(overrides.firingBloomStrength ?? 8, 1, 24),
    firingRecoverySpeed: clamp(overrides.firingRecoverySpeed ?? 6, 1, 10),
    movementSensorEnabled: overrides.movementSensorEnabled ?? false,
    movementSpread: clamp(overrides.movementSpread ?? 6, 1, 20),
    velocitySensorEnabled: overrides.velocitySensorEnabled ?? false,
    velocitySensitivity: clamp(overrides.velocitySensitivity ?? 5, 1, 10),
    adsSensorEnabled: overrides.adsSensorEnabled ?? false,
    adsBehavior: behavior,
    adaptiveContrastEnabled: overrides.adaptiveContrastEnabled ?? false,
    targetLockEnabled: overrides.targetLockEnabled ?? false,
    targetLockColor: normalizeHexColor(overrides.targetLockColor ?? '#FF453A', '#FF453A'),
    hitmarkerEnabled: overrides.hitmarkerEnabled ?? true,
  };
}

export function hasActiveSensors(sensors: CrosshairSensors): boolean {
  return (
    sensors.firingBloomEnabled ||
    sensors.movementSensorEnabled ||
    sensors.velocitySensorEnabled ||
    sensors.adsSensorEnabled ||
    sensors.adaptiveContrastEnabled ||
    sensors.targetLockEnabled
  );
}

export function countActiveSensors(sensors: CrosshairSensors): number {
  let count = 0;
  if (sensors.firingBloomEnabled) count++;
  if (sensors.movementSensorEnabled) count++;
  if (sensors.velocitySensorEnabled) count++;
  if (sensors.adsSensorEnabled) count++;
  if (sensors.adaptiveContrastEnabled) count++;
  if (sensors.targetLockEnabled) count++;
  return count;
}

export function createDefaultProfile(overrides: Partial<CrosshairProfile> = {}): CrosshairProfile {
  return normalizeProfile({
    id: generateId(),
    name: 'Neues Crosshair',
    crossEnabled: true,
    showTopLine: true,
    xForm: false,
    rotation: 0,
    lengthX: 4,
    lengthY: 4,
    linkedLength: true,
    thickness: 2,
    gap: 2,
    roundedCaps: false,
    color: '#00FFFF',
    opacity: 100,
    dotEnabled: false,
    dotShape: 'round',
    dotSize: 2,
    dotColor: '',
    circleEnabled: false,
    circleRadius: 14,
    circleThickness: 1,
    circleDashed: false,
    circleOpen: 0,
    circleOpacity: 100,
    circleColor: '',
    chevronEnabled: false,
    chevronAngle: 60,
    chevronLength: 6,
    chevronGap: 4,
    outerEnabled: false,
    outerLength: 8,
    outerThickness: 1,
    outerGap: 10,
    outerOpacity: 100,
    outlineEnabled: false,
    outlineThickness: 1,
    outlineColor: '#000000',
    outlineOpacity: 100,
    offsetX: 0,
    offsetY: 0,
    monitor: '',
    sensors: createDefaultSensors(),
    ...overrides,
  });
}

export function normalizeProfile(raw: Partial<CrosshairProfile>): CrosshairProfile {
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : generateId();
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : 'Unbenannt';
  const dotShape: DotShape = raw.dotShape === 'square' ? 'square' : 'round';

  return {
    id,
    name,
    crossEnabled: raw.crossEnabled ?? true,
    showTopLine: raw.showTopLine ?? true,
    xForm: raw.xForm ?? false,
    rotation: clamp(raw.rotation ?? 0, 0, 90),
    lengthX: clamp(raw.lengthX ?? 4, 0, 60),
    lengthY: clamp(raw.lengthY ?? 4, 0, 60),
    linkedLength: raw.linkedLength ?? true,
    thickness: clamp(raw.thickness ?? 2, 1, 12),
    gap: clamp(raw.gap ?? 2, 0, 60),
    roundedCaps: raw.roundedCaps ?? false,
    color: normalizeHexColor(raw.color ?? '#00FFFF', '#00FFFF'),
    opacity: clamp(raw.opacity ?? 100, 10, 100),
    dotEnabled: raw.dotEnabled ?? false,
    dotShape,
    dotSize: clamp(raw.dotSize ?? 2, 1, 12),
    dotColor: normalizeHexColor(raw.dotColor ?? '', ''),
    circleEnabled: raw.circleEnabled ?? false,
    circleRadius: clamp(raw.circleRadius ?? 14, 2, 60),
    circleThickness: clamp(raw.circleThickness ?? 1, 1, 12),
    circleDashed: raw.circleDashed ?? false,
    circleOpen: clamp(raw.circleOpen ?? 0, 0, 180),
    circleOpacity: clamp(raw.circleOpacity ?? 100, 0, 100),
    circleColor: normalizeHexColor(raw.circleColor ?? '', ''),
    chevronEnabled: raw.chevronEnabled ?? false,
    chevronAngle: clamp(raw.chevronAngle ?? 60, 20, 120),
    chevronLength: clamp(raw.chevronLength ?? 6, 2, 30),
    chevronGap: clamp(raw.chevronGap ?? 4, 0, 40),
    outerEnabled: raw.outerEnabled ?? false,
    outerLength: clamp(raw.outerLength ?? 8, 1, 40),
    outerThickness: clamp(raw.outerThickness ?? 1, 1, 12),
    outerGap: clamp(raw.outerGap ?? 10, 0, 60),
    outerOpacity: clamp(raw.outerOpacity ?? 100, 0, 100),
    outlineEnabled: raw.outlineEnabled ?? false,
    outlineThickness: clamp(raw.outlineThickness ?? 1, 1, 4),
    outlineColor: normalizeHexColor(raw.outlineColor ?? '#000000', '#000000'),
    outlineOpacity: clamp(raw.outlineOpacity ?? 100, 0, 100),
    offsetX: clamp(raw.offsetX ?? 0, -50, 50),
    offsetY: clamp(raw.offsetY ?? 0, -50, 50),
    monitor: typeof raw.monitor === 'string' ? raw.monitor.trim() : '',
    sensors: createDefaultSensors(raw.sensors ?? {}),
  };
}
