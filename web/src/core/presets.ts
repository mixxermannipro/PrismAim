import {
  createDefaultProfile,
  createDefaultSensors,
  hasActiveSensors,
  type CrosshairProfile,
  type CrosshairShapeCategory,
  type GameRule,
  type ProcessInfo,
} from './types';

function basePreset(
  id: string,
  name: string,
  color: string,
  length: number,
  thickness: number,
  gap: number,
  extra: Partial<CrosshairProfile> = {}
): CrosshairProfile {
  return createDefaultProfile({
    id,
    name,
    color,
    lengthX: length,
    lengthY: length,
    thickness,
    gap,
    crossEnabled: true,
    showTopLine: true,
    dotEnabled: false,
    outlineEnabled: false,
    ...extra,
  });
}

export function getPresetProfiles(): CrosshairProfile[] {
  return [
    // Reactive / Sensor Pro Presets (PrismAim Signature)
    basePreset('preset-adaptive-pro', 'Adaptive Pro (Sensoren)', '#00FFFF', 4, 2, 2, {
      roundedCaps: true,
      dotEnabled: true,
      dotSize: 2,
      sensors: createDefaultSensors({
        firingBloomEnabled: true,
        firingBloomStrength: 9,
        firingRecoverySpeed: 7,
        movementSensorEnabled: true,
        movementSpread: 6,
        adsSensorEnabled: true,
        adsBehavior: 'dot-only',
        adaptiveContrastEnabled: true,
        targetLockEnabled: true,
        targetLockColor: '#FF453A',
        hitmarkerEnabled: true,
      }),
    }),
    basePreset('preset-dynamic-spray', 'Dynamic Spray Pro', '#00FFA5', 4, 2, 1, {
      outlineEnabled: true,
      outlineThickness: 1,
      outlineOpacity: 85,
      sensors: createDefaultSensors({
        firingBloomEnabled: true,
        firingBloomStrength: 12,
        firingRecoverySpeed: 6,
        movementSensorEnabled: true,
        movementSpread: 8,
        adaptiveContrastEnabled: true,
        hitmarkerEnabled: true,
      }),
    }),
    basePreset('preset-ads-sniper', 'ADS Sniper Morph', '#FFFFFF', 5, 1, 3, {
      dotEnabled: true,
      dotSize: 2,
      dotColor: '#FF453A',
      outlineEnabled: true,
      outlineThickness: 1,
      outlineOpacity: 80,
      sensors: createDefaultSensors({
        adsSensorEnabled: true,
        adsBehavior: 'dot-only',
        velocitySensorEnabled: true,
        velocitySensitivity: 4,
        adaptiveContrastEnabled: true,
        targetLockEnabled: true,
        targetLockColor: '#FFD60A',
        hitmarkerEnabled: true,
      }),
    }),
    createDefaultProfile({
      id: 'preset-apex-tracking',
      name: 'Apex Tracking Reactive',
      crossEnabled: false,
      color: '#00FFFF',
      opacity: 100,
      circleEnabled: true,
      circleColor: '#FFFFFF',
      circleRadius: 13,
      circleThickness: 1,
      circleOpen: 70,
      circleOpacity: 75,
      dotEnabled: true,
      dotShape: 'round',
      dotSize: 2,
      dotColor: '#00FFFF',
      sensors: createDefaultSensors({
        velocitySensorEnabled: true,
        velocitySensitivity: 6,
        firingBloomEnabled: true,
        firingBloomStrength: 6,
        firingRecoverySpeed: 8,
        adaptiveContrastEnabled: true,
        targetLockEnabled: true,
        targetLockColor: '#30D158',
        hitmarkerEnabled: true,
      }),
    }),
    basePreset('preset-siege-pixel', 'Siege Pixel Peek', '#FFD60A', 3, 2, 2, {
      showTopLine: false,
      roundedCaps: true,
      outlineEnabled: true,
      outlineThickness: 1,
      outlineOpacity: 90,
      sensors: createDefaultSensors({
        adsSensorEnabled: true,
        adsBehavior: 'tighten',
        firingBloomEnabled: true,
        firingBloomStrength: 5,
        firingRecoverySpeed: 8,
        adaptiveContrastEnabled: true,
        hitmarkerEnabled: true,
      }),
    }),

    // Valorant
    basePreset('preset-tenz', 'TenZ (Valorant)', '#00FFFF', 2, 2, 1),
    basePreset('preset-demon1', 'Demon1 (Valorant)', '#FFFFFF', 3, 1, 2, {
      outlineEnabled: true,
      outlineThickness: 1,
      outlineOpacity: 100,
      outlineColor: '#000000',
    }),
    basePreset('preset-aspas', 'aspas (Valorant)', '#FF2A2A', 3, 2, 2, {
      outlineEnabled: true,
      outlineThickness: 1,
      outlineOpacity: 50,
      outlineColor: '#000000',
    }),
    basePreset('preset-valorant-clean', 'Valorant Clean', '#FFFFFF', 3, 1, 1),
    basePreset('preset-valorant-dot', 'Valorant Dot', '#FF3B30', 0, 1, 0, {
      crossEnabled: false,
      dotEnabled: true,
      dotShape: 'round',
      dotSize: 2,
    }),

    // CS2
    basePreset('preset-donk', 'donk (CS2)', '#00FFA5', 1, 2, 0),
    basePreset('preset-zywoo', 'ZywOo (CS2)', '#00FF00', 2, 1, 0),
    basePreset('preset-s1mple-monessy', 's1mple / m0NESY (CS2)', '#00FFFF', 1, 1, 0),
    basePreset('preset-niko', 'NiKo (CS2)', '#00FF91', 1, 1, 0, {
      crossEnabled: false,
      dotEnabled: true,
      dotShape: 'round',
      dotSize: 2,
    }),

    // Fortnite
    basePreset('preset-peterbot', 'Peterbot (Fortnite)', '#00FFFF', 3, 1, 3, {
      dotEnabled: true,
      dotShape: 'round',
      dotSize: 2,
      outlineEnabled: true,
      outlineThickness: 1,
      outlineOpacity: 100,
      outlineColor: '#000000',
    }),
    basePreset('preset-bugha', 'Bugha (Fortnite)', '#00FF00', 4, 2, 3, {
      outlineEnabled: true,
      outlineThickness: 1,
      outlineOpacity: 100,
      outlineColor: '#000000',
    }),
    basePreset('preset-clix', 'Clix (Fortnite)', '#00FF88', 0, 1, 0, {
      crossEnabled: false,
      dotEnabled: true,
      dotShape: 'round',
      dotSize: 3,
      outlineEnabled: true,
      outlineThickness: 1,
      outlineOpacity: 100,
      outlineColor: '#000000',
    }),
    basePreset('preset-fortnite-turbo', 'Fortnite Turbo Dot', '#00FFFF', 1, 1, 0, {
      dotEnabled: true,
      dotShape: 'round',
      dotSize: 2,
      outlineEnabled: true,
      outlineThickness: 1,
      outlineOpacity: 100,
      outlineColor: '#000000',
    }),
    basePreset('preset-fortnite-clean', 'Fortnite Clean Cross', '#7CFC00', 3, 1, 2),

    // Minecraft
    basePreset('preset-minecraft-pvp', 'Minecraft PvP Dot', '#00E676', 0, 1, 0, {
      crossEnabled: false,
      dotEnabled: true,
      dotShape: 'round',
      dotSize: 2,
    }),
    basePreset('preset-minecraft-build', 'Minecraft Builder', '#FFFFFF', 4, 1, 1, {
      showTopLine: false,
    }),

    // Apex & Shotguns
    basePreset('preset-tshape', 'T-Shape Headshot Pro', '#00FFFF', 4, 2, 2, {
      showTopLine: false,
      outlineEnabled: true,
      outlineThickness: 1,
      outlineOpacity: 100,
      outlineColor: '#000000',
    }),
    createDefaultProfile({
      id: 'preset-shotgun-ring',
      name: 'Shotgun Ring + Dot',
      crossEnabled: false,
      color: '#00FF00',
      opacity: 100,
      circleEnabled: true,
      circleColor: '#FFFFFF',
      circleRadius: 14,
      circleThickness: 1,
      circleOpacity: 70,
      dotEnabled: true,
      dotShape: 'round',
      dotSize: 2,
      dotColor: '#00FF00',
      outlineEnabled: true,
      outlineThickness: 1,
      outlineOpacity: 100,
      outlineColor: '#000000',
    }),

    // Allzweck
    basePreset('preset-praezisions-dot', 'Präzisions-Dot', '#FFFFFF', 0, 1, 0, {
      crossEnabled: false,
      dotEnabled: true,
      dotShape: 'round',
      dotSize: 2,
      outlineEnabled: true,
      outlineThickness: 1,
      outlineOpacity: 100,
      outlineColor: '#000000',
    }),
    basePreset('preset-allwetter', 'Allwetter-Kontrast', '#00FFA5', 3, 2, 1, {
      outlineEnabled: true,
      outlineThickness: 1,
      outlineOpacity: 100,
      outlineColor: '#000000',
    }),
    basePreset('preset-headshot-linie', 'Headshot-Linie (T)', '#FFFFFF', 3, 2, 2, {
      showTopLine: false,
      outlineEnabled: true,
      outlineThickness: 1,
      outlineOpacity: 60,
      outlineColor: '#000000',
    }),
    basePreset('preset-neon-blitz', 'Neon Blitz (X)', '#FF2D9B', 4, 2, 1, {
      xForm: true,
      rotation: 45,
      outlineEnabled: true,
      outlineThickness: 1,
      outlineOpacity: 100,
      outlineColor: '#000000',
    }),
    createDefaultProfile({
      id: 'preset-halo-ring',
      name: 'Halo Ring + Dot',
      crossEnabled: false,
      color: '#00FFFF',
      opacity: 100,
      circleEnabled: true,
      circleColor: '#FFFFFF',
      circleRadius: 12,
      circleThickness: 1,
      circleOpacity: 60,
      dotEnabled: true,
      dotShape: 'round',
      dotSize: 2,
      dotColor: '#00FFFF',
    }),
    basePreset('preset-spray-trainer', 'Spray-Trainer', '#FFD60A', 4, 2, 2, {
      dotEnabled: true,
      dotShape: 'round',
      dotSize: 2,
      chevronEnabled: true,
      chevronAngle: 60,
      chevronLength: 6,
      chevronGap: 4,
    }),
    basePreset('preset-schrot-ring', 'Schrot-Ring', '#FF6A5F', 0, 1, 0, {
      crossEnabled: false,
      dotEnabled: true,
      dotShape: 'round',
      dotSize: 2,
      circleEnabled: true,
      circleRadius: 14,
      circleThickness: 1,
      circleOpen: 90,
      circleOpacity: 100,
    }),
  ];
}

export function getPresetById(id: string): CrosshairProfile | undefined {
  return getPresetProfiles().find((p) => p.id === id);
}

export function isPresetId(id: string): boolean {
  return id.startsWith('preset-');
}

export const GAME_GROUP_ORDER = [
  'Sensoren',
  'Valorant',
  'CS2',
  'Fortnite',
  'Minecraft',
  'Apex Legends',
  'Shotguns',
  'Allzweck',
  'Eigene',
];

export const SHAPE_GROUP_ORDER: CrosshairShapeCategory[] = [
  'Dynamisch',
  'Kreuz',
  'Punkt',
  'T-Form',
  'Ring',
  'X-Form',
];

export function gameForPreset(id: string): string {
  if (!isPresetId(id)) return 'Eigene';
  if (
    id === 'preset-adaptive-pro' ||
    id === 'preset-dynamic-spray' ||
    id === 'preset-ads-sniper' ||
    id === 'preset-apex-tracking' ||
    id === 'preset-siege-pixel'
  ) {
    return 'Sensoren';
  }
  if (id.includes('valorant')) return 'Valorant';
  if (id === 'preset-tenz' || id === 'preset-demon1' || id === 'preset-aspas') return 'Valorant';
  if (
    id === 'preset-donk' ||
    id === 'preset-zywoo' ||
    id === 'preset-s1mple-monessy' ||
    id === 'preset-niko'
  ) {
    return 'CS2';
  }
  if (
    id === 'preset-peterbot' ||
    id === 'preset-bugha' ||
    id === 'preset-clix' ||
    id === 'preset-fortnite-turbo' ||
    id === 'preset-fortnite-clean'
  ) {
    return 'Fortnite';
  }
  if (id === 'preset-tshape') return 'Apex Legends';
  if (id === 'preset-shotgun-ring') return 'Shotguns';
  if (id === 'preset-minecraft-pvp' || id === 'preset-minecraft-build') return 'Minecraft';
  if (
    id === 'preset-neon-blitz' ||
    id === 'preset-halo-ring' ||
    id === 'preset-praezisions-dot' ||
    id === 'preset-allwetter' ||
    id === 'preset-headshot-linie' ||
    id === 'preset-spray-trainer' ||
    id === 'preset-schrot-ring'
  ) {
    return 'Allzweck';
  }
  return 'Eigene';
}

export function shapeForProfile(p: CrosshairProfile): CrosshairShapeCategory {
  if (hasActiveSensors(p.sensors)) return 'Dynamisch';
  if (p.circleEnabled) return 'Ring';
  if (p.crossEnabled && p.xForm && p.rotation > 0) return 'X-Form';
  if (p.crossEnabled && !p.showTopLine) return 'T-Form';
  if (!p.crossEnabled && p.dotEnabled) return 'Punkt';
  return 'Kreuz';
}

export function sizeMetricForProfile(p: CrosshairProfile): number {
  let score = 0;
  if (p.crossEnabled)
    score = Math.max(score, (p.gap + Math.max(p.lengthX, p.lengthY)) * 2 + p.thickness);
  if (p.dotEnabled) score = Math.max(score, p.dotSize);
  if (p.circleEnabled) score = Math.max(score, p.circleRadius * 2);
  if (p.outerEnabled) score = Math.max(score, (p.outerGap + p.outerLength) * 2);
  return score;
}

export function profileSummaryLine(p: CrosshairProfile): string {
  const shape = shapeForProfile(p);
  if (!p.crossEnabled && p.circleEnabled) {
    return `Ring Ø ${p.circleRadius * 2} px${p.circleOpen > 0 ? ` · ${p.circleOpen}° offen` : ''}`;
  }
  if (!p.crossEnabled && p.dotEnabled) {
    return `Punkt ${p.dotSize} px · ${p.dotShape === 'round' ? 'Rund' : 'Eckig'}`;
  }
  return `${shape} · ${p.lengthX}×${p.thickness} px · Gap ${p.gap}`;
}

export function validateRulePattern(pattern: string): { valid: boolean; error?: string } {
  const trimmed = pattern.trim();
  if (trimmed.length < 2) {
    return { valid: false, error: 'Mindestens 2 Zeichen erforderlich.' };
  }
  if (trimmed.toLowerCase().startsWith('re:')) {
    const body = trimmed.slice(3).trim();
    if (!body) {
      return { valid: false, error: 'Regulärer Ausdruck nach „re:“ fehlt.' };
    }
    try {
      new RegExp(body, 'i');
      return { valid: true };
    } catch {
      return { valid: false, error: 'Ungültiger regulärer Ausdruck.' };
    }
  }
  const parts = trimmed
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) {
    return { valid: false, error: 'Mindestens ein Suchbegriff erforderlich.' };
  }
  return { valid: true };
}

export function matchesProcessPattern(pattern: string, processName: string): boolean {
  const trimmed = pattern.trim();
  const target = processName.trim();
  if (!trimmed || !target) return false;
  if (trimmed.toLowerCase().startsWith('re:')) {
    try {
      const rx = new RegExp(trimmed.slice(3).trim(), 'i');
      return rx.test(target);
    } catch {
      return false;
    }
  }
  const lower = target.toLowerCase();
  return trimmed
    .split('|')
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean)
    .some((part) => lower.includes(part));
}

export function getDefaultRules(): GameRule[] {
  return [
    {
      id: 'rule-valorant',
      gameName: 'Valorant',
      pattern: 'VALORANT-Win64-Shipping|VALORANT.exe|VALORANT',
      profileId: 'preset-tenz',
      enabled: true,
    },
    {
      id: 'rule-cs2',
      gameName: 'Counter-Strike 2',
      pattern: 'cs2|Counter-Strike 2',
      profileId: 'preset-donk',
      enabled: true,
    },
    {
      id: 'rule-fortnite',
      gameName: 'Fortnite',
      pattern: 'FortniteClient-Win64-Shipping|FortniteLauncher|FortniteGame',
      profileId: 'preset-peterbot',
      enabled: true,
    },
    {
      id: 'rule-minecraft',
      gameName: 'Minecraft',
      pattern: 'Minecraft.Windows|MinecraftLauncher|Minecraft',
      profileId: 'preset-minecraft-pvp',
      enabled: true,
    },
    {
      id: 'rule-apex',
      gameName: 'Apex Legends',
      pattern: 'r5apex',
      profileId: 'preset-apex-tracking',
      enabled: true,
    },
    {
      id: 'rule-ow2',
      gameName: 'Overwatch 2',
      pattern: 'Overwatch',
      profileId: 'preset-adaptive-pro',
      enabled: true,
    },
    {
      id: 'rule-deadlock',
      gameName: 'Deadlock',
      pattern: 'deadlock',
      profileId: 'preset-s1mple-monessy',
      enabled: true,
    },
    {
      id: 'rule-rivals',
      gameName: 'Marvel Rivals',
      pattern: 'MarvelRivals|Marvel-Win64-Shipping',
      profileId: 'preset-niko',
      enabled: true,
    },
    {
      id: 'rule-finals',
      gameName: 'The Finals',
      pattern: 'Discovery.exe|TheFinals',
      profileId: 'preset-dynamic-spray',
      enabled: true,
    },
    {
      id: 'rule-cod',
      gameName: 'Call of Duty',
      pattern: 'cod.exe|CallOfDuty',
      profileId: 'preset-ads-sniper',
      enabled: true,
    },
    {
      id: 'rule-bf2042',
      gameName: 'Battlefield 2042',
      pattern: 'bf2042|Battlefield',
      profileId: 'preset-bugha',
      enabled: true,
    },
    {
      id: 'rule-gfn',
      gameName: 'GeForce NOW (Cloud)',
      pattern: 'GeForceNOW|GeForce NOW',
      profileId: 'preset-tenz',
      enabled: false,
    },
  ];
}

export const SAMPLE_PROCESSES: ProcessInfo[] = [
  {
    pid: 14208,
    name: 'VALORANT-Win64-Shipping.exe',
    exe: 'VALORANT-Win64-Shipping.exe',
    pattern: 'VALORANT-Win64-Shipping',
    cmdline: 'VALORANT-Win64-Shipping.exe -dx11',
  },
  {
    pid: 18944,
    name: 'cs2',
    exe: 'cs2',
    pattern: 'cs2',
    cmdline:
      '/home/user/.steam/steamapps/common/Counter-Strike Global Offensive/game/bin/linuxsteamrt64/cs2',
  },
  {
    pid: 22105,
    name: 'FortniteClient-Win64-Shipping.exe',
    exe: 'FortniteClient-Win64-Shipping.exe',
    pattern: 'FortniteClient-Win64-Shipping',
    cmdline: 'FortniteClient-Win64-Shipping.exe -epicportal',
  },
  {
    pid: 25610,
    name: 'r5apex_dx12.exe',
    exe: 'r5apex_dx12.exe',
    pattern: 'r5apex_dx12',
    cmdline: 'r5apex_dx12.exe -fullscreen',
  },
  {
    pid: 27430,
    name: 'MinecraftLauncher',
    exe: 'MinecraftLauncher',
    pattern: 'MinecraftLauncher',
    cmdline: '/usr/bin/minecraft-launcher',
  },
  {
    pid: 31012,
    name: 'Overwatch.exe',
    exe: 'Overwatch.exe',
    pattern: 'Overwatch',
    cmdline: 'Overwatch.exe',
  },
  {
    pid: 33490,
    name: 'Discovery.exe',
    exe: 'Discovery.exe',
    pattern: 'Discovery.exe',
    cmdline: 'Discovery.exe -dx12',
  },
  {
    pid: 36820,
    name: 'RainbowSix_Vulkan.exe',
    exe: 'RainbowSix_Vulkan.exe',
    pattern: 'RainbowSix_Vulkan',
    cmdline: 'RainbowSix_Vulkan.exe',
  },
];

export function cleanGameName(raw: string): string {
  let name = raw.trim();
  if (!name) return 'Unbekanntes Spiel';
  name = name.replace(/\.exe$/i, '');
  name = name.replace(/-(Win64|Win32)-(Shipping|Debug|Test)$/i, '');
  name = name.replace(/[-_](x64|x86|dx11|dx12|vk|vulkan)$/i, '');
  name = name.replace(/_/g, ' ');
  return name.trim() || 'Unbekanntes Spiel';
}
