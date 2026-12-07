import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpDown,
  Crosshair,
  Pencil,
  Play,
  Plus,
  Search,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { matchesProcessPattern } from '../core/presets';
import { usePrismAim } from '../core/store';
import type { GameRule, RuleSortMode } from '../core/types';
import { CaptureDialog, RuleDialog } from '../components/Dialogs';
import { APPLE_EASE } from '../components/motion';
import {
  AppButton,
  GroupedSection,
  IconButton,
  PageHeader,
  SelectField,
  ToggleRow,
} from '../components/Primitives';

export const GamesPage: React.FC = () => {
  const {
    config,
    overlayVisible,
    statusText,
    activeGameRuleId,
    activeGameName,
    addRule,
    updateRule,
    removeRule,
    addRuleFromProcess,
    simulateGame,
    setAutoMode,
    toggleOverlayTest,
  } = usePrismAim();

  const [ruleDialogOpen, setRuleDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<GameRule | null>(null);
  const [captureOpen, setCaptureOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<RuleSortMode>('active');

  const openAddRule = () => {
    setEditingRule(null);
    setRuleDialogOpen(true);
  };

  const openEditRule = (rule: GameRule) => {
    setEditingRule(rule);
    setRuleDialogOpen(true);
  };

  const sortedRules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = config.rules.filter((r) => {
      if (!q) return true;
      return (
        r.gameName.toLowerCase().includes(q) ||
        r.pattern.toLowerCase().includes(q) ||
        matchesProcessPattern(r.pattern, q)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortMode === 'active') {
        const ae = a.enabled ? 0 : 1;
        const be = b.enabled ? 0 : 1;
        if (ae !== be) return ae - be;
      }
      return a.gameName.localeCompare(b.gameName, 'de', { sensitivity: 'base' });
    });
  }, [config.rules, searchQuery, sortMode]);

  const activeRuleCount = useMemo(
    () => config.rules.filter((r) => r.enabled).length,
    [config.rules]
  );

  return (
    <div className="mx-auto flex w-full max-w-[980px] flex-col gap-6 px-8 py-7">
      <PageHeader
        title="Spiele & Automatik"
        subtitle="Wechselt das Crosshair automatisch, sobald ein Spiel aus der Liste startet."
      >
        <AppButton
          icon={<Crosshair className="h-3.5 w-3.5" strokeWidth={1.75} />}
          onClick={() => setCaptureOpen(true)}
        >
          Spiel erfassen
        </AppButton>
        <AppButton
          variant="primary"
          icon={<Plus className="h-4 w-4" strokeWidth={2} />}
          onClick={openAddRule}
        >
          Regel hinzufügen
        </AppButton>
      </PageHeader>

      {/* Status & Auto-Mode grouped surface */}
      <GroupedSection title="Erkennung">
        <div className="divide-y divide-white/[0.06]">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="min-w-0">
              <div className="text-[14px] font-semibold text-[#F5F5F7]">{statusText}</div>
              <div className="mt-0.5 text-[12px] text-[#8E8E93]">
                {activeGameRuleId
                  ? `Simulierter Spielstart aktiv · ${activeRuleCount} von ${config.rules.length} Regeln aktiv`
                  : activeGameName
                    ? `Spiel erkannt · ${activeRuleCount} von ${config.rules.length} Regeln aktiv`
                    : config.autoMode
                      ? `Wartet auf ein bekanntes Spiel · ${activeRuleCount} von ${config.rules.length} Regeln aktiv`
                      : `Manueller Modus · ${activeRuleCount} von ${config.rules.length} Regeln bereit`}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {activeGameRuleId && (
                <AppButton size="sm" onClick={() => simulateGame(null)}>
                  Simulation beenden
                </AppButton>
              )}
              <AppButton size="sm" onClick={toggleOverlayTest}>
                {overlayVisible ? 'Overlay ausblenden' : 'Overlay testen'}
              </AppButton>
            </div>
          </div>

          <div className="p-4">
            <ToggleRow
              label="Automatische Spielerkennung"
              description="Aktiviert das zugeordnete Crosshair automatisch beim Spielstart."
              checked={config.autoMode}
              onChange={setAutoMode}
            />
          </div>
        </div>
      </GroupedSection>

      {/* Rules toolbar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div>
            <h2 className="text-[13px] font-semibold text-[#F5F5F7]">Spielregeln</h2>
            <p className="text-[11.5px] text-[#8E8E93]">
              Teilstring-Suche mit <span className="font-mono">|</span> für Alternativen oder{' '}
              <span className="font-mono">re:</span> für reguläre Ausdrücke.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-[220px]">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#636366]"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Regel oder Prozess testen …"
                className="h-[32px] w-full rounded-[8px] border border-white/[0.08] bg-[#161619] pr-7 pl-8 text-[12px] text-[#F5F5F7] placeholder-[#636366] outline-none focus:border-[#0A84FF]"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Suche leeren"
                  onClick={() => setSearchQuery('')}
                  className="absolute top-1/2 right-1.5 flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#8E8E93] hover:text-[#F5F5F7]"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <ArrowUpDown className="h-3.5 w-3.5 text-[#8E8E93]" strokeWidth={1.75} />
              <SelectField
                ariaLabel="Regeln sortieren"
                className="w-[150px]"
                options={[
                  { id: 'active', name: 'Aktiv zuerst' },
                  { id: 'name', name: 'Name (A–Z)' },
                ]}
                value={sortMode}
                onChange={(v) => setSortMode(v as RuleSortMode)}
              />
            </div>
          </div>
        </div>

        {/* Single-level Grouped Inset List of Rules (Zero nested cards!) */}
        <div className="overflow-hidden rounded-[14px] border border-white/[0.075] bg-[#161619]">
          {sortedRules.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-[13px] font-medium text-[#F5F5F7]">
                {searchQuery ? 'Keine passende Spielregel' : 'Noch keine Regeln angelegt'}
              </p>
              <p className="mt-1 text-[12px] text-[#8E8E93]">
                {searchQuery
                  ? 'Prüfe den Prozessnamen oder lege eine neue Regel an.'
                  : 'Erfasse ein Spiel oder füge manuell eine neue Regel hinzu.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {sortedRules.map((rule) => {
                const isRunning = activeGameRuleId === rule.id;
                return (
                  <motion.div
                    key={rule.id}
                    layout="position"
                    transition={{ duration: 0.18, ease: APPLE_EASE }}
                    className={`flex flex-wrap items-center gap-3 px-4 py-3.5 transition-colors hover:bg-white/[0.025] ${
                      rule.enabled ? '' : 'opacity-55'
                    }`}
                  >
                    <div className="min-w-[180px] flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-semibold text-[#F5F5F7]">
                          {rule.gameName}
                        </span>
                        {isRunning && (
                          <span className="text-[11px] font-medium text-[#30D158]">Läuft</span>
                        )}
                      </div>
                      <div className="mt-0.5 truncate font-mono text-[11px] text-[#8E8E93]">
                        {rule.pattern}
                      </div>
                    </div>

                    <SelectField
                      ariaLabel={`Profil für ${rule.gameName}`}
                      className="w-[215px]"
                      options={config.profiles.map((prof) => ({ id: prof.id, name: prof.name }))}
                      value={rule.profileId}
                      onChange={(profileId) => updateRule(rule.id, { profileId })}
                    />

                    <div className="flex items-center gap-1">
                      <IconButton
                        icon={
                          isRunning ? (
                            <Square className="h-3.5 w-3.5" strokeWidth={1.75} />
                          ) : (
                            <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                          )
                        }
                        title={isRunning ? 'Simulation stoppen' : 'Regel im Automatikmodus testen'}
                        active={isRunning}
                        disabled={!rule.enabled && !isRunning}
                        onClick={() => simulateGame(isRunning ? null : rule.id)}
                      />
                      <IconButton
                        icon={<Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />}
                        title="Regel bearbeiten"
                        onClick={() => openEditRule(rule)}
                      />
                      <IconButton
                        icon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
                        title="Regel löschen"
                        danger
                        onClick={() => removeRule(rule.id)}
                      />
                    </div>

                    <ToggleRow
                      ariaLabel={`Regel ${rule.gameName} aktivieren`}
                      checked={rule.enabled}
                      onChange={(enabled) => {
                        if (!enabled && isRunning) simulateGame(null);
                        updateRule(rule.id, { enabled });
                      }}
                    />
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <RuleDialog
        open={ruleDialogOpen}
        editMode={editingRule !== null}
        initialGameName={editingRule?.gameName ?? ''}
        initialPattern={editingRule?.pattern ?? ''}
        initialProfileId={editingRule?.profileId ?? config.activeProfileId}
        profiles={config.profiles}
        onClose={() => setRuleDialogOpen(false)}
        onSubmit={(gameName, pattern, profileId) => {
          if (editingRule) {
            updateRule(editingRule.id, { gameName, pattern, profileId });
          } else {
            addRule(gameName, pattern, profileId);
          }
        }}
      />

      <CaptureDialog
        open={captureOpen}
        profiles={config.profiles}
        defaultProfileId={config.activeProfileId}
        onClose={() => setCaptureOpen(false)}
        onChooseProcess={(pid, profileId) => addRuleFromProcess(pid, profileId)}
      />
    </div>
  );
};
