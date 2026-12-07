import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import {
  Crosshair,
  Gamepad2,
  LayoutGrid,
  Minimize2,
  Settings,
  SlidersHorizontal,
  Target,
} from 'lucide-react';
import { CrosshairSensorEngine } from './core/sensors';
import { PrismAimProvider, usePrismAim, type PageId } from './core/store';
import { UpdaterProvider } from './core/updater';
import {
  hasActiveSensors,
  NEUTRAL_SENSOR_FRAME,
  type CrosshairProfile,
  type SensorRenderFrame,
} from './core/types';
import { CrosshairCanvas } from './components/CrosshairCanvas';
import { APPLE_EASE, APPLE_SPRING, PAGE_TRANSITION } from './components/motion';
import { KeyCap } from './components/Primitives';
import { UpdateBanner } from './components/UpdateBanner';
import { PresetsPage } from './pages/PresetsPage';
import { DesignerPage } from './pages/DesignerPage';
import { ArenaPage } from './pages/ArenaPage';
import { GamesPage } from './pages/GamesPage';
import { SettingsPage } from './pages/SettingsPage';

interface NavItemConfig {
  id: PageId;
  label: string;
  icon: React.ReactNode;
}

const LiveViewportOverlay: React.FC<{ profile: CrosshairProfile }> = ({ profile }) => {
  const engineRef = useRef(new CrosshairSensorEngine());
  const sensorsRef = useRef(profile.sensors);
  sensorsRef.current = profile.sensors;

  const inputRef = useRef({
    firing: false,
    ads: false,
    keysDown: new Set<string>(),
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    velocity: 0,
  });

  const [frame, setFrame] = useState<SensorRenderFrame>(NEUTRAL_SENSOR_FRAME);
  const dynamicEnabled = hasActiveSensors(profile.sensors) || profile.sensors.hitmarkerEnabled;

  useEffect(() => {
    if (!dynamicEnabled) {
      setFrame(NEUTRAL_SENSOR_FRAME);
      return;
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 0) {
        inputRef.current.firing = true;
        engineRef.current.triggerShot(sensorsRef.current);
      } else if (e.button === 2) {
        inputRef.current.ads = true;
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.button === 0) inputRef.current.firing = false;
      if (e.button === 2) inputRef.current.ads = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      const dt = (now - inputRef.current.lastTime) / 1000;
      if (inputRef.current.lastTime > 0 && dt > 0.001 && dt < 0.2) {
        const speed = Math.hypot(e.clientX - inputRef.current.lastX, e.clientY - inputRef.current.lastY) / dt;
        inputRef.current.velocity = inputRef.current.velocity * 0.45 + speed * 0.55;
      }
      inputRef.current.lastX = e.clientX;
      inputRef.current.lastY = e.clientY;
      inputRef.current.lastTime = now;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'a' || k === 's' || k === 'd') inputRef.current.keysDown.add(k);
      if (k === 'shift') inputRef.current.ads = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'a' || k === 's' || k === 'd') inputRef.current.keysDown.delete(k);
      if (k === 'shift') inputRef.current.ads = false;
    };
    const onBlur = () => {
      inputRef.current.firing = false;
      inputRef.current.ads = false;
      inputRef.current.keysDown.clear();
      inputRef.current.velocity = 0;
    };

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('pointerup', onPointerUp, true);
    window.addEventListener('pointermove', onPointerMove, true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    let rafId = 0;
    let lastTime = performance.now();
    let prevSig = '';

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (now - inputRef.current.lastTime > 36) {
        inputRef.current.velocity *= Math.exp(-16 * dt);
        if (inputRef.current.velocity < 8) inputRef.current.velocity = 0;
      }

      const next = engineRef.current.step(dt, sensorsRef.current, {
        firing: inputRef.current.firing,
        ads: inputRef.current.ads,
        moving: inputRef.current.keysDown.size > 0,
        mouseVelocityPxPerSec: inputRef.current.velocity,
        sceneLuminance: 0.14,
        targetLocked: false,
      });

      const sig = `${next.dynamicGapOffset.toFixed(2)}|${next.adsFactor.toFixed(2)}|${next.hitmarkerAlpha.toFixed(2)}`;
      if (sig !== prevSig) {
        prevSig = sig;
        setFrame(next);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('pointerup', onPointerUp, true);
      window.removeEventListener('pointermove', onPointerMove, true);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [dynamicEnabled]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.16, ease: APPLE_EASE }}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center"
    >
      <div
        style={{
          transform: `translate(${profile.offsetX}px, ${profile.offsetY}px)`,
        }}
      >
        <CrosshairCanvas
          profile={profile}
          zoom={1}
          sensorFrame={frame}
          reserveDynamicPad={dynamicEnabled ? 24 : 0}
        />
      </div>
    </motion.div>
  );
};

const PrismAimShell: React.FC = () => {
  const {
    config,
    activeProfile,
    overlayVisible,
    statusText,
    shortcutText,
    toastMessage,
    page,
    setPage,
    toggleMainActivate,
    isDesktopApp,
    overlayAvailable,
    hideAppWindow,
  } = usePrismAim();

  const navItems: NavItemConfig[] = [
    {
      id: 'crosshairs',
      label: 'Crosshairs',
      icon: <LayoutGrid className="h-[16px] w-[16px]" strokeWidth={1.75} />,
    },
    {
      id: 'designer',
      label: 'Designer',
      icon: <SlidersHorizontal className="h-[16px] w-[16px]" strokeWidth={1.75} />,
    },
    {
      id: 'arena',
      label: 'Test-Arena',
      icon: <Target className="h-[16px] w-[16px]" strokeWidth={1.75} />,
    },
    {
      id: 'games',
      label: 'Spiele & Automatik',
      icon: <Gamepad2 className="h-[16px] w-[16px]" strokeWidth={1.75} />,
    },
    {
      id: 'settings',
      label: 'Einstellungen',
      icon: <Settings className="h-[16px] w-[16px]" strokeWidth={1.75} />,
    },
  ];

  const isOverlayOn = config.overlayEnabled && !config.paused;

  return (
    <div className="relative flex h-screen w-screen overflow-hidden bg-[#0C0C0E] text-[#F5F5F7] select-none">
      {/* macOS Split-View Sidebar */}
      <aside className="flex w-[240px] shrink-0 flex-col border-r border-white/[0.07] bg-[#131316] px-3.5 py-5">
        {/* Clean Brand Wordmark */}
        <div className="mb-6 flex items-center gap-2.5 px-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#1E1E22] text-[#0A84FF]">
            <Crosshair className="h-4 w-4" strokeWidth={2} />
          </span>
          <span className="text-[15.5px] font-semibold tracking-[-0.02em] text-[#F5F5F7]">
            PrismAim
          </span>
        </div>

        {/* Navigation with Apple spring sliding selection pill */}
        <nav aria-label="Hauptnavigation" className="flex flex-col gap-0.5">
          {navItems.map((item) => {
            const selected = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setPage(item.id)}
                className={`relative flex h-[36px] w-full cursor-pointer items-center gap-2.5 rounded-[9px] px-2.5 text-left text-[13px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#0A84FF] ${
                  selected ? 'text-[#F5F5F7]' : 'text-[#8E8E93] hover:text-[#D1D1D6]'
                }`}
              >
                {selected && (
                  <motion.span
                    layoutId="sidebar-nav-pill"
                    transition={APPLE_SPRING}
                    className="absolute inset-0 rounded-[9px] bg-white/[0.09]"
                  />
                )}
                <span
                  className={`relative z-10 flex items-center transition-colors duration-150 ${
                    selected ? 'text-[#0A84FF]' : 'text-[#8E8E93]'
                  }`}
                >
                  {item.icon}
                </span>
                <span className="relative z-10 truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex-1" />

        {/* Active Crosshair Quick Bar + Overlay Activation */}
        <div className="flex flex-col gap-3 border-t border-white/[0.07] pt-4">
          {/* Active profile preview row */}
          <button
            type="button"
            onClick={() => setPage('designer')}
            className="group flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] px-2 py-1.5 text-left transition-colors hover:bg-white/[0.05]"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-white/[0.08] bg-[#0C0C0E]">
              <CrosshairCanvas profile={activeProfile} zoom={1} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[12.5px] font-medium text-[#F5F5F7]">
                {activeProfile.name}
              </div>
              <div className="truncate text-[11px] text-[#8E8E93]">{statusText}</div>
            </div>
          </button>

          {/* Primary Overlay Toggle Button */}
          <button
            type="button"
            onClick={toggleMainActivate}
            className={`flex h-[38px] w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] text-[12.5px] font-semibold transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A84FF] ${
              isOverlayOn
                ? 'border border-[#FF453A]/30 bg-[#FF453A]/15 text-[#FF6961] hover:bg-[#FF453A]/22'
                : 'bg-[#0A84FF] text-white hover:bg-[#1E90FF]'
            }`}
          >
            <Crosshair className="h-3.5 w-3.5" strokeWidth={2} />
            <span>{isOverlayOn ? 'Overlay deaktivieren' : 'Overlay aktivieren'}</span>
          </button>

          {/* Hide app to desktop (Tauri); F2 brings it back system-wide */}
          {isDesktopApp && (
            <button
              type="button"
              onClick={hideAppWindow}
              className="flex h-[32px] w-full cursor-pointer items-center justify-center gap-2 rounded-[9px] bg-white/[0.06] text-[12px] font-medium text-[#AEAEB2] transition-colors duration-150 hover:bg-white/[0.1] hover:text-[#F5F5F7] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A84FF]"
            >
              <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>App verstecken</span>
            </button>
          )}

          {/* Quiet shortcut hint */}
          <div className="flex items-center justify-between px-1 text-[11px] text-[#636366]">
            <span>Kurzbefehl</span>
            <KeyCap label={shortcutText} />
          </div>
        </div>
      </aside>

      {/* Main Content Viewport with smooth page crossfade */}
      <main className="apple-scroll relative flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={page}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={PAGE_TRANSITION}
            className="min-h-full"
          >
            {page === 'crosshairs' && <PresetsPage />}
            {page === 'designer' && <DesignerPage />}
            {page === 'arena' && <ArenaPage />}
            {page === 'games' && <GamesPage />}
            {page === 'settings' && <SettingsPage />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Click-through Viewport Crosshair Overlay with Live Sensors.
          Im Tauri-Modus mit verbundenem Sidecar zeichnet die native
          Overlay-Engine das Crosshair – dann keine doppelte Vorschau. */}
      <AnimatePresence>
        {overlayVisible && !(isDesktopApp && overlayAvailable) && (
          <LiveViewportOverlay profile={activeProfile} />
        )}
      </AnimatePresence>

      {/* Quiet Apple-style Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.2, ease: APPLE_EASE }}
            className="pointer-events-none fixed right-6 bottom-6 z-50 rounded-[11px] border border-white/[0.11] bg-[#242428]/95 px-3.5 py-2 text-[12.5px] font-medium text-[#F5F5F7] shadow-[0_12px_36px_rgba(0,0,0,0.5)] backdrop-blur-md"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Update banner (Desktop autoupdater) */}
      <UpdateBanner />
    </div>
  );
};

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <PrismAimProvider>
        <UpdaterProvider>
          <PrismAimShell />
        </UpdaterProvider>
      </PrismAimProvider>
    </MotionConfig>
  );
}

export default App;
