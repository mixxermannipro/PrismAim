import React, { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { SAMPLE_PROCESSES, validateRulePattern } from '../core/presets';
import type { CrosshairProfile } from '../core/types';
import { AppButton, IconButton, ModalShell, SelectField } from './Primitives';

export const TextPromptDialog: React.FC<{
  open: boolean;
  title: string;
  label: string;
  placeholder?: string;
  initialText?: string;
  submitLabel?: string;
  onClose: () => void;
  onSubmit: (value: string) => void;
}> = ({
  open,
  title,
  label,
  placeholder = '',
  initialText = '',
  submitLabel = 'OK',
  onClose,
  onSubmit,
}) => {
  const [text, setText] = useState(initialText);

  useEffect(() => {
    if (open) setText(initialText);
  }, [open, initialText]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
    onClose();
  };

  return (
    <ModalShell open={open} onClose={onClose} widthClass="max-w-[400px]">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-[#F5F5F7]">{title}</h3>
          <IconButton icon={<X className="h-4 w-4" />} title="Schließen" onClick={onClose} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-[12px] text-[#8E8E93]">{label}</label>
          <input
            type="text"
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={placeholder}
            className="h-[36px] w-full rounded-[9px] border border-white/[0.10] bg-[#141417] px-3 text-[13px] text-[#F5F5F7] placeholder-[#636366] outline-none transition-colors focus:border-[#0A84FF]"
          />
        </div>
        <div className="mt-1 flex justify-end gap-2">
          <AppButton onClick={onClose}>Abbrechen</AppButton>
          <AppButton variant="primary" type="submit" disabled={!text.trim()}>
            {submitLabel}
          </AppButton>
        </div>
      </form>
    </ModalShell>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}> = ({
  open,
  title,
  description,
  confirmLabel = 'Bestätigen',
  danger = true,
  onClose,
  onConfirm,
}) => (
  <ModalShell open={open} onClose={onClose} widthClass="max-w-[400px]">
    <div className="flex flex-col gap-3">
      <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-[#F5F5F7]">{title}</h3>
      <p className="text-[12.5px] leading-relaxed text-[#AEAEB2]">{description}</p>
      <div className="mt-2 flex justify-end gap-2">
        <AppButton onClick={onClose}>Abbrechen</AppButton>
        <AppButton
          variant={danger ? 'danger' : 'primary'}
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </AppButton>
      </div>
    </div>
  </ModalShell>
);

export const RuleDialog: React.FC<{
  open: boolean;
  editMode: boolean;
  initialGameName: string;
  initialPattern: string;
  initialProfileId: string;
  profiles: CrosshairProfile[];
  onClose: () => void;
  onSubmit: (gameName: string, pattern: string, profileId: string) => void;
}> = ({
  open,
  editMode,
  initialGameName,
  initialPattern,
  initialProfileId,
  profiles,
  onClose,
  onSubmit,
}) => {
  const [gameName, setGameName] = useState(initialGameName);
  const [pattern, setPattern] = useState(initialPattern);
  const [profileId, setProfileId] = useState(initialProfileId);

  useEffect(() => {
    if (open) {
      setGameName(initialGameName);
      setPattern(initialPattern);
      setProfileId(initialProfileId || profiles[0]?.id || '');
    }
  }, [open, initialGameName, initialPattern, initialProfileId, profiles]);

  const patternCheck = useMemo(() => validateRulePattern(pattern), [pattern]);
  const valid = gameName.trim().length > 0 && patternCheck.valid;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    onSubmit(gameName.trim(), pattern.trim(), profileId);
    onClose();
  };

  return (
    <ModalShell open={open} onClose={onClose} widthClass="max-w-[480px]">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-[#F5F5F7]">
            {editMode ? 'Spielregel bearbeiten' : 'Spielregel hinzufügen'}
          </h3>
          <IconButton icon={<X className="h-4 w-4" />} title="Schließen" onClick={onClose} />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-[12px] text-[#8E8E93]">Spielname</label>
          <input
            type="text"
            autoFocus
            value={gameName}
            onChange={(e) => setGameName(e.target.value)}
            placeholder="z. B. Valorant"
            className="h-[36px] w-full rounded-[9px] border border-white/[0.10] bg-[#141417] px-3 text-[13px] text-[#F5F5F7] placeholder-[#636366] outline-none focus:border-[#0A84FF]"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-[12px] text-[#8E8E93]">
            Prozess-Muster (Alternativen mit |, Regex mit re:)
          </label>
          <input
            type="text"
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            placeholder="z. B. VALORANT-Win64-Shipping|VALORANT"
            className="h-[36px] w-full rounded-[9px] border border-white/[0.10] bg-[#141417] px-3 font-mono text-[12px] text-[#F5F5F7] placeholder-[#636366] outline-none focus:border-[#0A84FF]"
          />
          {pattern.length > 0 && !patternCheck.valid && (
            <span className="text-[11.5px] text-[#FF6961]">{patternCheck.error}</span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-[12px] text-[#8E8E93]">Crosshair-Profil</label>
          <SelectField
            ariaLabel="Crosshair-Profil für Spielregel"
            options={profiles.map((p) => ({ id: p.id, name: p.name }))}
            value={profileId}
            onChange={setProfileId}
          />
        </div>

        <div className="mt-1 flex justify-end gap-2">
          <AppButton onClick={onClose}>Abbrechen</AppButton>
          <AppButton variant="primary" type="submit" disabled={!valid}>
            {editMode ? 'Speichern' : 'Hinzufügen'}
          </AppButton>
        </div>
      </form>
    </ModalShell>
  );
};

export const CaptureDialog: React.FC<{
  open: boolean;
  profiles: CrosshairProfile[];
  defaultProfileId: string;
  onClose: () => void;
  onChooseProcess: (pid: number, profileId: string) => void;
}> = ({ open, profiles, defaultProfileId, onClose, onChooseProcess }) => {
  const [query, setQuery] = useState('');
  const [selectedProfileId, setSelectedProfileId] = useState(defaultProfileId);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedProfileId(defaultProfileId || profiles[0]?.id || '');
    }
  }, [open, defaultProfileId, profiles]);

  const filtered = SAMPLE_PROCESSES.filter((proc) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return `${proc.name} ${proc.exe} ${proc.cmdline}`.toLowerCase().includes(q);
  });

  return (
    <ModalShell open={open} onClose={onClose} widthClass="max-w-[580px]">
      <div className="flex h-[480px] flex-col gap-3.5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-[#F5F5F7]">
              Spiel erfassen
            </h3>
            <p className="mt-0.5 text-[12px] text-[#8E8E93]">
              Wähle einen Spielprozess aus der Liste, um direkt eine Regel zu erstellen.
            </p>
          </div>
          <IconButton icon={<X className="h-4 w-4" />} title="Schließen" onClick={onClose} />
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#636366]"
            strokeWidth={1.75}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Prozesse durchsuchen …"
            className="h-[36px] w-full rounded-[9px] border border-white/[0.09] bg-[#141417] pr-3 pl-9 text-[12.5px] text-[#F5F5F7] placeholder-[#636366] outline-none focus:border-[#0A84FF]"
          />
        </div>

        <div className="apple-scroll flex-1 overflow-y-auto rounded-[12px] border border-white/[0.075] bg-[#131316]">
          {filtered.length === 0 ? (
            <div className="flex h-full items-center justify-center text-[12.5px] text-[#8E8E93]">
              Keine passenden Prozesse gefunden.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {filtered.map((proc) => (
                <div
                  key={proc.pid}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-white/[0.035]"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[12.5px] font-medium text-[#F5F5F7]">
                      {proc.name}
                    </div>
                    <div className="truncate font-mono text-[10.5px] tabular-nums text-[#8E8E93]">
                      {proc.exe || proc.pattern} · PID {proc.pid}
                    </div>
                  </div>
                  <AppButton
                    size="sm"
                    onClick={() => {
                      onChooseProcess(proc.pid, selectedProfileId);
                      onClose();
                    }}
                  >
                    Hinzufügen
                  </AppButton>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2.5">
            <span className="text-[12px] text-[#8E8E93]">Profil</span>
            <SelectField
              ariaLabel="Standardprofil für erfassten Prozess"
              className="w-[230px]"
              options={profiles.map((p) => ({ id: p.id, name: p.name }))}
              value={selectedProfileId}
              onChange={setSelectedProfileId}
            />
          </div>
          <AppButton onClick={onClose}>Schließen</AppButton>
        </div>
      </div>
    </ModalShell>
  );
};
