import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpDown,
  Check,
  Code2,
  Plus,
  Search,
  SlidersHorizontal,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  GAME_GROUP_ORDER,
  gameForPreset,
  isPresetId,
  profileSummaryLine,
  SHAPE_GROUP_ORDER,
  shapeForProfile,
  sizeMetricForProfile,
} from '../core/presets';
import { usePrismAim } from '../core/store';
import { countActiveSensors, type CrosshairProfile, type PresetSortMode } from '../core/types';
import { CrosshairCanvas } from '../components/CrosshairCanvas';
import { ConfirmDialog, TextPromptDialog } from '../components/Dialogs';
import { ShareCodeDialog } from '../components/ShareCodeDialog';
import { APPLE_EASE, APPLE_SPRING } from '../components/motion';
import { AppButton, PageHeader, SegmentedControl, SelectField } from '../components/Primitives';

type ScopeFilter = 'all' | 'favorites' | 'custom';

interface ProfileGroup {
  key: string;
  label: string;
  items: CrosshairProfile[];
}

export const PresetsPage: React.FC = () => {
  const {
    config,
    selectProfile,
    toggleFavorite,
    isFavorite,
    createProfile,
    deleteProfile,
    setPage,
  } = usePrismAim();

  const [scope, setScope] = useState<ScopeFilter>('all');
  const [gameFilter, setGameFilter] = useState<string>('Alle');
  const [sortMode, setSortMode] = useState<PresetSortMode>('grouped');
  const [searchQuery, setSearchQuery] = useState('');
  const [newProfileOpen, setNewProfileOpen] = useState(false);
  const [shareCodeOpen, setShareCodeOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<CrosshairProfile | null>(null);

  const availableGames = useMemo(() => {
    const set = new Set<string>();
    for (const p of config.profiles) {
      if (isPresetId(p.id)) set.add(gameForPreset(p.id));
    }
    const ordered = GAME_GROUP_ORDER.filter((g) => set.has(g));
    return ['Alle', ...ordered];
  }, [config.profiles]);

  const customCount = useMemo(
    () => config.profiles.filter((p) => !isPresetId(p.id)).length,
    [config.profiles]
  );

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return config.profiles.filter((p) => {
      if (scope === 'favorites' && !isFavorite(p.id)) return false;
      if (scope === 'custom' && isPresetId(p.id)) return false;
      if (scope === 'all' && gameFilter !== 'Alle' && gameForPreset(p.id) !== gameFilter) {
        return false;
      }

      if (q) {
        const sensorKeywords = countActiveSensors(p.sensors) > 0 ? 'sensoren dynamisch bloom ads' : '';
        const haystack = `${p.name} ${gameForPreset(p.id)} ${shapeForProfile(p)} ${p.color} ${sensorKeywords}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [config.profiles, scope, gameFilter, searchQuery, isFavorite]);

  const groups = useMemo<ProfileGroup[]>(() => {
    const favOrder = (a: CrosshairProfile, b: CrosshairProfile) => {
      const af = isFavorite(a.id) ? 0 : 1;
      const bf = isFavorite(b.id) ? 0 : 1;
      return af - bf;
    };

    if (sortMode === 'grouped' && gameFilter === 'Alle' && scope !== 'custom') {
      const map = new Map<string, CrosshairProfile[]>();
      for (const p of filteredProfiles) {
        const g = gameForPreset(p.id);
        const list = map.get(g) ?? [];
        list.push(p);
        map.set(g, list);
      }
      const order = ['Eigene', ...GAME_GROUP_ORDER.filter((g) => g !== 'Eigene')];
      return order
        .filter((g) => map.has(g))
        .map((g) => ({
          key: `game-${g}`,
          label: g === 'Eigene' ? 'Eigene Profile' : g,
          items: map.get(g)!,
        }));
    }

    if (sortMode === 'shape') {
      const map = new Map<string, CrosshairProfile[]>();
      for (const p of filteredProfiles) {
        const s = shapeForProfile(p);
        const list = map.get(s) ?? [];
        list.push(p);
        map.set(s, list);
      }
      return SHAPE_GROUP_ORDER.filter((s) => map.has(s)).map((s) => ({
        key: `shape-${s}`,
        label: s,
        items: map.get(s)!,
      }));
    }

    const sorted = [...filteredProfiles];
    if (sortMode === 'name') {
      sorted.sort((a, b) => a.name.localeCompare(b.name, 'de', { sensitivity: 'base' }));
    } else if (sortMode === 'favorites') {
      sorted.sort((a, b) => favOrder(a, b) || a.name.localeCompare(b.name, 'de'));
    } else if (sortMode === 'size') {
      sorted.sort((a, b) => sizeMetricForProfile(a) - sizeMetricForProfile(b));
    }

    return sorted.length > 0 ? [{ key: 'flat', label: '', items: sorted }] : [];
  }, [filteredProfiles, sortMode, gameFilter, scope, isFavorite]);

  const sortOptions: { id: PresetSortMode; name: string }[] = [
    { id: 'grouped', name: 'Nach Spiel gruppiert' },
    { id: 'shape', name: 'Nach Form gruppiert' },
    { id: 'favorites', name: 'Favoriten zuerst' },
    { id: 'name', name: 'Name (A–Z)' },
    { id: 'size', name: 'Größe (Kompakt → Groß)' },
    { id: 'recommended', name: 'Empfohlen' },
  ];

  return (
    <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-6 px-8 py-7">
      <PageHeader
        title="Crosshairs"
        subtitle="30 Vorlagen inklusive reaktiver Sensor-Profile — direkt im Designer oder der Arena anpassbar."
      >
        <AppButton
          icon={<Code2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
          onClick={() => setShareCodeOpen(true)}
        >
          Share-Code
        </AppButton>
        <AppButton
          variant="primary"
          icon={<Plus className="h-4 w-4" strokeWidth={2} />}
          onClick={() => setNewProfileOpen(true)}
        >
          Neues Profil
        </AppButton>
      </PageHeader>

      {/* Clean single-level control bar: Scope + Search + Sort */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedControl
            options={[
              { value: 'all', label: `Alle (${config.profiles.length})` },
              { value: 'favorites', label: `Favoriten (${config.favoriteIds.length})` },
              { value: 'custom', label: `Eigene (${customCount})` },
            ]}
            value={scope}
            onChange={(val) => {
              setScope(val as ScopeFilter);
              if (val !== 'all') setGameFilter('Alle');
            }}
          />

          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#636366]"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Crosshair, Spiel oder Form suchen …"
              className="h-[34px] w-full rounded-[9px] border border-white/[0.08] bg-[#161619] pr-8 pl-8.5 text-[12.5px] text-[#F5F5F7] placeholder-[#636366] outline-none transition-colors focus:border-[#0A84FF]"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Suche leeren"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 right-2 flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#8E8E93] hover:bg-white/[0.08] hover:text-[#F5F5F7]"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <ArrowUpDown className="h-3.5 w-3.5 text-[#8E8E93]" strokeWidth={1.75} />
            <SelectField
              ariaLabel="Sortierung"
              className="w-[205px]"
              options={sortOptions}
              value={sortMode}
              onChange={(id) => setSortMode(id as PresetSortMode)}
            />
          </div>
        </div>

        {/* Clean text-tab game filter strip (visible when scope === 'all') */}
        <AnimatePresence initial={false}>
          {scope === 'all' && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: APPLE_EASE }}
              className="flex flex-wrap items-center gap-1 border-b border-white/[0.07] pb-2"
            >
              {availableGames.map((game) => {
                const selected = gameFilter === game;
                return (
                  <button
                    key={game}
                    type="button"
                    onClick={() => setGameFilter(game)}
                    className={`relative cursor-pointer whitespace-nowrap rounded-[7px] px-2.5 py-1.5 text-[12px] font-medium transition-colors duration-150 ${
                      selected ? 'text-[#F5F5F7]' : 'text-[#8E8E93] hover:text-[#D1D1D6]'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="game-filter-indicator"
                        transition={APPLE_SPRING}
                        className="absolute inset-0 rounded-[7px] bg-white/[0.09]"
                      />
                    )}
                    <span className="relative z-10">{game}</span>
                  </button>
                );
              })}
              <div className="flex-1" />
              <span className="text-[11.5px] tabular-nums text-[#636366]">
                {filteredProfiles.length} {filteredProfiles.length === 1 ? 'Profil' : 'Profile'}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Empty State */}
      {groups.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[14px] border border-white/[0.07] bg-[#161619] px-6 py-16 text-center">
          <p className="text-[14px] font-medium text-[#F5F5F7]">
            {scope === 'favorites'
              ? 'Noch keine Favoriten markiert'
              : scope === 'custom'
                ? 'Noch keine eigenen Crosshairs'
                : 'Keine passenden Crosshairs gefunden'}
          </p>
          <p className="mt-1 max-w-sm text-[12.5px] text-[#8E8E93]">
            {scope === 'favorites'
              ? 'Markiere deine liebsten Crosshairs mit dem Stern für schnellen Zugriff.'
              : scope === 'custom'
                ? 'Erstelle ein neues Profil oder dupliziere ein Preset im Designer.'
                : 'Passe Suchbegriff oder Filter an, um alle Profile anzuzeigen.'}
          </p>
          <div className="mt-4 flex items-center gap-2">
            {(searchQuery || gameFilter !== 'Alle' || scope !== 'all') && (
              <AppButton
                onClick={() => {
                  setSearchQuery('');
                  setGameFilter('Alle');
                  setScope('all');
                }}
              >
                Filter zurücksetzen
              </AppButton>
            )}
            <AppButton
              variant="primary"
              icon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => setNewProfileOpen(true)}
            >
              Neues Profil
            </AppButton>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-7 pb-6">
          {groups.map((group) => (
            <section key={group.key} className="flex flex-col gap-3">
              {group.label && (
                <div className="flex items-baseline justify-between border-b border-white/[0.06] pb-1.5">
                  <h2 className="text-[13.5px] font-semibold tracking-[-0.01em] text-[#F5F5F7]">
                    {group.label}
                  </h2>
                  <span className="text-[11.5px] tabular-nums text-[#636366]">
                    {group.items.length}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((profile) => {
                  const isActive = config.activeProfileId === profile.id;
                  const fav = isFavorite(profile.id);
                  const custom = !isPresetId(profile.id);
                  const game = gameForPreset(profile.id);

                  return (
                    <motion.div
                      key={profile.id}
                      layout="position"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, ease: APPLE_EASE }}
                      onClick={() => selectProfile(profile.id)}
                      onDoubleClick={() => {
                        selectProfile(profile.id);
                        setPage('designer');
                      }}
                      className={`group relative flex cursor-pointer flex-col overflow-hidden rounded-[14px] border transition-colors duration-150 ${
                        isActive
                          ? 'border-[#0A84FF] bg-[#1A1A1F]'
                          : 'border-white/[0.075] bg-[#161619] hover:border-white/[0.15] hover:bg-[#1A1A1E]'
                      }`}
                    >
                      {/* Quiet dark crosshair stage */}
                      <div className="relative flex h-[112px] w-full items-center justify-center bg-[#0F0F12]">
                        <div className="pointer-events-none absolute h-[1px] w-14 bg-white/[0.08]" />
                        <div className="pointer-events-none absolute h-14 w-[1px] bg-white/[0.08]" />

                        <div className="transition-transform duration-200 ease-out group-hover:scale-105">
                          <CrosshairCanvas profile={profile} zoom={2} />
                        </div>

                        {/* Top-right quiet affordances */}
                        <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                          <button
                            type="button"
                            title={fav ? 'Aus Favoriten entfernen' : 'Als Favorit merken'}
                            aria-label={fav ? 'Aus Favoriten entfernen' : 'Als Favorit merken'}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavorite(profile.id);
                            }}
                            className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-[7px] transition-all duration-150 ${
                              fav
                                ? 'text-[#FFD60A] opacity-100 hover:bg-white/[0.08]'
                                : 'text-[#8E8E93] opacity-0 group-hover:opacity-100 hover:bg-white/[0.08] hover:text-[#F5F5F7]'
                            }`}
                          >
                            <Star
                              className="h-3.5 w-3.5"
                              strokeWidth={1.75}
                              fill={fav ? 'currentColor' : 'none'}
                            />
                          </button>

                          {isActive && (
                            <motion.span
                              initial={{ scale: 0.6, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={APPLE_SPRING}
                              className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0A84FF] text-white"
                            >
                              <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                            </motion.span>
                          )}
                        </div>
                      </div>

                      {/* Clean unboxed metadata + single action */}
                      <div className="flex items-center justify-between gap-2 px-3.5 py-3">
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-semibold text-[#F5F5F7]">
                            {profile.name}
                          </div>
                          <div className="mt-0.5 truncate text-[11.5px] tabular-nums text-[#8E8E93]">
                            {group.label === game || (group.label === 'Eigene Profile' && game === 'Eigene')
                              ? ''
                              : `${game} · `}
                            {countActiveSensors(profile.sensors) > 0
                              ? `${countActiveSensors(profile.sensors)} ${countActiveSensors(profile.sensors) === 1 ? 'Sensor' : 'Sensoren'} · `
                              : ''}
                            {profileSummaryLine(profile)}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          {custom && (
                            <button
                              type="button"
                              title="Profil löschen"
                              aria-label="Profil löschen"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPendingDelete(profile);
                              }}
                              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[7px] text-[#8E8E93] opacity-0 transition-all duration-150 group-hover:opacity-100 hover:bg-[#FF453A]/15 hover:text-[#FF6961]"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                          )}
                          <button
                            type="button"
                            title="Im Designer bearbeiten"
                            onClick={(e) => {
                              e.stopPropagation();
                              selectProfile(profile.id);
                              setPage('designer');
                            }}
                            className="flex h-7 cursor-pointer items-center gap-1 rounded-[7px] px-2 text-[11.5px] font-medium text-[#AEAEB2] transition-colors duration-150 hover:bg-white/[0.08] hover:text-[#F5F5F7]"
                          >
                            <SlidersHorizontal className="h-3 w-3" strokeWidth={1.75} />
                            <span>Anpassen</span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      <ShareCodeDialog open={shareCodeOpen} onClose={() => setShareCodeOpen(false)} />

      <TextPromptDialog
        open={newProfileOpen}
        title="Neues Profil"
        label="Name des Crosshairs"
        placeholder="z. B. Mein Headshot Cross"
        submitLabel="Erstellen & bearbeiten"
        onClose={() => setNewProfileOpen(false)}
        onSubmit={(name) => createProfile(name, true)}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Profil löschen?"
        description={
          pendingDelete
            ? `„${pendingDelete.name}“ wird dauerhaft entfernt. Zugeordnete Spielregeln wechseln automatisch auf das nächste Profil.`
            : ''
        }
        confirmLabel="Löschen"
        danger
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) deleteProfile(pendingDelete.id);
        }}
      />
    </div>
  );
};
