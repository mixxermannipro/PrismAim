import { createDefaultProfile, normalizeHexColor, normalizeProfile, type CrosshairProfile } from './types';

// Official Valorant color index table
const VALORANT_COLORS: Record<number, string> = {
  0: '#FFFFFF',
  1: '#00FF00',
  2: '#7FFF00',
  3: '#DFFF00',
  4: '#FFFF00',
  5: '#00FFFF',
  6: '#FF00FF',
  7: '#FF0000',
};

function closestValorantColorCode(hex: string): { code: number; customHex?: string } {
  const normalized = normalizeHexColor(hex, '#00FFFF');
  for (const [k, v] of Object.entries(VALORANT_COLORS)) {
    if (v === normalized) return { code: Number(k) };
  }
  return { code: 8, customHex: normalized.slice(1) + 'FF' };
}

/**
 * Export any PrismAim profile to a valid Valorant Crosshair Profile Code
 * (pasteable directly into Valorant Settings -> Crosshair -> Import Profile Code).
 */
export function exportValorantCode(p: CrosshairProfile): string {
  const tokens: string[] = ['0', 'P'];
  const col = closestValorantColorCode(p.color);
  tokens.push('c', String(col.code));
  if (col.code === 8 && col.customHex) {
    tokens.push('u', col.customHex);
  }

  // Outline
  if (!p.outlineEnabled) {
    tokens.push('h', '0');
  } else {
    tokens.push('h', '1');
    tokens.push('t', String(Math.max(1, Math.min(6, p.outlineThickness))));
    tokens.push('o', (p.outlineOpacity / 100).toFixed(3).replace(/0+$/, '').replace(/\.$/, ''));
  }

  // Center dot
  if (p.dotEnabled) {
    tokens.push('d', '1');
    tokens.push('z', String(Math.max(1, Math.min(6, p.dotSize))));
    tokens.push('a', (p.opacity / 100).toFixed(2));
  }

  // T-Shape
  if (p.crossEnabled && !p.showTopLine) {
    tokens.push('m', '1');
  }

  // Inner lines
  if (!p.crossEnabled) {
    tokens.push('0b', '0');
  } else {
    tokens.push('0t', String(Math.max(1, Math.min(10, p.thickness))));
    tokens.push('0l', String(Math.max(0, Math.min(20, p.lengthX))));
    if (!p.linkedLength) {
      tokens.push('0v', String(Math.max(0, Math.min(20, p.lengthY))));
      tokens.push('0g', '1');
    }
    tokens.push('0o', String(Math.max(0, Math.min(20, p.gap))));
    tokens.push('0a', (p.opacity / 100).toFixed(2));
    tokens.push('0f', p.sensors.firingBloomEnabled ? '1' : '0');
    tokens.push('0m', p.sensors.movementSensorEnabled ? '1' : '0');
  }

  // Outer lines
  if (!p.outerEnabled) {
    tokens.push('1b', '0');
  } else {
    tokens.push('1t', String(Math.max(1, Math.min(10, p.outerThickness))));
    tokens.push('1l', String(Math.max(1, Math.min(10, p.outerLength))));
    tokens.push('1o', String(Math.max(0, Math.min(40, p.outerGap))));
    tokens.push('1a', (p.outerOpacity / 100).toFixed(2));
  }

  return tokens.join(';');
}

/**
 * Parse a Valorant Crosshair Share Code (e.g. "0;P;c;5;h;0;0l;2;0o;1;0a;1;1b;0")
 * into a PrismAim CrosshairProfile.
 */
export function parseValorantCode(code: string, name = 'Valorant Import'): CrosshairProfile | null {
  const cleaned = code.trim();
  if (!cleaned.includes(';')) return null;

  const parts = cleaned.split(';').map((s) => s.trim());
  if (parts[0] !== '0') return null;

  // Locate primary section ("P" or start after "0")
  let i = 1;
  const pIndex = parts.indexOf('P');
  if (pIndex >= 0) i = pIndex + 1;

  const map = new Map<string, string>();
  while (i < parts.length - 1) {
    const key = parts[i];
    // Stop if ADS or Sniper section starts
    if (key === 'A' || key === 'S') break;
    const val = parts[i + 1];
    map.set(key, val);
    i += 2;
  }

  if (map.size === 0) return null;

  let color = '#FFFFFF';
  const cCode = Number(map.get('c') ?? 0);
  if (cCode === 8 && map.has('u')) {
    const rawHex = (map.get('u') ?? '').slice(0, 6);
    color = normalizeHexColor(rawHex, '#00FFFF');
  } else if (VALORANT_COLORS[cCode]) {
    color = VALORANT_COLORS[cCode];
  }

  const outlineEnabled = map.get('h') !== '0';
  const outlineThickness = Number(map.get('t') ?? 1);
  const outlineOpacity = Math.round(Number(map.get('o') ?? 0.5) * 100);

  const dotEnabled = map.get('d') === '1';
  const dotSize = Number(map.get('z') ?? 2);

  const crossEnabled = map.get('0b') !== '0';
  const lengthX = Number(map.get('0l') ?? 4);
  const hasSeparateY = map.get('0g') === '1' && map.has('0v');
  const lengthY = hasSeparateY ? Number(map.get('0v')) : lengthX;
  const thickness = Number(map.get('0t') ?? 2);
  const gap = Number(map.get('0o') ?? 2);
  const opacity = Math.round(Number(map.get('0a') ?? 1) * 100);

  const outerEnabled = map.get('1b') !== '0' && (map.has('1l') || map.has('1t') || map.has('1o'));
  const outerLength = Number(map.get('1l') ?? 2);
  const outerThickness = Number(map.get('1t') ?? 2);
  const outerGap = Number(map.get('1o') ?? 10);
  const outerOpacity = Math.round(Number(map.get('1a') ?? 0.35) * 100);

  const firingBloomEnabled = map.get('0f') === '1';
  const movementSensorEnabled = map.get('0m') === '1';

  return createDefaultProfile({
    name,
    color,
    opacity: Math.max(10, opacity),
    crossEnabled,
    showTopLine: map.get('m') !== '1',
    lengthX,
    lengthY,
    linkedLength: !hasSeparateY,
    thickness,
    gap,
    dotEnabled,
    dotSize,
    outlineEnabled,
    outlineThickness,
    outlineOpacity,
    outerEnabled,
    outerLength,
    outerThickness,
    outerGap,
    outerOpacity,
    sensors: {
      firingBloomEnabled,
      firingBloomStrength: 8,
      firingRecoverySpeed: 6,
      movementSensorEnabled,
      movementSpread: 6,
      velocitySensorEnabled: false,
      velocitySensitivity: 5,
      adsSensorEnabled: false,
      adsBehavior: 'dot-only',
      adaptiveContrastEnabled: false,
      targetLockEnabled: false,
      targetLockColor: '#FF453A',
      hitmarkerEnabled: true,
    },
  });
}

/**
 * Compact PrismAim Share Code preserving ALL properties including sensors,
 * ring, chevron, X-rotation, rounded caps, and custom colors.
 */
export function exportPrismAimCode(p: CrosshairProfile): string {
  const payload = JSON.stringify({ ...p, id: undefined });
  const bytes = new TextEncoder().encode(payload);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return 'PA2:' + btoa(binary);
}

export function parseAnyCrosshairCode(
  input: string
): { profile: CrosshairProfile; format: 'PrismAim' | 'Valorant' | 'JSON' } | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // 1. PrismAim PA2 code
  if (trimmed.startsWith('PA2:')) {
    try {
      const b64 = trimmed.slice(4).trim();
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const text = new TextDecoder().decode(bytes);
      const parsed = JSON.parse(text) as Partial<CrosshairProfile>;
      if (parsed && typeof parsed === 'object') {
        return {
          profile: normalizeProfile({ ...parsed, id: undefined }),
          format: 'PrismAim',
        };
      }
    } catch {
      return null;
    }
  }

  // 2. Raw JSON
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as Partial<CrosshairProfile>;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return {
          profile: normalizeProfile({ ...parsed, id: undefined }),
          format: 'JSON',
        };
      }
    } catch {
      return null;
    }
  }

  // 3. Valorant Profile Code
  const valProfile = parseValorantCode(trimmed);
  if (valProfile) {
    return { profile: valProfile, format: 'Valorant' };
  }

  return null;
}
