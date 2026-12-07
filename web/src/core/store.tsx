import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createDefaultProfile,
  createDefaultSensors,
  generateId,
  normalizeProfile,
  type CrosshairProfile,
  type CrosshairSensors,
  type GameRule,
  type PrismAimConfig,
} from './types';
import {
  cleanGameName,
  getDefaultRules,
  getPresetById,
  getPresetProfiles,
  isPresetId,
  SAMPLE_PROCESSES,
} from './presets';
import { parseAnyCrosshairCode } from './shareCodes';
import {
  detectDesktopApp,
  getOverlayStatus,
  hideMainWindow,
  listenOverlayEvent,
  pushOverlayConfig,
  pushOverlayEnabled,
  type OverlayEventMap,
  type OverlayEventName,
  type OverlayReadyPayload,
  type OverlayStatePayload,
} from './overlayBridge';

const STORAGE_KEY = 'prismaim.web.config.v2';
const LEGACY_STORAGE_KEY = 'prismaim.web.config.v1';

/** Einmalig ermitteln: Browser-Dev und Tauri-App verhalten sich unterschiedlich. */
const IS_DESKTOP_APP = detectDesktopApp();

export type PageId = 'crosshairs' | 'designer' | 'arena' | 'games' | 'settings';

interface StoreState {
  config: PrismAimConfig;
  undoStack: CrosshairProfile[];
  redoStack: CrosshairProfile[];
}

function createInitialConfig(): PrismAimConfig {
  const presets = getPresetProfiles();
  return {
    profiles: presets,
    activeProfileId: presets[0].id,
    favoriteIds: ['preset-adaptive-pro', 'preset-tenz', 'preset-donk', 'preset-peterbot'],
    rules: getDefaultRules(),
    overlayEnabled: false,
    paused: false,
    autoMode: false,
    hideSettingsOnGameStart: true,
    monitorName: '',
  };
}

function sanitizeConfig(parsed: Partial<PrismAimConfig>): PrismAimConfig {
  const fallback = createInitialConfig();
  const savedProfiles = Array.isArray(parsed.profiles)
    ? parsed.profiles.map((p) => normalizeProfile(p))
    : [];

  const existingIds = new Set(savedProfiles.map((p) => p.id));
  const mergedProfiles = [...savedProfiles];
  for (const preset of getPresetProfiles()) {
    if (!existingIds.has(preset.id)) {
      mergedProfiles.push(preset);
    }
  }

  const profiles = mergedProfiles.length > 0 ? mergedProfiles : fallback.profiles;
  const activeProfileId = profiles.some((p) => p.id === parsed.activeProfileId)
    ? (parsed.activeProfileId as string)
    : profiles[0].id;

  const validProfileIds = new Set(profiles.map((p) => p.id));
  const favoriteIds = Array.isArray(parsed.favoriteIds)
    ? parsed.favoriteIds.filter((id): id is string => typeof id === 'string' && validProfileIds.has(id))
    : fallback.favoriteIds.filter((id) => validProfileIds.has(id));

  const rules = Array.isArray(parsed.rules)
    ? parsed.rules
        .filter((r): r is GameRule => Boolean(r && typeof r.gameName === 'string' && typeof r.pattern === 'string'))
        .map((r) => ({
          id: typeof r.id === 'string' && r.id.trim() ? r.id : generateId(),
          gameName: r.gameName.trim() || 'Unbekanntes Spiel',
          pattern: r.pattern.trim(),
          profileId: validProfileIds.has(r.profileId) ? r.profileId : activeProfileId,
          enabled: Boolean(r.enabled),
        }))
    : fallback.rules;

  return {
    profiles,
    activeProfileId,
    favoriteIds,
    rules,
    overlayEnabled: Boolean(parsed.overlayEnabled),
    paused: Boolean(parsed.paused),
    autoMode: Boolean(parsed.autoMode),
    hideSettingsOnGameStart: parsed.hideSettingsOnGameStart ?? true,
    monitorName: typeof parsed.monitorName === 'string' ? parsed.monitorName : '',
  };
}

function loadSavedConfig(): PrismAimConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return createInitialConfig();
    const parsed = JSON.parse(raw) as Partial<PrismAimConfig>;
    return sanitizeConfig(parsed);
  } catch {
    return createInitialConfig();
  }
}

interface PrismAimContextValue {
  config: PrismAimConfig;
  activeProfile: CrosshairProfile;
  overlayVisible: boolean;
  statusText: string;
  activeGameRuleId: string | null;
  activeGameName: string;
  monitors: string[];
  version: string;
  shortcutText: string;
  configPath: string;
  /** Läuft die UI in der Tauri-App? */
  isDesktopApp: boolean;
  /** Ist die native Overlay-Engine (Linux-Sidecar) verbunden? */
  overlayAvailable: boolean;
  /** Nutzt das Overlay LayerShell (Wayland)? */
  overlayLayerShell: boolean;
  toastMessage: string | null;
  page: PageId;
  setPage: (page: PageId) => void;
  showToast: (message: string) => void;

  // Undo / Redo for active profile edits
  canUndo: boolean;
  canRedo: boolean;
  undoProfileEdit: () => void;
  redoProfileEdit: () => void;

  // Profile actions
  selectProfile: (id: string) => void;
  toggleFavorite: (id: string) => void;
  isFavorite: (id: string) => boolean;
  isPresetModified: (id: string) => boolean;
  updateActiveProfile: (patch: Partial<CrosshairProfile>) => void;
  updateActiveSensors: (patch: Partial<CrosshairSensors>) => void;
  compareProfileId: string | null;
  setCompareProfileId: (id: string | null) => void;
  resetSinglePreset: (id: string) => void;
  createProfile: (name: string, openDesigner?: boolean) => void;
  duplicateProfile: (id: string) => void;
  deleteProfile: (id: string) => void;
  importProfileJson: (jsonText: string) => boolean;
  importCrosshairCode: (codeText: string, customName?: string) => boolean;
  exportProfileJson: (id: string) => string | null;
  restorePresets: () => void;
  exportFullBackupJson: () => string;
  importFullBackupJson: (jsonText: string) => boolean;
  resetAllConfig: () => void;
  profileName: (id: string) => string;

  // Rule actions
  addRule: (gameName: string, pattern: string, profileId: string) => void;
  updateRule: (id: string, patch: Partial<Omit<GameRule, 'id'>>) => void;
  removeRule: (id: string) => void;
  addRuleFromProcess: (pid: number, profileId: string) => boolean;
  simulateGame: (ruleId: string | null) => void;

  // Overlay & Settings actions
  setOverlayEnabled: (enabled: boolean) => void;
  setPaused: (paused: boolean) => void;
  setAutoMode: (autoMode: boolean) => void;
  setHideSettingsOnGameStart: (hide: boolean) => void;
  setMonitorName: (monitor: string) => void;
  toggleMainActivate: () => void;
  toggleOverlayTest: () => void;
  /** Hauptfenster verstecken (Tauri; F2 holt es systemweit zurück). */
  hideAppWindow: () => void;
}

const PrismAimContext = createContext<PrismAimContextValue | null>(null);

export const PrismAimProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<StoreState>(() => ({
    config: loadSavedConfig(),
    undoStack: [],
    redoStack: [],
  }));
  const [page, setPage] = useState<PageId>('crosshairs');
  const [forceOverlay, setForceOverlay] = useState(false);
  const [activeGameRuleId, setActiveGameRuleId] = useState<string | null>(null);
  const [compareProfileId, setCompareProfileId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const lastUndoPushRef = useRef<number>(0);

  const { config, undoStack, redoStack } = state;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  // -------------------------------------------------------------------------
  // Native Overlay-Engine (Tauri): Verbindung, Events, Config-Sync
  // -------------------------------------------------------------------------
  const [overlayReady, setOverlayReady] = useState<OverlayReadyPayload | null>(null);
  const [overlayAvailable, setOverlayAvailable] = useState(false);
  const [nativeState, setNativeState] = useState<OverlayStatePayload | null>(null);
  const [nativeGame, setNativeGame] = useState<{ running: boolean; name: string } | null>(null);

  // Immer die aktuelle Config für Event-Handler ohne stale closure.
  const configRef = useRef(config);
  configRef.current = config;

  useEffect(() => {
    if (!IS_DESKTOP_APP) return undefined;

    let disposed = false;
    const unlisteners: Array<() => void> = [];

    const register = <K extends OverlayEventName>(
      name: K,
      handler: (payload: OverlayEventMap[K]) => void
    ) => {
      void listenOverlayEvent(name, handler)
        .then((unlisten) => {
          if (disposed) unlisten();
          else unlisteners.push(unlisten);
        })
        .catch(() => {
          // Kein Tauri-Event-System erreichbar (z. B. Browser-Dev).
        });
    };

    const applyReady = (ready: OverlayReadyPayload) => {
      setOverlayReady(ready);
      setOverlayAvailable(true);
      // Web-UI ist die Quelle der Wahrheit: komplette Config zum Sidecar.
      void pushOverlayConfig(configRef.current);
    };

    register('overlay-ready', (ready) => {
      applyReady(ready);
    });

    register('overlay-state', (next) => {
      setNativeState(next);
      // Nur bei echtem Spielstart spiegeln: Dort wählt der Sidecar das
      // Regel-Profil. Manuelle Profilwahl der UI bleibt unangetastet.
      if (next.activeGame) {
        setState((prev) => {
          if (!prev.config.profiles.some((p) => p.id === next.activeProfileId)) return prev;
          if (prev.config.activeProfileId === next.activeProfileId) return prev;
          return {
            config: { ...prev.config, activeProfileId: next.activeProfileId },
            undoStack: [],
            redoStack: [],
          };
        });
      }
    });

    register('overlay-game', (game) => {
      setNativeGame({ running: game.running, name: game.name });
    });

    register('overlay-visibility', (visibility) => {
      setNativeState((prev) =>
        prev ? { ...prev, overlayVisible: visibility.visible } : prev
      );
    });

    // F2 wird komplett vom Backend verarbeitet (Fenster togglen).
    register('overlay-shortcut', () => {});

    register('overlay-error', (error) => {
      showToast(`Overlay: ${error.message || 'Unbekannter Fehler'}`);
    });

    register('overlay-exit', () => {
      setOverlayAvailable(false);
      setNativeState(null);
      setNativeGame(null);
      showToast('Overlay-Engine beendet – App bitte neu starten');
    });

    register('overlay-unavailable', (payload) => {
      setOverlayAvailable(false);
      showToast(
        payload.reason
          ? `Overlay nicht verfügbar: ${payload.reason}`
          : 'Overlay-Engine nicht verfügbar'
      );
    });

    const bootstrap = async () => {
      // Listener hängen bereits; ein evtl. verpasstes ready-Event liefert
      // das Backend jetzt aus seinem Cache.
      const status = await getOverlayStatus();
      if (disposed || !status) return;
      if (status.ready) applyReady(status.ready);
      if (status.lastState) setNativeState(status.lastState);
      if (!status.platformSupported) {
        showToast('Natives Overlay ist nur unter Linux verfügbar');
      } else if (!status.running) {
        showToast('Overlay-Engine konnte nicht gestartet werden');
      }
    };
    void bootstrap();

    return () => {
      disposed = true;
      for (const unlisten of unlisteners) unlisten();
    };
  }, [showToast]);

  // Config-Änderungen gebündelt (250 ms) an den Sidecar schicken.
  useEffect(() => {
    if (!IS_DESKTOP_APP || !overlayAvailable) return undefined;
    const timer = window.setTimeout(() => {
      void pushOverlayConfig(config);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [config, overlayAvailable]);

  // Overlay-Schalter sofort weitergeben (Force-Overlay-Logik liegt im Sidecar).
  useEffect(() => {
    if (!IS_DESKTOP_APP || !overlayAvailable) return;
    void pushOverlayEnabled(config.overlayEnabled);
  }, [config.overlayEnabled, overlayAvailable]);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors in sandboxed iframes
    }
  }, [config]);

  const activeProfile = useMemo(() => {
    return config.profiles.find((p) => p.id === config.activeProfileId) ?? config.profiles[0];
  }, [config.profiles, config.activeProfileId]);

  const activeGameName = useMemo(() => {
    if (!activeGameRuleId) return '';
    return config.rules.find((r) => r.id === activeGameRuleId)?.gameName ?? '';
  }, [activeGameRuleId, config.rules]);

  // Echte Spielerkennung des Sidecars (Tauri) hat Vorrang vor der Simulation.
  const nativeGameName =
    IS_DESKTOP_APP && overlayAvailable
      ? nativeState?.activeGame || (nativeGame?.running ? nativeGame.name : '')
      : '';
  const effectiveGameName = nativeGameName || activeGameName;

  const localOverlayVisible = useMemo(() => {
    const manual = !config.autoMode;
    const gameRunning = activeGameName.length > 0;
    return config.overlayEnabled && !config.paused && (manual || gameRunning || forceOverlay);
  }, [config.overlayEnabled, config.paused, config.autoMode, activeGameName, forceOverlay]);

  // Im Tauri-Modus zählt die tatsächliche Sichtbarkeit des nativen Overlays.
  const overlayVisible =
    IS_DESKTOP_APP && overlayAvailable && nativeState
      ? nativeState.overlayVisible
      : localOverlayVisible;

  const statusText = useMemo(() => {
    if (config.paused) return 'Pausiert';
    if (!config.autoMode) {
      return config.overlayEnabled ? 'Overlay aktiv' : 'Bereit';
    }
    if (effectiveGameName.length > 0) {
      return `Erkannt: ${effectiveGameName}`;
    }
    return 'Automatik bereit';
  }, [config.paused, config.autoMode, config.overlayEnabled, effectiveGameName]);

  const selectProfile = useCallback((id: string) => {
    setState((prev) => {
      if (!prev.config.profiles.some((p) => p.id === id)) return prev;
      if (prev.config.activeProfileId === id) return prev;
      return {
        config: { ...prev.config, activeProfileId: id },
        undoStack: [],
        redoStack: [],
      };
    });
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    setState((prev) => {
      const exists = prev.config.favoriteIds.includes(id);
      return {
        ...prev,
        config: {
          ...prev.config,
          favoriteIds: exists
            ? prev.config.favoriteIds.filter((f) => f !== id)
            : [id, ...prev.config.favoriteIds],
        },
      };
    });
  }, []);

  const isFavorite = useCallback(
    (id: string) => config.favoriteIds.includes(id),
    [config.favoriteIds]
  );

  const isPresetModified = useCallback(
    (id: string) => {
      if (!isPresetId(id)) return false;
      const original = getPresetById(id);
      const current = config.profiles.find((p) => p.id === id);
      if (!original || !current) return false;
      return JSON.stringify(original) !== JSON.stringify(current);
    },
    [config.profiles]
  );

  const updateActiveProfile = useCallback((patch: Partial<CrosshairProfile>) => {
    const now = Date.now();
    const shouldPushUndo = now - lastUndoPushRef.current > 350;
    lastUndoPushRef.current = now;

    setState((prev) => {
      const current = prev.config.profiles.find((p) => p.id === prev.config.activeProfileId);
      if (!current) return prev;
      const next = normalizeProfile({ ...current, ...patch });
      if (JSON.stringify(current) === JSON.stringify(next)) return prev;

      return {
        config: {
          ...prev.config,
          profiles: prev.config.profiles.map((p) =>
            p.id === prev.config.activeProfileId ? next : p
          ),
        },
        undoStack: shouldPushUndo ? [...prev.undoStack.slice(-24), current] : prev.undoStack,
        redoStack: [],
      };
    });
  }, []);

  const updateActiveSensors = useCallback((patch: Partial<CrosshairSensors>) => {
    const now = Date.now();
    const shouldPushUndo = now - lastUndoPushRef.current > 350;
    lastUndoPushRef.current = now;

    setState((prev) => {
      const current = prev.config.profiles.find((p) => p.id === prev.config.activeProfileId);
      if (!current) return prev;
      const nextSensors = createDefaultSensors({ ...current.sensors, ...patch });
      const next = normalizeProfile({ ...current, sensors: nextSensors });
      if (JSON.stringify(current) === JSON.stringify(next)) return prev;

      return {
        config: {
          ...prev.config,
          profiles: prev.config.profiles.map((p) =>
            p.id === prev.config.activeProfileId ? next : p
          ),
        },
        undoStack: shouldPushUndo ? [...prev.undoStack.slice(-24), current] : prev.undoStack,
        redoStack: [],
      };
    });
  }, []);

  const undoProfileEdit = useCallback(() => {
    setState((prev) => {
      if (prev.undoStack.length === 0) return prev;
      const previous = prev.undoStack[prev.undoStack.length - 1];
      const current = prev.config.profiles.find((p) => p.id === prev.config.activeProfileId);
      if (!current || previous.id !== current.id) return prev;

      return {
        config: {
          ...prev.config,
          profiles: prev.config.profiles.map((p) => (p.id === current.id ? previous : p)),
        },
        undoStack: prev.undoStack.slice(0, -1),
        redoStack: [...prev.redoStack.slice(-24), current],
      };
    });
  }, []);

  const redoProfileEdit = useCallback(() => {
    setState((prev) => {
      if (prev.redoStack.length === 0) return prev;
      const restored = prev.redoStack[prev.redoStack.length - 1];
      const current = prev.config.profiles.find((p) => p.id === prev.config.activeProfileId);
      if (!current || restored.id !== current.id) return prev;

      return {
        config: {
          ...prev.config,
          profiles: prev.config.profiles.map((p) => (p.id === current.id ? restored : p)),
        },
        undoStack: [...prev.undoStack.slice(-24), current],
        redoStack: prev.redoStack.slice(0, -1),
      };
    });
  }, []);

  const resetSinglePreset = useCallback(
    (id: string) => {
      const original = getPresetById(id);
      if (!original) return;
      setState((prev) => {
        const current = prev.config.profiles.find((p) => p.id === id);
        return {
          config: {
            ...prev.config,
            profiles: prev.config.profiles.map((p) => (p.id === id ? original : p)),
          },
          undoStack: current ? [...prev.undoStack.slice(-24), current] : prev.undoStack,
          redoStack: [],
        };
      });
      showToast(`„${original.name}“ zurückgesetzt`);
    },
    [showToast]
  );

  const createProfile = useCallback(
    (name: string, openDesigner = false) => {
      const created = createDefaultProfile({ name: name.trim() || 'Eigenes Crosshair' });
      setState((prev) => ({
        config: {
          ...prev.config,
          profiles: [created, ...prev.config.profiles],
          activeProfileId: created.id,
        },
        undoStack: [],
        redoStack: [],
      }));
      if (openDesigner) {
        setPage('designer');
      }
      showToast(`Profil „${created.name}“ erstellt`);
    },
    [showToast]
  );

  const duplicateProfile = useCallback(
    (id: string) => {
      setState((prev) => {
        const source = prev.config.profiles.find((p) => p.id === id);
        if (!source) return prev;
        const copy = normalizeProfile({
          ...source,
          id: generateId(),
          name: `${source.name} (Kopie)`,
        });
        return {
          config: {
            ...prev.config,
            profiles: [copy, ...prev.config.profiles],
            activeProfileId: copy.id,
          },
          undoStack: [],
          redoStack: [],
        };
      });
      showToast('Profil dupliziert');
    },
    [showToast]
  );

  const deleteProfile = useCallback(
    (id: string) => {
      setCompareProfileId((prev) => (prev === id ? null : prev));
      setState((prev) => {
        if (prev.config.profiles.length <= 1) return prev;
        const remaining = prev.config.profiles.filter((p) => p.id !== id);
        const fallbackId = remaining[0].id;
        return {
          config: {
            ...prev.config,
            profiles: remaining,
            activeProfileId:
              prev.config.activeProfileId === id ? fallbackId : prev.config.activeProfileId,
            favoriteIds: prev.config.favoriteIds.filter((f) => f !== id),
            rules: prev.config.rules.map((r) =>
              r.profileId === id ? { ...r, profileId: fallbackId } : r
            ),
          },
          undoStack: [],
          redoStack: [],
        };
      });
      showToast('Profil gelöscht');
    },
    [showToast]
  );

  const importProfileJson = useCallback(
    (jsonText: string): boolean => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<CrosshairProfile>;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          showToast('Ungültiges Profil-Format');
          return false;
        }
        const imported = normalizeProfile({
          ...parsed,
          id: generateId(),
        });
        setState((prev) => ({
          config: {
            ...prev.config,
            profiles: [imported, ...prev.config.profiles],
            activeProfileId: imported.id,
          },
          undoStack: [],
          redoStack: [],
        }));
        showToast(`„${imported.name}“ importiert`);
        return true;
      } catch {
        showToast('Ungültige JSON-Datei');
        return false;
      }
    },
    [showToast]
  );

  const importCrosshairCode = useCallback(
    (codeText: string, customName?: string): boolean => {
      const result = parseAnyCrosshairCode(codeText);
      if (!result) {
        showToast('Share-Code nicht erkannt');
        return false;
      }
      const imported = normalizeProfile({
        ...result.profile,
        id: generateId(),
        name: customName?.trim() || result.profile.name,
      });
      setState((prev) => ({
        config: {
          ...prev.config,
          profiles: [imported, ...prev.config.profiles],
          activeProfileId: imported.id,
        },
        undoStack: [],
        redoStack: [],
      }));
      showToast(`${result.format}-Code als „${imported.name}“ importiert`);
      return true;
    },
    [showToast]
  );

  const exportProfileJson = useCallback(
    (id: string): string | null => {
      const profile = config.profiles.find((p) => p.id === id);
      if (!profile) return null;
      return JSON.stringify(profile, null, 2);
    },
    [config.profiles]
  );

  const restorePresets = useCallback(() => {
    setState((prev) => {
      const custom = prev.config.profiles.filter((p) => !isPresetId(p.id));
      const freshPresets = getPresetProfiles();
      const nextProfiles = [...custom, ...freshPresets];
      const nextActive = nextProfiles.some((p) => p.id === prev.config.activeProfileId)
        ? prev.config.activeProfileId
        : freshPresets[0].id;
      return {
        config: {
          ...prev.config,
          profiles: nextProfiles,
          activeProfileId: nextActive,
        },
        undoStack: [],
        redoStack: [],
      };
    });
    showToast('Alle 30 Presets zurückgesetzt');
  }, [showToast]);

  const exportFullBackupJson = useCallback(() => {
    return JSON.stringify(config, null, 2);
  }, [config]);

  const importFullBackupJson = useCallback(
    (jsonText: string): boolean => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<PrismAimConfig>;
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.profiles)) {
          showToast('Ungültige Sicherungsdatei');
          return false;
        }
        const sanitized = sanitizeConfig(parsed);
        setActiveGameRuleId(null);
        setForceOverlay(false);
        setState({ config: sanitized, undoStack: [], redoStack: [] });
        showToast('Sicherung wiederhergestellt');
        return true;
      } catch {
        showToast('Ungültige JSON-Datei');
        return false;
      }
    },
    [showToast]
  );

  const resetAllConfig = useCallback(() => {
    setActiveGameRuleId(null);
    setForceOverlay(false);
    setState({ config: createInitialConfig(), undoStack: [], redoStack: [] });
    showToast('Auf Standardwerte zurückgesetzt');
  }, [showToast]);

  const profileName = useCallback(
    (id: string) => {
      return config.profiles.find((p) => p.id === id)?.name ?? 'Unbekannt';
    },
    [config.profiles]
  );

  const addRule = useCallback(
    (gameName: string, pattern: string, profileId: string) => {
      const newRule: GameRule = {
        id: generateId(),
        gameName: gameName.trim(),
        pattern: pattern.trim(),
        profileId,
        enabled: true,
      };
      setState((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          rules: [newRule, ...prev.config.rules],
        },
      }));
      showToast(`Regel „${newRule.gameName}“ hinzugefügt`);
    },
    [showToast]
  );

  const updateRule = useCallback((id: string, patch: Partial<Omit<GameRule, 'id'>>) => {
    setState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        rules: prev.config.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)),
      },
    }));
  }, []);

  const removeRule = useCallback(
    (id: string) => {
      if (activeGameRuleId === id) {
        setActiveGameRuleId(null);
      }
      setState((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          rules: prev.config.rules.filter((r) => r.id !== id),
        },
      }));
      showToast('Regel entfernt');
    },
    [activeGameRuleId, showToast]
  );

  const addRuleFromProcess = useCallback(
    (pid: number, profileId: string): boolean => {
      const proc = SAMPLE_PROCESSES.find((p) => p.pid === pid);
      if (!proc) return false;
      const pattern = proc.exe || proc.name;
      const name = cleanGameName(pattern);
      addRule(name, pattern, profileId || config.activeProfileId);
      return true;
    },
    [addRule, config.activeProfileId]
  );

  const simulateGame = useCallback(
    (ruleId: string | null) => {
      if (!ruleId || ruleId === activeGameRuleId) {
        setActiveGameRuleId(null);
        setForceOverlay(false);
        showToast('Spielsimulation beendet');
        return;
      }
      const rule = config.rules.find((r) => r.id === ruleId);
      if (!rule) return;
      setActiveGameRuleId(rule.id);
      setForceOverlay(false);
      setState((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          autoMode: true,
          paused: false,
          overlayEnabled: true,
          activeProfileId: prev.config.profiles.some((p) => p.id === rule.profileId)
            ? rule.profileId
            : prev.config.activeProfileId,
        },
      }));
      showToast(`${rule.gameName} aktiv · Profil gewechselt`);
    },
    [activeGameRuleId, config.rules, showToast]
  );

  const setOverlayEnabled = useCallback((overlayEnabled: boolean) => {
    setState((prev) => ({ ...prev, config: { ...prev.config, overlayEnabled } }));
  }, []);

  const setPaused = useCallback((paused: boolean) => {
    setState((prev) => ({ ...prev, config: { ...prev.config, paused } }));
  }, []);

  const setAutoMode = useCallback((autoMode: boolean) => {
    setForceOverlay(false);
    if (!autoMode) setActiveGameRuleId(null);
    setState((prev) => ({ ...prev, config: { ...prev.config, autoMode } }));
  }, []);

  const setHideSettingsOnGameStart = useCallback((hideSettingsOnGameStart: boolean) => {
    setState((prev) => ({ ...prev, config: { ...prev.config, hideSettingsOnGameStart } }));
  }, []);

  const setMonitorName = useCallback((monitorName: string) => {
    setState((prev) => ({ ...prev, config: { ...prev.config, monitorName } }));
  }, []);

  const toggleMainActivate = useCallback(() => {
    setState((prev) => {
      if (prev.config.overlayEnabled && !prev.config.paused) {
        return { ...prev, config: { ...prev.config, overlayEnabled: false } };
      }
      return {
        ...prev,
        config: {
          ...prev.config,
          autoMode: false,
          paused: false,
          overlayEnabled: true,
        },
      };
    });
  }, []);

  const toggleOverlayTest = useCallback(() => {
    if (overlayVisible) {
      setForceOverlay(false);
      setState((prev) => ({ ...prev, config: { ...prev.config, overlayEnabled: false } }));
    } else {
      setForceOverlay(true);
      setState((prev) => ({
        ...prev,
        config: { ...prev.config, paused: false, overlayEnabled: true },
      }));
    }
  }, [overlayVisible]);

  const hideAppWindow = useCallback(() => {
    if (!IS_DESKTOP_APP) return;
    void hideMainWindow();
    showToast('App versteckt · F2 holt sie zurück');
  }, [showToast]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (e.key === 'F2') {
        e.preventDefault();
        // In der Tauri-App gehört F2 dem systemweiten Global-Shortcut im
        // Sidecar (Fenster zeigen/verstecken). Nur im Browser schaltet F2
        // weiterhin das Overlay.
        if (!IS_DESKTOP_APP) toggleMainActivate();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === ',') {
        e.preventDefault();
        setPage('settings');
        return;
      }
      if (!isTyping && page === 'designer' && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redoProfileEdit();
        } else {
          undoProfileEdit();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleMainActivate, page, undoProfileEdit, redoProfileEdit]);

  const value = useMemo<PrismAimContextValue>(
    () => ({
      config,
      activeProfile,
      overlayVisible,
      statusText,
      activeGameRuleId,
      activeGameName: effectiveGameName,
      monitors: overlayReady?.monitors?.length
        ? overlayReady.monitors
        : ['Browser-Viewport (Primär)'],
      version: overlayReady?.tauriVersion || '1.3.0',
      shortcutText: 'F2',
      configPath: overlayReady?.configPath || 'localStorage://prismaim.web.config.v2',
      isDesktopApp: IS_DESKTOP_APP,
      overlayAvailable,
      overlayLayerShell: overlayReady?.layerShell ?? false,
      toastMessage,
      page,
      setPage,
      showToast,
      canUndo: undoStack.length > 0,
      canRedo: redoStack.length > 0,
      undoProfileEdit,
      redoProfileEdit,
      selectProfile,
      toggleFavorite,
      isFavorite,
      isPresetModified,
      updateActiveProfile,
      updateActiveSensors,
      compareProfileId,
      setCompareProfileId,
      resetSinglePreset,
      createProfile,
      duplicateProfile,
      deleteProfile,
      importProfileJson,
      importCrosshairCode,
      exportProfileJson,
      restorePresets,
      exportFullBackupJson,
      importFullBackupJson,
      resetAllConfig,
      profileName,
      addRule,
      updateRule,
      removeRule,
      addRuleFromProcess,
      simulateGame,
      setOverlayEnabled,
      setPaused,
      setAutoMode,
      setHideSettingsOnGameStart,
      setMonitorName,
      toggleMainActivate,
      toggleOverlayTest,
      hideAppWindow,
    }),
    [
      config,
      activeProfile,
      overlayVisible,
      statusText,
      activeGameRuleId,
      effectiveGameName,
      overlayReady,
      overlayAvailable,
      toastMessage,
      page,
      showToast,
      undoStack.length,
      redoStack.length,
      undoProfileEdit,
      redoProfileEdit,
      selectProfile,
      toggleFavorite,
      isFavorite,
      isPresetModified,
      updateActiveProfile,
      updateActiveSensors,
      compareProfileId,
      resetSinglePreset,
      createProfile,
      duplicateProfile,
      deleteProfile,
      importProfileJson,
      importCrosshairCode,
      exportProfileJson,
      restorePresets,
      exportFullBackupJson,
      importFullBackupJson,
      resetAllConfig,
      profileName,
      addRule,
      updateRule,
      removeRule,
      addRuleFromProcess,
      simulateGame,
      setOverlayEnabled,
      setPaused,
      setAutoMode,
      setHideSettingsOnGameStart,
      setMonitorName,
      toggleMainActivate,
      toggleOverlayTest,
      hideAppWindow,
    ]
  );

  return <PrismAimContext.Provider value={value}>{children}</PrismAimContext.Provider>;
};

export function usePrismAim(): PrismAimContextValue {
  const ctx = useContext(PrismAimContext);
  if (!ctx) throw new Error('usePrismAim must be used within PrismAimProvider');
  return ctx;
}
