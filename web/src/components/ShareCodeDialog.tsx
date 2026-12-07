import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import {
  exportPrismAimCode,
  exportValorantCode,
  parseAnyCrosshairCode,
} from '../core/shareCodes';
import { usePrismAim } from '../core/store';
import { countActiveSensors } from '../core/types';
import { CrosshairCanvas } from './CrosshairCanvas';
import { AppButton, IconButton, ModalShell, SegmentedControl } from './Primitives';

const SAMPLE_CODES = [
  {
    label: 'Valorant TenZ',
    code: '0;P;c;5;h;0;0l;4;0o;2;0a;1;0f;0;1b;0',
  },
  {
    label: 'Valorant Demon1 Dot',
    code: '0;P;c;5;h;0;d;1;z;3;0b;0;1b;0',
  },
  {
    label: 'Valorant Dynamic',
    code: '0;P;c;1;h;1;t;1;o;0.8;0t;2;0l;4;0o;2;0a;1;0f;1;0m;1;1b;0',
  },
];

export const ShareCodeDialog: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { activeProfile: p, importCrosshairCode, showToast } = usePrismAim();
  const [tab, setTab] = useState<'export' | 'import'>('export');
  const [codeInput, setCodeInput] = useState('');
  const [customName, setCustomName] = useState('');
  const [copiedKey, setCopiedKey] = useState<'val' | 'pa2' | null>(null);

  useEffect(() => {
    if (open) {
      setCopiedKey(null);
    }
  }, [open]);

  const valorantCode = useMemo(() => exportValorantCode(p), [p]);
  const prismAimCode = useMemo(() => exportPrismAimCode(p), [p]);

  const parsedPreview = useMemo(() => parseAnyCrosshairCode(codeInput), [codeInput]);

  const copyCode = async (text: string, key: 'val' | 'pa2', label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      showToast(`${label} kopiert`);
      window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1800);
    } catch {
      showToast('Zwischenablage nicht verfügbar');
    }
  };

  const handleImport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsedPreview) return;
    const ok = importCrosshairCode(codeInput, customName);
    if (ok) {
      setCodeInput('');
      setCustomName('');
      onClose();
    }
  };

  return (
    <ModalShell open={open} onClose={onClose} widthClass="max-w-[500px]">
      <div className="flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-[#F5F5F7]">
              Share-Codes
            </h3>
            <p className="mt-0.5 text-[12px] text-[#8E8E93]">
              Valorant-Codes und vollständige PrismAim-Codes teilen oder importieren.
            </p>
          </div>
          <IconButton
            icon={<X className="h-4 w-4" strokeWidth={1.75} />}
            title="Schließen"
            onClick={onClose}
          />
        </div>

        <SegmentedControl
          options={[
            { value: 'export', label: 'Exportieren' },
            { value: 'import', label: 'Importieren' },
          ]}
          value={tab}
          onChange={(v) => setTab(v as 'export' | 'import')}
        />

        {tab === 'export' ? (
          <div className="flex flex-col gap-3.5">
            {/* Valorant Code */}
            <div className="flex flex-col gap-1.5 rounded-[12px] border border-white/[0.08] bg-[#141417] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[12.5px] font-medium text-[#F5F5F7]">Valorant-Code</div>
                  <div className="text-[11px] text-[#8E8E93]">
                    Direkt in den Valorant-Einstellungen einfügbar
                  </div>
                </div>
                <AppButton
                  size="sm"
                  variant={copiedKey === 'val' ? 'primary' : 'default'}
                  icon={
                    copiedKey === 'val' ? (
                      <Check className="h-3.5 w-3.5" strokeWidth={2} />
                    ) : (
                      <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )
                  }
                  onClick={() => copyCode(valorantCode, 'val', 'Valorant-Code')}
                >
                  {copiedKey === 'val' ? 'Kopiert' : 'Kopieren'}
                </AppButton>
              </div>
              <code className="mt-1 block overflow-x-auto rounded-[8px] border border-white/[0.06] bg-[#0D0D10] px-2.5 py-2 font-mono text-[11px] text-[#D1D1D6] select-all">
                {valorantCode}
              </code>
            </div>

            {/* PrismAim Full Code */}
            <div className="flex flex-col gap-1.5 rounded-[12px] border border-white/[0.08] bg-[#141417] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[12.5px] font-medium text-[#F5F5F7]">
                    PrismAim-Code (Vollständig)
                  </div>
                  <div className="text-[11px] text-[#8E8E93]">
                    Enthält Sensoren, Ring, Chevron, Rotation & abgerundete Enden
                  </div>
                </div>
                <AppButton
                  size="sm"
                  variant={copiedKey === 'pa2' ? 'primary' : 'default'}
                  icon={
                    copiedKey === 'pa2' ? (
                      <Check className="h-3.5 w-3.5" strokeWidth={2} />
                    ) : (
                      <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )
                  }
                  onClick={() => copyCode(prismAimCode, 'pa2', 'PrismAim-Code')}
                >
                  {copiedKey === 'pa2' ? 'Kopiert' : 'Kopieren'}
                </AppButton>
              </div>
              <code className="mt-1 block max-h-[68px] overflow-y-auto break-all rounded-[8px] border border-white/[0.06] bg-[#0D0D10] px-2.5 py-2 font-mono text-[10.5px] text-[#AEAEB2] select-all">
                {prismAimCode}
              </code>
            </div>
          </div>
        ) : (
          <form onSubmit={handleImport} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[12px] font-medium text-[#AEAEB2]">
                  Valorant-, PrismAim- (PA2:) oder JSON-Code
                </label>
              </div>
              <textarea
                rows={3}
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="z. B. 0;P;c;5;h;0;0l;4;0o;2;0a;1;1b;0 oder PA2:..."
                className="w-full resize-none rounded-[10px] border border-white/[0.09] bg-[#111114] px-3 py-2.5 font-mono text-[11.5px] text-[#F5F5F7] placeholder-[#636366] outline-none transition-colors focus:border-[#0A84FF]"
              />
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[11px] text-[#636366]">Beispiele:</span>
                {SAMPLE_CODES.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => {
                      setCodeInput(s.code);
                      setCustomName(s.label);
                    }}
                    className="cursor-pointer rounded-[6px] px-2 py-0.5 text-[11px] text-[#8E8E93] transition-colors hover:bg-white/[0.07] hover:text-[#F5F5F7]"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Parsed Preview */}
            <div className="flex items-center gap-3.5 rounded-[12px] border border-white/[0.08] bg-[#111114] p-3">
              <div className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-[9px] border border-white/[0.07] bg-[#0B0B0D]">
                {parsedPreview ? (
                  <CrosshairCanvas profile={parsedPreview.profile} zoom={2} />
                ) : (
                  <span className="text-[11px] text-[#636366]">—</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                {parsedPreview ? (
                  <>
                    <div className="text-[12.5px] font-medium text-[#F5F5F7]">
                      {parsedPreview.format}-Format erkannt
                    </div>
                    <div className="mt-0.5 text-[11.5px] tabular-nums text-[#8E8E93]">
                      {parsedPreview.profile.color} · {parsedPreview.profile.lengthX}×
                      {parsedPreview.profile.thickness} px
                      {countActiveSensors(parsedPreview.profile.sensors) > 0
                        ? ` · ${countActiveSensors(parsedPreview.profile.sensors)} Sensoren`
                        : ''}
                    </div>
                  </>
                ) : (
                  <div className="text-[12px] text-[#8E8E93]">
                    {codeInput.trim()
                      ? 'Code-Format nicht erkannt. Prüfe die Syntax.'
                      : 'Füge einen Code ein, um sofort eine Live-Vorschau zu sehen.'}
                  </div>
                )}
              </div>
            </div>

            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Profilname (optional)"
              className="h-[36px] rounded-[9px] border border-white/[0.09] bg-[#111114] px-3 text-[12.5px] text-[#F5F5F7] placeholder-[#636366] outline-none transition-colors focus:border-[#0A84FF]"
            />

            <div className="flex justify-end gap-2 pt-1">
              <AppButton variant="ghost" onClick={onClose}>
                Abbrechen
              </AppButton>
              <AppButton
                type="submit"
                variant="primary"
                disabled={!parsedPreview}
                icon={<Download className="h-3.5 w-3.5" strokeWidth={2} />}
              >
                Importieren
              </AppButton>
            </div>
          </form>
        )}
      </div>
    </ModalShell>
  );
};
