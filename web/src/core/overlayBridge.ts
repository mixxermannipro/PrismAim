// SPDX-License-Identifier: MIT
/**
 * Brücke zwischen der Tauri-Web-UI und der nativen Overlay-Engine
 * (`prismaim-overlay`, Qt-Sidecar).
 *
 * Im Browser (Vite-Dev ohne Tauri) sind alle Funktionen no-ops; die UI fällt
 * dann auf die lokale Vorschau zurück. Im Tauri-Fenster sprechen wir das
 * Rust-Backend über `invoke` an und lauschen auf dessen weitergeleitete
 * Sidecar-Events.
 */
import { invoke, isTauri } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import type { PrismAimConfig } from './types';

export interface OverlayReadyPayload {
  version: number;
  appVersion: string;
  /** Von Tauri ergänzt: echte App-Version (nicht die des Sidecars). */
  tauriVersion?: string;
  platform: string;
  layerShell: boolean;
  configPath: string;
  monitors: string[];
  config?: Partial<PrismAimConfig>;
}

export interface OverlayStatePayload {
  overlayVisible: boolean;
  overlayEnabled: boolean;
  paused: boolean;
  autoMode: boolean;
  activeProfileId: string;
  activeGame: string;
  monitorName: string;
}

export interface OverlayGamePayload {
  running: boolean;
  name: string;
  profileId: string;
}

export interface OverlayVisibilityPayload {
  visible: boolean;
}

export interface OverlayShortcutPayload {
  action: string;
}

export interface OverlayErrorPayload {
  message: string;
}

export interface OverlayExitPayload {
  reason?: string;
}

export interface OverlayUnavailablePayload {
  reason?: string;
}

export interface OverlayStatusPayload {
  running: boolean;
  available: boolean;
  platformSupported: boolean;
  ready: OverlayReadyPayload | null;
  lastState: OverlayStatePayload | null;
}

export interface OverlayEventMap {
  'overlay-ready': OverlayReadyPayload;
  'overlay-state': OverlayStatePayload;
  'overlay-game': OverlayGamePayload;
  'overlay-visibility': OverlayVisibilityPayload;
  'overlay-shortcut': OverlayShortcutPayload;
  'overlay-error': OverlayErrorPayload;
  'overlay-exit': OverlayExitPayload;
  'overlay-unavailable': OverlayUnavailablePayload;
}

export type OverlayEventName = keyof OverlayEventMap;

/** Läuft die UI in der Tauri-App (statt im normalen Browser)? */
export function detectDesktopApp(): boolean {
  try {
    return isTauri();
  } catch {
    return false;
  }
}

export async function getOverlayStatus(): Promise<OverlayStatusPayload | null> {
  try {
    return await invoke<OverlayStatusPayload>('overlay_status');
  } catch {
    return null;
  }
}

export async function pushOverlayConfig(config: PrismAimConfig): Promise<boolean> {
  try {
    const result = await invoke<{ ok: boolean }>('overlay_set_config', { config });
    return Boolean(result?.ok);
  } catch {
    return false;
  }
}

export async function pushOverlayEnabled(enabled: boolean): Promise<void> {
  try {
    await invoke('overlay_set_enabled', { enabled });
  } catch {
    // Sidecar nicht erreichbar – der Status-Toast informiert bereits.
  }
}

export async function hideMainWindow(): Promise<void> {
  try {
    await invoke('overlay_hide_window');
  } catch {
    // Kein Tauri-Kontext – nichts zu tun.
  }
}

export async function listenOverlayEvent<K extends OverlayEventName>(
  name: K,
  handler: (payload: OverlayEventMap[K]) => void
): Promise<UnlistenFn> {
  return listen<OverlayEventMap[K]>(name, (event) => handler(event.payload));
}
