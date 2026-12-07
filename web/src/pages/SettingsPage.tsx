import React, { useRef, useState } from 'react';
import { Download, RefreshCw, RotateCcw, Trash2, Upload } from 'lucide-react';
import { usePrismAim } from '../core/store';
import { useUpdater } from '../core/updater';
import { ConfirmDialog } from '../components/Dialogs';
import { AppButton, GroupedSection, KeyCap, PageHeader, ToggleRow } from '../components/Primitives';

export const SettingsPage: React.FC = () => {
  const {
    config,
    shortcutText,
    configPath,
    version,
    isDesktopApp,
    setOverlayEnabled,
    setPaused,
    setAutoMode,
    setHideSettingsOnGameStart,
    restorePresets,
    exportFullBackupJson,
    importFullBackupJson,
    resetAllConfig,
    showToast,
  } = usePrismAim();

  const [resetAllOpen, setResetAllOpen] = useState(false);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const {
    state: updateState,
    supported: updateSupported,
    checkNow,
    installAndRestart,
  } = useUpdater();

  const handleCheckUpdate = async () => {
    const result = await checkNow();
    if (result === 'update-found') {
      showToast('Neues Update gefunden – wird automatisch geladen');
    } else if (result === 'up-to-date') {
      showToast('Keine neuen Updates – du bist auf dem neuesten Stand');
    } else if (result === 'error') {
      showToast('Update-Prüfung fehlgeschlagen');
    }
  };

  const updateStatusText = !updateSupported
    ? 'In der Desktop-App automatisch verfügbar.'
    : updateState.status === 'checking'
      ? 'Prüfe nach Updates…'
      : updateState.status === 'up-to-date'
        ? 'Du nutzt die neueste Version.'
        : updateState.status === 'available' && !updateState.downloaded
          ? `Version ${updateState.version} wird geladen${updateState.progress !== null ? ` (${updateState.progress}%)` : '…'}`
          : updateState.status === 'available' && updateState.downloaded
            ? `Version ${updateState.version} ist bereit.`
            : updateState.error ?? 'Bereit.';

  const handleBackupExport = () => {
    const json = exportFullBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'prismaim-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Sicherung exportiert');
  };

  const handleBackupImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        importFullBackupJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-6 px-8 py-7">
      <PageHeader
        title="Einstellungen"
        subtitle="Alle Änderungen werden automatisch lokal gespeichert."
      />

      {/* Crosshair & Overlay behavior */}
      <GroupedSection title="Overlay & Verhalten">
        <div className="divide-y divide-white/[0.06]">
          <div className="p-4">
            <ToggleRow
              label="Overlay aktiv"
              description="Zeigt das gewählte Crosshair zentriert im Fenster an."
              checked={config.overlayEnabled}
              onChange={setOverlayEnabled}
            />
          </div>
          <div className="p-4">
            <ToggleRow
              label="Crosshair pausieren"
              description="Blendet das Overlay vorübergehend aus, ohne Regeln zu ändern."
              checked={config.paused}
              onChange={setPaused}
            />
          </div>
          <div className="p-4">
            <ToggleRow
              label="Automatische Spielerkennung"
              description="Blendet das Overlay nur bei einem erkannten Spiel ein."
              checked={config.autoMode}
              onChange={setAutoMode}
            />
          </div>
          <div className="p-4">
            <ToggleRow
              label="Einstellungen bei Spielstart ausblenden"
              description="Gibt dem Spiel sofort den Fokus (Desktop-Funktion)."
              checked={config.hideSettingsOnGameStart}
              onChange={setHideSettingsOnGameStart}
            />
          </div>
        </div>
      </GroupedSection>

      {/* Keyboard shortcuts */}
      <GroupedSection title="Tastaturkürzel">
        <div className="divide-y divide-white/[0.06]">
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="text-[13px] text-[#F5F5F7]">
              {isDesktopApp ? 'App ein- und ausblenden' : 'Overlay ein- und ausblenden'}
            </span>
            <KeyCap label={shortcutText} />
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="text-[13px] text-[#F5F5F7]">Einstellungen öffnen</span>
            <div className="flex items-center gap-1">
              <KeyCap label="⌘ / Strg" />
              <KeyCap label="," />
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="text-[13px] text-[#F5F5F7]">Änderung im Designer rückgängig</span>
            <div className="flex items-center gap-1">
              <KeyCap label="⌘ / Strg" />
              <KeyCap label="Z" />
            </div>
          </div>
        </div>
      </GroupedSection>

      {/* Data & Backups */}
      <GroupedSection title="Daten & Presets">
        <div className="divide-y divide-white/[0.06]">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-medium text-[#F5F5F7]">Presets wiederherstellen</div>
              <div className="mt-0.5 text-[11.5px] text-[#8E8E93]">
                Setzt alle 30 Vorlagen auf ihre Standardwerte zurück. Eigene Profile bleiben erhalten.
              </div>
            </div>
            <AppButton
              size="sm"
              icon={<RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />}
              onClick={restorePresets}
            >
              Wiederherstellen
            </AppButton>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-medium text-[#F5F5F7]">Sicherung</div>
              <div className="mt-0.5 text-[11.5px] text-[#8E8E93]">
                Alle Profile, Favoriten und Spielregeln als JSON sichern oder wiederherstellen.
              </div>
            </div>
            <div className="flex items-center gap-2">
              <AppButton
                size="sm"
                icon={<Upload className="h-3.5 w-3.5" strokeWidth={1.75} />}
                onClick={() => backupInputRef.current?.click()}
              >
                Importieren
              </AppButton>
              <AppButton
                size="sm"
                icon={<Download className="h-3.5 w-3.5" strokeWidth={1.75} />}
                onClick={handleBackupExport}
              >
                Exportieren
              </AppButton>
              <input
                ref={backupInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleBackupImport}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-medium text-[#F5F5F7]">Alles zurücksetzen</div>
              <div className="mt-0.5 text-[11.5px] text-[#8E8E93]">
                Löscht eigene Profile und Regeln und stellt den Auslieferungszustand her.
              </div>
            </div>
            <AppButton
              size="sm"
              variant="danger"
              icon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
              onClick={() => setResetAllOpen(true)}
            >
              Zurücksetzen
            </AppButton>
          </div>
        </div>
      </GroupedSection>

      {/* App updates (Desktop autoupdater) */}
      <GroupedSection
        title="App-Update"
        description="Die Desktop-Version sucht automatisch alle 30 Minuten nach neuen Versionen."
      >
        <div className="flex flex-wrap items-center justify-between gap-4 p-4">
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-medium text-[#F5F5F7]">
              Version {version}
            </div>
            <div className="mt-0.5 text-[11.5px] text-[#8E8E93]">
              {updateStatusText}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {updateSupported &&
              updateState.status === 'available' &&
              updateState.downloaded && (
                <AppButton
                  size="sm"
                  variant="primary"
                  onClick={() => void installAndRestart()}
                >
                  Jetzt neu starten
                </AppButton>
              )}
            {updateSupported && (
              <AppButton
                size="sm"
                icon={<RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />}
                onClick={() => void handleCheckUpdate()}
              >
                Nach Updates suchen
              </AppButton>
            )}
          </div>
        </div>
      </GroupedSection>

      {/* Collapsible technical details */}
      <GroupedSection
        title="Technische Details"
        description="Speicherort und Desktop-Schnittstelle"
        collapsible
        defaultExpanded={false}
      >
        <div className="divide-y divide-white/[0.06] text-[12px]">
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="text-[#8E8E93]">Speicher</span>
            <span className="truncate font-mono text-[11px] text-[#AEAEB2]">{configPath}</span>
          </div>
          <div className="flex flex-col gap-1 px-4 py-3">
            <span className="text-[#8E8E93]">D-Bus-Steuerung (Linux Desktop)</span>
            <span className="font-mono text-[11px] text-[#636366]">
              io.github.prismaim.Control · /io/github/prismaim/Control
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="text-[#8E8E93]">Version</span>
            <span className="font-mono text-[11px] tabular-nums text-[#AEAEB2]">
              PrismAim {version} · MIT
            </span>
          </div>
        </div>
      </GroupedSection>

      <ConfirmDialog
        open={resetAllOpen}
        title="Alle Einstellungen zurücksetzen?"
        description="Eigene Profile, Favoriten und angepasste Spielregeln werden gelöscht und durch die Standardwerte ersetzt."
        confirmLabel="Alles zurücksetzen"
        danger
        onClose={() => setResetAllOpen(false)}
        onConfirm={resetAllConfig}
      />
    </div>
  );
};
