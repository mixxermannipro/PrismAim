import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Clipboard,
  Code2,
  Columns2,
  Copy,
  Crosshair,
  Download,
  Pencil,
  Plus,
  Redo2,
  RotateCcw,
  Target,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import { gameForPreset, isPresetId } from '../core/presets';
import { CrosshairSensorEngine } from '../core/sensors';
import { usePrismAim } from '../core/store';
import {
  countActiveSensors,
  hasActiveSensors,
  NEUTRAL_SENSOR_FRAME,
  normalizeHexColor,
  type SensorRenderFrame,
} from '../core/types';
import { CrosshairCanvas } from '../components/CrosshairCanvas';
import { ConfirmDialog, TextPromptDialog } from '../components/Dialogs';
import { APPLE_SPRING } from '../components/motion';
import {
  AppButton,
  ColorSwatch,
  GroupedSection,
  IconButton,
  LabeledSlider,
  PageHeader,
  SegmentedControl,
  SelectField,
  ToggleRow,
} from '../components/Primitives';
import { ProShapesCard } from '../components/ProShapesCard';
import { SensorsPanel } from '../components/SensorsPanel';
import { ShareCodeDialog } from '../components/ShareCodeDialog';

const ContrastBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#5E8CB6';
      ctx.fillRect(0, 0, w / 2, h / 2);
      ctx.fillStyle = '#B89E78';
      ctx.fillRect(w / 2, 0, w / 2, h / 2);
      ctx.fillStyle = '#1D291C';
      ctx.fillRect(0, h / 2, w / 2, h / 2);
      ctx.fillStyle = '#E4E4E8';
      ctx.fillRect(w / 2, h / 2, w / 2, h / 2);

      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      for (let x = 0; x < w; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />;
};

const STAGE_LUMINANCE: Record<'dark' | 'light' | 'contrast', number> = {
  dark: 0.06,
  light: 0.9,
  contrast: 0.56,
};

export const DesignerPage: React.FC = () => {
  const {
    config,
    activeProfile: p,
    overlayVisible,
    monitors,
    canUndo,
    canRedo,
    undoProfileEdit,
    redoProfileEdit,
    isPresetModified,
    resetSinglePreset,
    selectProfile,
    updateActiveProfile,
    compareProfileId,
    setCompareProfileId,
    createProfile,
    duplicateProfile,
    deleteProfile,
    importProfileJson,
    exportProfileJson,
    setMonitorName,
    setPage,
    showToast,
  } = usePrismAim();

  const [stageMode, setStageMode] = useState<'dark' | 'light' | 'contrast'>('dark');
  const [previewZoom, setPreviewZoom] = useState<'1' | '2' | '3'>('2');
  const [showCenterGuide, setShowCenterGuide] = useState(true);
  const [simulateTargetLock, setSimulateTargetLock] = useState(false);

  const [hexInput, setHexInput] = useState(p.color.toLowerCase());
  const [outlineHexInput, setOutlineHexInput] = useState(p.outlineColor.toLowerCase());

  const [newOpen, setNewOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Live Interactive Sensor Simulation for Preview Stage
  const engineRef = useRef(new CrosshairSensorEngine());
  const compareEngineRef = useRef(new CrosshairSensorEngine());
  const sensorsRef = useRef(p.sensors);
  sensorsRef.current = p.sensors;

  const compareProfile = useMemo(() => {
    if (!compareProfileId) return null;
    return config.profiles.find((prof) => prof.id === compareProfileId) ?? null;
  }, [compareProfileId, config.profiles]);

  const compareSensorsRef = useRef(compareProfile?.sensors ?? null);
  compareSensorsRef.current = compareProfile?.sensors ?? null;

  const stageLumRef = useRef(STAGE_LUMINANCE[stageMode]);
  stageLumRef.current = STAGE_LUMINANCE[stageMode];

  const simTargetRef = useRef(simulateTargetLock);
  simTargetRef.current = simulateTargetLock;

  const inputRef = useRef({
    firing: false,
    ads: false,
    keysDown: new Set<string>(),
    lastPointerX: 0,
    lastPointerY: 0,
    lastPointerTime: 0,
    velocity: 0,
  });

  const [sensorFrame, setSensorFrame] = useState<SensorRenderFrame>(() => ({
    ...NEUTRAL_SENSOR_FRAME,
    sceneLuminance: STAGE_LUMINANCE.dark,
  }));
  const [compareSensorFrame, setCompareSensorFrame] = useState<SensorRenderFrame>(() => ({
    ...NEUTRAL_SENSOR_FRAME,
    sceneLuminance: STAGE_LUMINANCE.dark,
  }));

  const sensorsActive = hasActiveSensors(p.sensors) || p.sensors.hitmarkerEnabled;
  const activeSensorCount = countActiveSensors(p.sensors);

  // Keyboard listener for WASD / Shift / Space preview testing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'a' || k === 's' || k === 'd') {
        inputRef.current.keysDown.add(k);
      } else if (k === 'shift') {
        inputRef.current.ads = true;
      } else if (e.code === 'Space' && sensorsRef.current.firingBloomEnabled) {
        e.preventDefault();
        inputRef.current.firing = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'a' || k === 's' || k === 'd') {
        inputRef.current.keysDown.delete(k);
      } else if (k === 'shift') {
        inputRef.current.ads = false;
      } else if (e.code === 'Space') {
        inputRef.current.firing = false;
      }
    };

    const onBlur = () => {
      inputRef.current.firing = false;
      inputRef.current.ads = false;
      inputRef.current.keysDown.clear();
      inputRef.current.velocity = 0;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Smooth 60fps Sensor RAF Loop (only mutates React state when frame visually changes)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let prevSig = '';
    let prevCompSig = '';

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Decay pointer velocity smoothly when mouse stops
      if (now - inputRef.current.lastPointerTime > 36) {
        inputRef.current.velocity *= Math.exp(-16 * dt);
        if (inputRef.current.velocity < 8) inputRef.current.velocity = 0;
      }

      const sensorInput = {
        firing: inputRef.current.firing,
        ads: inputRef.current.ads,
        moving: inputRef.current.keysDown.size > 0,
        mouseVelocityPxPerSec: inputRef.current.velocity,
        sceneLuminance: stageLumRef.current,
        targetLocked: simTargetRef.current,
      };

      const nextFrame = engineRef.current.step(dt, sensorsRef.current, sensorInput);
      const sig = `${nextFrame.dynamicGapOffset.toFixed(2)}|${nextFrame.adsFactor.toFixed(2)}|${nextFrame.sceneLuminance.toFixed(2)}|${nextFrame.targetLocked ? 1 : 0}|${nextFrame.hitmarkerAlpha.toFixed(2)}`;
      if (sig !== prevSig) {
        prevSig = sig;
        setSensorFrame(nextFrame);
      }

      if (compareSensorsRef.current) {
        const compFrame = compareEngineRef.current.step(dt, compareSensorsRef.current, sensorInput);
        const compSig = `${compFrame.dynamicGapOffset.toFixed(2)}|${compFrame.adsFactor.toFixed(2)}|${compFrame.sceneLuminance.toFixed(2)}|${compFrame.targetLocked ? 1 : 0}|${compFrame.hitmarkerAlpha.toFixed(2)}`;
        if (compSig !== prevCompSig) {
          prevCompSig = compSig;
          setCompareSensorFrame(compFrame);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const triggerTestPulse = useCallback(() => {
    engineRef.current.triggerShot(sensorsRef.current);
    engineRef.current.triggerHitmarker(sensorsRef.current);
    if (compareSensorsRef.current) {
      compareEngineRef.current.triggerShot(compareSensorsRef.current);
      compareEngineRef.current.triggerHitmarker(compareSensorsRef.current);
    }
  }, []);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Don't hijack clicks on stage controls
    if ((e.target as HTMLElement).closest('button, select, input')) return;
    if (e.button === 0) {
      inputRef.current.firing = true;
      triggerTestPulse();
    } else if (e.button === 2) {
      inputRef.current.ads = true;
    }
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button === 0) inputRef.current.firing = false;
    if (e.button === 2) inputRef.current.ads = false;
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const now = performance.now();
    const dt = (now - inputRef.current.lastPointerTime) / 1000;
    if (inputRef.current.lastPointerTime > 0 && dt > 0.001 && dt < 0.2) {
      const dx = e.clientX - inputRef.current.lastPointerX;
      const dy = e.clientY - inputRef.current.lastPointerY;
      const speed = Math.hypot(dx, dy) / dt;
      inputRef.current.velocity = inputRef.current.velocity * 0.45 + speed * 0.55;
    }
    inputRef.current.lastPointerX = e.clientX;
    inputRef.current.lastPointerY = e.clientY;
    inputRef.current.lastPointerTime = now;
  };

  useEffect(() => {
    setHexInput(p.color.toLowerCase());
  }, [p.color, p.id]);

  useEffect(() => {
    setOutlineHexInput(p.outlineColor.toLowerCase());
  }, [p.outlineColor, p.id]);

  const commitMainHex = () => {
    const parsed = normalizeHexColor(hexInput, '');
    if (parsed) {
      updateActiveProfile({ color: parsed });
      setHexInput(parsed.toLowerCase());
    } else {
      setHexInput(p.color.toLowerCase());
    }
  };

  const commitOutlineHex = () => {
    const parsed = normalizeHexColor(outlineHexInput, '');
    if (parsed) {
      updateActiveProfile({ outlineColor: parsed });
      setOutlineHexInput(parsed.toLowerCase());
    } else {
      setOutlineHexInput(p.outlineColor.toLowerCase());
    }
  };

  const handleExport = () => {
    const json = exportProfileJson(p.id);
    if (!json) return;
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName =
      p.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'crosshair';
    a.href = url;
    a.download = `${safeName}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`„${safeName}.json“ exportiert`);
  };

  const handleCopyJson = async () => {
    const json = exportProfileJson(p.id);
    if (!json) return;
    try {
      await navigator.clipboard.writeText(json);
      showToast('Profil-JSON kopiert');
    } catch {
      showToast('Zwischenablage nicht verfügbar');
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        importProfileJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const toggleCompare = () => {
    if (compareProfileId) {
      setCompareProfileId(null);
    } else {
      const other = config.profiles.find((prof) => prof.id !== p.id) ?? config.profiles[0];
      if (other) setCompareProfileId(other.id);
    }
  };

  const monitorOptions = [
    { id: '', name: 'Primärmonitor (automatisch)' },
    ...monitors.map((m) => ({ id: m, name: m })),
  ];

  const isPreset = isPresetId(p.id);
  const modified = isPresetModified(p.id);
  const reservePad =
    p.sensors.firingBloomEnabled ||
    p.sensors.movementSensorEnabled ||
    p.sensors.velocitySensorEnabled
      ? 24
      : 4;

  return (
    <div className="mx-auto flex w-full max-w-[1220px] flex-col gap-6 px-8 py-7">
      <PageHeader
        title="Designer"
        subtitle="Änderungen und Sensoren wirken sofort in Vorschau, Arena und Overlay."
      >
        <div className="flex items-center gap-1">
          <IconButton
            icon={<Undo2 className="h-4 w-4" strokeWidth={1.75} />}
            title="Rückgängig (⌘Z / Strg+Z)"
            disabled={!canUndo}
            onClick={undoProfileEdit}
          />
          <IconButton
            icon={<Redo2 className="h-4 w-4" strokeWidth={1.75} />}
            title="Wiederholen (⇧⌘Z / Strg+Umschalt+Z)"
            disabled={!canRedo}
            onClick={redoProfileEdit}
          />
        </div>
        <AppButton
          icon={<Target className="h-3.5 w-3.5" strokeWidth={1.75} />}
          onClick={() => setPage('arena')}
        >
          In Arena testen
        </AppButton>
        <AppButton
          variant="primary"
          icon={<Plus className="h-4 w-4" strokeWidth={2} />}
          onClick={() => setNewOpen(true)}
        >
          Neues Profil
        </AppButton>
      </PageHeader>

      {/* Split Studio Workspace: Sticky Preview Left, Scrollable Inspector Right */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_408px]">
        {/* Left: Sticky Preview Canvas + Profile Bar */}
        <div className="flex flex-col gap-3.5 xl:sticky xl:top-7">
          {/* Compact Profile Toolbar */}
          <div className="flex flex-wrap items-center gap-2 rounded-[12px] border border-white/[0.075] bg-[#161619] px-3 py-2">
            <SelectField
              ariaLabel="Aktives Profil wählen"
              className="min-w-[180px] flex-1"
              options={config.profiles.map((prof) => ({ id: prof.id, name: prof.name }))}
              value={config.activeProfileId}
              onChange={selectProfile}
            />

            <span className="hidden px-1 text-[11.5px] text-[#8E8E93] sm:inline">
              {isPreset ? gameForPreset(p.id) : 'Eigenes'}
            </span>

            <div className="flex items-center gap-0.5">
              <IconButton
                icon={<Columns2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
                title={compareProfile ? 'A/B-Vergleich beenden' : 'A/B-Vergleich aktivieren'}
                active={Boolean(compareProfile)}
                onClick={toggleCompare}
              />
              {modified && (
                <IconButton
                  icon={<RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />}
                  title="Preset auf Standardwerte zurücksetzen"
                  onClick={() => resetSinglePreset(p.id)}
                />
              )}
              <IconButton
                icon={<Copy className="h-3.5 w-3.5" strokeWidth={1.75} />}
                title="Profil duplizieren"
                onClick={() => duplicateProfile(p.id)}
              />
              <IconButton
                icon={<Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />}
                title="Umbenennen"
                onClick={() => setRenameOpen(true)}
              />
              <IconButton
                icon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
                title="Löschen"
                danger
                disabled={config.profiles.length <= 1}
                onClick={() => setDeleteOpen(true)}
              />
            </div>
          </div>

          {/* Optional Compare Profile Selector Bar */}
          {compareProfile && (
            <div className="flex items-center justify-between gap-3 rounded-[11px] border border-white/[0.07] bg-[#141417] px-3 py-2">
              <span className="text-[12px] font-medium text-[#8E8E93]">Vergleich (Rechts)</span>
              <SelectField
                ariaLabel="Vergleichsprofil wählen"
                className="w-[240px]"
                options={config.profiles.map((prof) => ({ id: prof.id, name: prof.name }))}
                value={compareProfile.id}
                onChange={(id) => setCompareProfileId(id)}
              />
            </div>
          )}

          {/* Live Interactive Preview Stage */}
          <div
            onPointerDown={handleStagePointerDown}
            onPointerUp={handleStagePointerUp}
            onPointerLeave={() => {
              inputRef.current.firing = false;
              inputRef.current.ads = false;
            }}
            onPointerMove={handleStagePointerMove}
            onContextMenu={(e) => e.preventDefault()}
            className="relative flex h-[360px] w-full cursor-crosshair flex-col overflow-hidden rounded-[16px] border border-white/[0.08] xl:h-[440px]"
          >
            {stageMode === 'dark' && <div className="absolute inset-0 bg-[#0E0E11]" />}
            {stageMode === 'light' && <div className="absolute inset-0 bg-[#E5E5EA]" />}
            {stageMode === 'contrast' && <ContrastBackground />}

            {/* Split or Single Crosshair Viewport */}
            {compareProfile ? (
              <div className="pointer-events-none absolute inset-0 grid grid-cols-2">
                {/* Left: Active */}
                <div className="relative flex items-center justify-center border-r border-white/[0.12]">
                  {showCenterGuide && (
                    <>
                      <div
                        className={`absolute h-[1px] w-16 ${
                          stageMode === 'light' ? 'bg-black/[0.10]' : 'bg-white/[0.08]'
                        }`}
                      />
                      <div
                        className={`absolute h-16 w-[1px] ${
                          stageMode === 'light' ? 'bg-black/[0.10]' : 'bg-white/[0.08]'
                        }`}
                      />
                    </>
                  )}
                  <CrosshairCanvas
                    profile={p}
                    zoom={Number(previewZoom)}
                    sensorFrame={sensorFrame}
                    reserveDynamicPad={reservePad}
                  />
                  <span
                    className={`absolute bottom-14 text-[11px] font-medium ${
                      stageMode === 'light' ? 'text-[#48484A]' : 'text-[#8E8E93]'
                    }`}
                  >
                    {p.name}
                  </span>
                </div>

                {/* Right: Compare */}
                <div className="relative flex items-center justify-center">
                  {showCenterGuide && (
                    <>
                      <div
                        className={`absolute h-[1px] w-16 ${
                          stageMode === 'light' ? 'bg-black/[0.10]' : 'bg-white/[0.08]'
                        }`}
                      />
                      <div
                        className={`absolute h-16 w-[1px] ${
                          stageMode === 'light' ? 'bg-black/[0.10]' : 'bg-white/[0.08]'
                        }`}
                      />
                    </>
                  )}
                  <CrosshairCanvas
                    profile={compareProfile}
                    zoom={Number(previewZoom)}
                    sensorFrame={compareSensorFrame}
                    reserveDynamicPad={24}
                  />
                  <span
                    className={`absolute bottom-14 text-[11px] font-medium ${
                      stageMode === 'light' ? 'text-[#48484A]' : 'text-[#8E8E93]'
                    }`}
                  >
                    {compareProfile.name}
                  </span>
                </div>
              </div>
            ) : (
              <>
                {showCenterGuide && (
                  <>
                    <div
                      className={`pointer-events-none absolute top-1/2 left-1/2 h-[1px] w-24 -translate-x-1/2 -translate-y-1/2 ${
                        stageMode === 'light' ? 'bg-black/[0.10]' : 'bg-white/[0.08]'
                      }`}
                    />
                    <div
                      className={`pointer-events-none absolute top-1/2 left-1/2 h-24 w-[1px] -translate-x-1/2 -translate-y-1/2 ${
                        stageMode === 'light' ? 'bg-black/[0.10]' : 'bg-white/[0.08]'
                      }`}
                    />
                  </>
                )}

                <motion.div
                  animate={{ x: p.offsetX, y: p.offsetY }}
                  transition={APPLE_SPRING}
                  className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                >
                  <CrosshairCanvas
                    profile={p}
                    zoom={Number(previewZoom)}
                    sensorFrame={sensorFrame}
                    reserveDynamicPad={reservePad}
                  />
                </motion.div>
              </>
            )}

            {/* Quiet top metadata line */}
            <div className="relative z-10 flex items-center justify-between gap-2 px-4 pt-3.5">
              <span
                className={`text-[11.5px] font-medium ${
                  stageMode === 'light' ? 'text-[#48484A]' : 'text-[#8E8E93]'
                }`}
              >
                {compareProfile
                  ? 'A/B-Vergleich'
                  : overlayVisible
                    ? 'Overlay aktiv'
                    : 'Live-Vorschau'}
                {activeSensorCount > 0 && (
                  <span className="ml-2 font-mono tabular-nums">
                    · {activeSensorCount} {activeSensorCount === 1 ? 'Sensor' : 'Sensoren'}
                  </span>
                )}
                {!compareProfile && (p.offsetX !== 0 || p.offsetY !== 0) && (
                  <span className="ml-2 font-mono tabular-nums">
                    ({p.offsetX > 0 ? `+${p.offsetX}` : p.offsetX},{' '}
                    {p.offsetY > 0 ? `+${p.offsetY}` : p.offsetY} px)
                  </span>
                )}
              </span>

              <div className="flex items-center gap-3">
                {p.sensors.targetLockEnabled && (
                  <button
                    type="button"
                    onClick={() => setSimulateTargetLock((v) => !v)}
                    className={`cursor-pointer text-[11px] font-medium transition-colors ${
                      simulateTargetLock
                        ? 'text-[#FF453A]'
                        : stageMode === 'light'
                          ? 'text-[#636366] hover:text-[#1C1C1E]'
                          : 'text-[#8E8E93] hover:text-[#F5F5F7]'
                    }`}
                  >
                    {simulateTargetLock ? 'Ziel: Erfasst' : 'Ziel testen'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowCenterGuide((v) => !v)}
                  className={`cursor-pointer text-[11px] font-medium transition-colors ${
                    stageMode === 'light'
                      ? 'text-[#636366] hover:text-[#1C1C1E]'
                      : 'text-[#8E8E93] hover:text-[#F5F5F7]'
                  }`}
                >
                  {showCenterGuide ? 'Hilfslinien aus' : 'Hilfslinien ein'}
                </button>
              </div>
            </div>

            <div className="flex-1" />

            {/* Bottom Stage Controls */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-3.5 pb-3.5">
              <div className="flex items-center gap-2">
                <SegmentedControl
                  size="sm"
                  options={[
                    { value: '1', label: '1×' },
                    { value: '2', label: '2×' },
                    { value: '3', label: '3×' },
                  ]}
                  value={previewZoom}
                  onChange={(v) => setPreviewZoom(v as '1' | '2' | '3')}
                />
                {sensorsActive && (
                  <AppButton
                    size="sm"
                    icon={<Crosshair className="h-3 w-3" strokeWidth={2} />}
                    onClick={triggerTestPulse}
                  >
                    Schuss
                  </AppButton>
                )}
              </div>

              <SegmentedControl
                size="sm"
                options={[
                  { value: 'dark', label: 'Dunkel' },
                  { value: 'light', label: 'Hell' },
                  { value: 'contrast', label: 'Kontrast' },
                ]}
                value={stageMode}
                onChange={(v) => setStageMode(v as 'dark' | 'light' | 'contrast')}
              />
            </div>
          </div>

          {/* Quiet Sensor Interaction Hint + Share / Import / Export Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <span className="text-[11.5px] text-[#636366]">
              {activeSensorCount > 0
                ? 'Linksklick: Schuss · Rechtsklick: ADS · WASD: Bewegung'
                : config.monitorName === ''
                  ? 'Primärmonitor'
                  : config.monitorName}
            </span>
            <div className="flex flex-wrap items-center gap-1">
              <AppButton
                size="sm"
                variant="ghost"
                icon={<Code2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
                onClick={() => setShareOpen(true)}
              >
                Share-Code
              </AppButton>
              <AppButton
                size="sm"
                variant="ghost"
                icon={<Clipboard className="h-3.5 w-3.5" strokeWidth={1.75} />}
                onClick={handleCopyJson}
              >
                JSON
              </AppButton>
              <AppButton
                size="sm"
                variant="ghost"
                icon={<Upload className="h-3.5 w-3.5" strokeWidth={1.75} />}
                onClick={() => fileInputRef.current?.click()}
              >
                Import
              </AppButton>
              <AppButton
                size="sm"
                variant="ghost"
                icon={<Download className="h-3.5 w-3.5" strokeWidth={1.75} />}
                onClick={handleExport}
              >
                Export
              </AppButton>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleImportFile}
              />
            </div>
          </div>
        </div>

        {/* Right: Clean Apple Inspector Stack */}
        <div className="flex flex-col gap-5 pb-8">
          {/* Kern */}
          <GroupedSection title="Kern" description="Farbe, Proportionen und Grundform">
            <div className="divide-y divide-white/[0.06]">
              {/* Color Row */}
              <div className="flex flex-wrap items-center gap-2.5 p-4">
                {['#00FFFF', '#FFFFFF', '#00FF00', '#FFFF00', '#FF2A2A', '#FF00FF'].map((hex) => (
                  <ColorSwatch
                    key={hex}
                    color={hex}
                    selected={p.color.toLowerCase() === hex.toLowerCase()}
                    onClick={() => updateActiveProfile({ color: hex })}
                  />
                ))}
                <label
                  title="Eigene Farbe wählen"
                  className="relative flex h-[22px] w-[22px] cursor-pointer items-center justify-center overflow-hidden rounded-full ring-1 ring-white/25 transition-transform hover:scale-110"
                  style={{
                    background:
                      'conic-gradient(#FF3B30, #FFD60A, #30D158, #0A84FF, #BF5AF2, #FF3B30)',
                  }}
                >
                  <input
                    type="color"
                    value={p.color}
                    onChange={(e) => updateActiveProfile({ color: e.target.value })}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    aria-label="Freie Farbwahl"
                  />
                </label>

                <div className="flex-1" />

                <input
                  type="text"
                  value={hexInput}
                  onChange={(e) => setHexInput(e.target.value)}
                  onBlur={commitMainHex}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitMainHex();
                  }}
                  aria-label="Crosshair Farbe Hex"
                  className="h-[28px] w-[86px] rounded-[7px] border border-white/[0.09] bg-[#111114] px-2 text-center font-mono text-[11.5px] text-[#F5F5F7] outline-none transition-colors focus:border-[#0A84FF]"
                />
              </div>

              {/* Dimension Sliders */}
              <div className="flex flex-col gap-3.5 p-4">
                <LabeledSlider
                  label={p.linkedLength ? 'Länge' : 'Länge X'}
                  min={0}
                  max={40}
                  value={p.lengthX}
                  onChange={(val) =>
                    updateActiveProfile(
                      p.linkedLength ? { lengthX: val, lengthY: val } : { lengthX: val }
                    )
                  }
                />
                <LabeledSlider
                  label="Stärke"
                  min={1}
                  max={12}
                  value={p.thickness}
                  onChange={(thickness) => updateActiveProfile({ thickness })}
                />
                <LabeledSlider
                  label="Abstand"
                  min={0}
                  max={40}
                  value={p.gap}
                  onChange={(gap) => updateActiveProfile({ gap })}
                />
              </div>

              {/* Core Switches */}
              <div className="flex flex-col gap-3.5 p-4">
                <ToggleRow
                  label="T-Form"
                  description="Obere Linie ausblenden"
                  checked={p.crossEnabled && !p.showTopLine}
                  onChange={(checked) => {
                    if (checked) {
                      updateActiveProfile({ crossEnabled: true, showTopLine: false });
                    } else {
                      updateActiveProfile({ showTopLine: true });
                    }
                  }}
                />
                <ToggleRow
                  label="Center-Punkt"
                  checked={p.dotEnabled}
                  onChange={(dotEnabled) => updateActiveProfile({ dotEnabled })}
                />
                <ToggleRow
                  label="Kontur"
                  description="Dunkler Rand für besseren Kontrast"
                  checked={p.outlineEnabled}
                  onChange={(outlineEnabled) => updateActiveProfile({ outlineEnabled })}
                />
              </div>
            </div>
          </GroupedSection>

          {/* Sensoren & Dynamik */}
          <SensorsPanel />

          {/* Erweitert */}
          <GroupedSection
            title="Erweitert"
            description="X/Y getrennt, abgerundete Enden, Rotation, Deckkraft und Position"
            collapsible
            defaultExpanded={false}
          >
            <div className="divide-y divide-white/[0.06]">
              <div className="flex flex-col gap-3.5 p-4">
                <ToggleRow
                  label="Kreuz aktiv"
                  checked={p.crossEnabled}
                  onChange={(crossEnabled) => updateActiveProfile({ crossEnabled })}
                />
                <ToggleRow
                  label="Abgerundete Enden"
                  description="Weiche, abgerundete Balken- und Linienenden"
                  checked={p.roundedCaps}
                  onChange={(roundedCaps) => updateActiveProfile({ roundedCaps })}
                />
                <ToggleRow
                  label="Linie X/Y getrennt"
                  checked={!p.linkedLength}
                  onChange={(unlinked) =>
                    updateActiveProfile(
                      unlinked
                        ? { linkedLength: false }
                        : { linkedLength: true, lengthY: p.lengthX }
                    )
                  }
                />
                {!p.linkedLength && (
                  <LabeledSlider
                    label="Länge Y"
                    min={0}
                    max={40}
                    value={p.lengthY}
                    onChange={(lengthY) => updateActiveProfile({ lengthY })}
                  />
                )}
                <ToggleRow
                  label="X-Form (Rotation)"
                  checked={p.xForm}
                  onChange={(xForm) =>
                    updateActiveProfile(
                      xForm && p.rotation === 0 ? { xForm, rotation: 45 } : { xForm }
                    )
                  }
                />
                {p.xForm && (
                  <LabeledSlider
                    label="Winkel"
                    min={0}
                    max={90}
                    value={p.rotation}
                    suffix="°"
                    onChange={(rotation) => updateActiveProfile({ rotation })}
                  />
                )}
              </div>

              <div className="p-4">
                <LabeledSlider
                  label="Gesamt-Deckkraft"
                  min={10}
                  max={100}
                  value={p.opacity}
                  suffix="%"
                  onChange={(opacity) => updateActiveProfile({ opacity })}
                />
              </div>

              {p.outlineEnabled && (
                <div className="flex flex-col gap-3.5 p-4">
                  <LabeledSlider
                    label="Konturstärke"
                    min={1}
                    max={4}
                    value={p.outlineThickness}
                    onChange={(outlineThickness) => updateActiveProfile({ outlineThickness })}
                  />
                  <LabeledSlider
                    label="Kontur-Deckkraft"
                    min={0}
                    max={100}
                    value={p.outlineOpacity}
                    suffix="%"
                    onChange={(outlineOpacity) => updateActiveProfile({ outlineOpacity })}
                  />
                  <div className="flex items-center gap-2.5">
                    {['#000000', '#FFFFFF', '#101014'].map((hex) => (
                      <ColorSwatch
                        key={hex}
                        color={hex}
                        selected={p.outlineColor.toLowerCase() === hex.toLowerCase()}
                        onClick={() => updateActiveProfile({ outlineColor: hex })}
                      />
                    ))}
                    <div className="flex-1" />
                    <input
                      type="text"
                      value={outlineHexInput}
                      onChange={(e) => setOutlineHexInput(e.target.value)}
                      onBlur={commitOutlineHex}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitOutlineHex();
                      }}
                      aria-label="Konturfarbe Hex"
                      className="h-[28px] w-[86px] rounded-[7px] border border-white/[0.09] bg-[#111114] px-2 text-center font-mono text-[11.5px] text-[#F5F5F7] outline-none focus:border-[#0A84FF]"
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-3.5 p-4">
                <LabeledSlider
                  label="Offset X"
                  min={-50}
                  max={50}
                  value={p.offsetX}
                  onChange={(offsetX) => updateActiveProfile({ offsetX })}
                />
                <LabeledSlider
                  label="Offset Y"
                  min={-50}
                  max={50}
                  value={p.offsetY}
                  onChange={(offsetY) => updateActiveProfile({ offsetY })}
                />
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[12.5px] text-[#D1D1D6]">Monitor</span>
                  <SelectField
                    ariaLabel="Monitor wählen"
                    className="w-[210px]"
                    options={monitorOptions}
                    value={config.monitorName}
                    onChange={setMonitorName}
                  />
                </div>
                {(p.offsetX !== 0 || p.offsetY !== 0) && (
                  <div>
                    <AppButton
                      size="sm"
                      onClick={() => updateActiveProfile({ offsetX: 0, offsetY: 0 })}
                    >
                      Position zentrieren
                    </AppButton>
                  </div>
                )}
              </div>
            </div>
          </GroupedSection>

          {/* Profi-Formen */}
          <ProShapesCard />
        </div>
      </div>

      {/* Dialogs */}
      <ShareCodeDialog open={shareOpen} onClose={() => setShareOpen(false)} />

      <TextPromptDialog
        open={newOpen}
        title="Neues Crosshair"
        label="Name des Profils"
        placeholder="Mein Crosshair"
        submitLabel="Erstellen"
        onClose={() => setNewOpen(false)}
        onSubmit={(name) => createProfile(name)}
      />

      <TextPromptDialog
        open={renameOpen}
        title="Profil umbenennen"
        label="Neuer Name"
        initialText={p.name}
        submitLabel="Speichern"
        onClose={() => setRenameOpen(false)}
        onSubmit={(name) => updateActiveProfile({ name })}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Profil löschen?"
        description={`„${p.name}“ wird dauerhaft entfernt. Spielregeln werden dem ersten verbleibenden Profil zugeordnet.`}
        confirmLabel="Löschen"
        danger
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => deleteProfile(config.activeProfileId)}
      />
    </div>
  );
};
