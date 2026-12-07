import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { isTauri } from '@tauri-apps/api/core';
import { check } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';
import {
  isPermissionGranted,
  requestPermission,
  sendNotification,
} from '@tauri-apps/plugin-notification';

/**
 * Autoupdater für die Desktop-Version (Tauri).
 *
 * Im Browser (Entwicklung ohne Tauri) ist der Updater bewusst inaktiv:
 * `isTauri()` ist dann false und alle Aktionen werden übersprungen.
 *
 * Ablauf:
 * 1. Beim Start und alle 30 Minuten wird GitHub nach einer neuen Version
 *    suchen (Release-Endpoint, signierte Manifeste).
 * 2. Ist eine neue Version vorhanden, wird sie automatisch im Hintergrund
 *    geladen und per Desktop-Benachrichtigung angekündigt.
 * 3. Nach abgeschlossenem Download genügt ein Klick auf „Jetzt neu starten“,
 *    damit die App nicht mitten in der Nutzung neu startet.
 */

export type UpdaterStatus =
  | 'unsupported' // Browser ohne Tauri
  | 'idle'
  | 'checking'
  | 'up-to-date'
  | 'available' // neue Version gefunden, Download läuft oder ist bereit
  | 'error';

export interface UpdaterState {
  status: UpdaterStatus;
  /** Version des gefundenen Updates (wenn vorhanden). */
  version: string | null;
  /** Download-Fortschritt in Prozent, null wenn unbekannt. */
  progress: number | null;
  /** true, wenn der Download abgeschlossen und das Update bereit ist. */
  downloaded: boolean;
  error: string | null;
}

export type CheckResult =
  | 'unsupported'
  | 'update-found'
  | 'up-to-date'
  | 'error';

interface UpdaterApi {
  state: UpdaterState;
  /** true, wenn das Banner per „Später“ ausgeblendet wurde. */
  dismissed: boolean;
  supported: boolean;
  /** Manuelle Suche; liefert das Ergebnis für Rückmeldungen (Toast). */
  checkNow: () => Promise<CheckResult>;
  /** Startet den Neustart, damit das geladene Update aktiv wird. */
  installAndRestart: () => Promise<void>;
  /** Blendet das Update-Banner aus (bis zum nächsten Fund). */
  dismiss: () => void;
}

const UpdaterContext = createContext<UpdaterApi | null>(null);

const CHECK_INTERVAL_MS = 30 * 60 * 1000; // alle 30 Minuten

type UpdateHandle = NonNullable<Awaited<ReturnType<typeof check>>>;

export const UpdaterProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const supported = isTauri();
  const [state, setState] = useState<UpdaterState>({
    status: supported ? 'idle' : 'unsupported',
    version: null,
    progress: null,
    downloaded: false,
    error: null,
  });
  const [dismissed, setDismissed] = useState(false);

  const notifiedVersionRef = useRef<string | null>(null);

  const notify = useCallback(async (title: string, body: string) => {
    try {
      if (!(await isPermissionGranted())) {
        const permission = await requestPermission();
        if (permission !== 'granted') return;
      }
      sendNotification({ title, body });
    } catch {
      // Benachrichtigungen sind optional – Fehler werden ignoriert.
    }
  }, []);

  /** Lädt ein gefundenes Update automatisch im Hintergrund herunter. */
  const startDownload = useCallback(async (update: UpdateHandle) => {
    let downloadedBytes = 0;
    let totalBytes: number | null = null;
    try {
      await update.downloadAndInstall((event) => {
        if (event.event === 'Started') {
          totalBytes = event.data.contentLength ?? null;
          setState((s) => ({
            ...s,
            status: 'available',
            progress: totalBytes !== null ? 0 : null,
          }));
        } else if (event.event === 'Progress') {
          downloadedBytes += event.data.chunkLength;
          setState((s) => ({
            ...s,
            progress:
              totalBytes !== null && totalBytes > 0
                ? Math.min(99, Math.round((downloadedBytes / totalBytes) * 100))
                : null,
          }));
        }
      });
      setState((s) => ({ ...s, downloaded: true, progress: 100 }));
    } catch (err) {
      setState((s) => ({
        ...s,
        status: 'error',
        error:
          err instanceof Error
            ? `Download fehlgeschlagen: ${err.message}`
            : 'Download fehlgeschlagen.',
      }));
    }
  }, []);

  const runCheck = useCallback(
    async (manual: boolean): Promise<CheckResult> => {
      if (!supported) return 'unsupported';
      setState((s) => ({ ...s, status: 'checking', error: null }));
      try {
        const update = await check();
        if (update) {
          setState({
            status: 'available',
            version: update.version,
            progress: null,
            downloaded: false,
            error: null,
          });
          setDismissed(false);
          if (notifiedVersionRef.current !== update.version) {
            notifiedVersionRef.current = update.version;
            void notify(
              'PrismAim Studio',
              `Neue Version ${update.version} gefunden – wird automatisch geladen.`
            );
          }
          void startDownload(update);
          return 'update-found';
        }
        setState({
          status: 'up-to-date',
          version: null,
          progress: null,
          downloaded: false,
          error: null,
        });
        return 'up-to-date';
      } catch (err) {
        setState((s) => ({
          ...s,
          status: 'error',
          error:
            err instanceof Error
              ? err.message
              : 'Update-Prüfung fehlgeschlagen.',
        }));
        if (manual) return 'error';
        return 'error';
      }
    },
    [supported, notify, startDownload]
  );

  // Automatische Prüfung beim Start (leicht verzögert) und im 30-Minuten-Takt.
  useEffect(() => {
    if (!supported) return;
    const initial = window.setTimeout(() => void runCheck(false), 2500);
    const interval = window.setInterval(
      () => void runCheck(false),
      CHECK_INTERVAL_MS
    );
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, [supported, runCheck]);

  const installAndRestart = useCallback(async () => {
    await relaunch();
  }, []);

  const api = useMemo<UpdaterApi>(
    () => ({
      state,
      dismissed,
      supported,
      checkNow: () => runCheck(true),
      installAndRestart,
      dismiss: () => setDismissed(true),
    }),
    [state, dismissed, supported, runCheck, installAndRestart]
  );

  return (
    <UpdaterContext.Provider value={api}>{children}</UpdaterContext.Provider>
  );
};

export const useUpdater = (): UpdaterApi => {
  const ctx = useContext(UpdaterContext);
  if (!ctx) {
    throw new Error('useUpdater muss innerhalb von UpdaterProvider genutzt werden');
  }
  return ctx;
};