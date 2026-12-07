import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { paintCrosshairAt } from '../core/painter';
import { CrosshairSensorEngine } from '../core/sensors';
import { usePrismAim } from '../core/store';
import { countActiveSensors, type CrosshairProfile } from '../core/types';
import { AppButton, PageHeader, SegmentedControl, SelectField } from '../components/Primitives';

type ArenaMode = 'flick' | 'tracking' | 'spray';
type ArenaScene = 'night' | 'desert' | 'snow';

interface FlickTarget {
  id: number;
  x: number;
  y: number;
  r: number;
  spawnedAt: number;
}

interface RippleEffect {
  x: number;
  y: number;
  r: number;
  alpha: number;
  hit: boolean;
}

interface BulletDecal {
  x: number;
  y: number;
  hit: boolean;
  alpha: number;
}

interface TelemetryState {
  hits: number;
  shots: number;
  avgReactionMs: number;
  hitsPerMin: number;
  trackingPct: number;
  elapsedSec: number;
  bloomPx: number;
  velocityPx: number;
  luminancePct: number;
  adsPct: number;
  isMoving: boolean;
  targetLocked: boolean;
}

const INITIAL_TELEMETRY: TelemetryState = {
  hits: 0,
  shots: 0,
  avgReactionMs: 0,
  hitsPerMin: 0,
  trackingPct: 0,
  elapsedSec: 0,
  bloomPx: 0,
  velocityPx: 0,
  luminancePct: 12,
  adsPct: 0,
  isMoving: false,
  targetLocked: false,
};

function sceneLuminanceAt(scene: ArenaScene, nx: number, ny: number): number {
  const horizon = 0.56;
  if (scene === 'night') {
    // Dark corridor with a subtle cooler moonlit upper band
    return ny < horizon ? 0.09 + (1 - ny / horizon) * 0.06 : 0.05;
  }
  if (scene === 'desert') {
    // Bright sunlit sky upper half, warm sandstone ground lower half, dark shadow pillars on edges
    if (nx < 0.14 || nx > 0.86) return 0.18;
    return ny < horizon ? 0.82 - ny * 0.12 : 0.58 - (ny - horizon) * 0.35;
  }
  // Snow: very bright white-blue sky & snowfield with dark alpine wall band
  if (ny > horizon - 0.1 && ny < horizon + 0.04) return 0.28;
  return ny < horizon ? 0.92 : 0.86;
}

function drawArenaBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scene: ArenaScene
) {
  const horizon = Math.round(h * 0.56);

  if (scene === 'night') {
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#090B10');
    sky.addColorStop(1, '#141821');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizon);

    const floor = ctx.createLinearGradient(0, horizon, 0, h);
    floor.addColorStop(0, '#101217');
    floor.addColorStop(1, '#08090C');
    ctx.fillStyle = floor;
    ctx.fillRect(0, horizon, w, h - horizon);

    ctx.strokeStyle = 'rgba(255,255,255,0.055)';
  } else if (scene === 'desert') {
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#C7DDF0');
    sky.addColorStop(1, '#F1DEC2');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizon);

    const floor = ctx.createLinearGradient(0, horizon, 0, h);
    floor.addColorStop(0, '#B9986E');
    floor.addColorStop(1, '#7D6445');
    ctx.fillStyle = floor;
    ctx.fillRect(0, horizon, w, h - horizon);

    // Side shadow walls for dark-vs-bright contrast testing
    ctx.fillStyle = 'rgba(28, 22, 18, 0.72)';
    ctx.fillRect(0, 0, Math.round(w * 0.13), h);
    ctx.fillRect(Math.round(w * 0.87), 0, Math.round(w * 0.13), h);

    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#DCE7F3');
    sky.addColorStop(1, '#F3F6FA');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizon);

    // Dark contrast horizon band
    ctx.fillStyle = '#333C4A';
    ctx.fillRect(0, Math.round(h * 0.46), w, Math.round(h * 0.14));

    const floor = ctx.createLinearGradient(0, horizon, 0, h);
    floor.addColorStop(0, '#E9EEF4');
    floor.addColorStop(1, '#CFD8E2');
    ctx.fillStyle = floor;
    ctx.fillRect(0, horizon, w, h - horizon);

    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  }

  // Clean architectural perspective grid on the floor
  ctx.save();
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, horizon + 0.5);
  ctx.lineTo(w, horizon + 0.5);
  ctx.stroke();

  const cx = w / 2;
  const rays = 10;
  for (let i = -rays; i <= rays; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * (w * 0.045), horizon);
    ctx.lineTo(cx + i * (w * 0.14), h);
    ctx.stroke();
  }
  for (let row = 1; row <= 5; row++) {
    const t = (row / 5) * (row / 5);
    const y = Math.round(horizon + t * (h - horizon)) + 0.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTargetDisc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  locked: boolean,
  scene: ArenaScene
) {
  ctx.save();
  // Subtle grounding shadow
  ctx.beginPath();
  ctx.arc(x, y + 2, r + 1, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fill();

  const grad = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.1, x, y, r);
  if (locked) {
    grad.addColorStop(0, '#FF6961');
    grad.addColorStop(1, '#D72B22');
  } else {
    grad.addColorStop(0, '#3AA0FF');
    grad.addColorStop(1, '#0A6EE0');
  }

  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = scene === 'night' ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.25)';
  ctx.stroke();

  // Crisp inner bullseye ring
  ctx.beginPath();
  ctx.arc(x, y, r * 0.36, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawSprayBoard(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  locked: boolean,
  scene: ArenaScene
) {
  const rings = [86, 60, 34, 12];
  ctx.save();
  for (let i = 0; i < rings.length; i++) {
    ctx.beginPath();
    ctx.arc(cx, cy, rings[i], 0, Math.PI * 2);
    if (i === 0) {
      ctx.fillStyle = scene === 'night' ? 'rgba(255,255,255,0.04)' : 'rgba(18,20,26,0.12)';
      ctx.fill();
    }
    ctx.strokeStyle =
      i === rings.length - 1 && locked
        ? '#FF453A'
        : scene === 'night'
          ? 'rgba(255,255,255,0.22)'
          : 'rgba(18,20,26,0.34)';
    ctx.lineWidth = i === rings.length - 1 ? 1.5 : 1;
    ctx.stroke();
  }
  ctx.restore();
}

export const ArenaPage: React.FC = () => {
  const { config, activeProfile, selectProfile, setPage } = usePrismAim();

  const [mode, setMode] = useState<ArenaMode>('flick');
  const [scene, setScene] = useState<ArenaScene>('night');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [telemetry, setTelemetry] = useState<TelemetryState>(INITIAL_TELEMETRY);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const engineRef = useRef(new CrosshairSensorEngine());

  const profileRef = useRef<CrosshairProfile>(activeProfile);
  profileRef.current = activeProfile;
  const modeRef = useRef<ArenaMode>(mode);
  modeRef.current = mode;
  const sceneRef = useRef<ArenaScene>(scene);
  sceneRef.current = scene;
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;

  // Mutable simulation state for 60fps loop
  const simRef = useRef({
    width: 900,
    height: 480,
    pointerInside: false,
    mx: 450,
    my: 240,
    lastMx: 450,
    lastMy: 240,
    lastMoveTime: 0,
    velocity: 0,
    firing: false,
    ads: false,
    keysDown: new Set<string>(),
    nextTargetId: 1,
    targets: [] as FlickTarget[],
    ripples: [] as RippleEffect[],
    decals: [] as BulletDecal[],
    sprayCooldown: 0,
    // Tracking bot state
    botX: 450,
    botY: 230,
    botVx: 185,
    botVy: 40,
    botR: 23,
    botChangeTimer: 1.2,
    trackingOnTime: 0,
    trackingTotalTime: 0,
    // Flick / Spray stats
    startedAt: 0,
    hits: 0,
    shots: 0,
    reactionSumMs: 0,
  });

  const playTone = useCallback((hit: boolean) => {
    if (!soundRef.current) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = hit ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(hit ? 920 : 210, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(hit ? 540 : 120, ctx.currentTime + 0.055);
      gain.gain.setValueAtTime(hit ? 0.08 : 0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.065);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.07);
    } catch {
      // Audio playback blocked or unavailable
    }
  }, []);

  const spawnFlickTarget = useCallback((existing: FlickTarget[], w: number, h: number): FlickTarget => {
    const padX = Math.max(76, w * 0.14);
    const padY = Math.max(66, h * 0.16);
    const r = 21;
    for (let attempt = 0; attempt < 24; attempt++) {
      const x = padX + Math.random() * Math.max(40, w - padX * 2);
      const y = padY + Math.random() * Math.max(40, h - padY * 2);
      const overlaps = existing.some((t) => Math.hypot(t.x - x, t.y - y) < t.r + r + 28);
      if (!overlaps) {
        return { id: simRef.current.nextTargetId++, x, y, r, spawnedAt: performance.now() };
      }
    }
    return {
      id: simRef.current.nextTargetId++,
      x: w / 2 + (Math.random() - 0.5) * 160,
      y: h / 2 + (Math.random() - 0.5) * 100,
      r,
      spawnedAt: performance.now(),
    };
  }, []);

  const resetSession = useCallback(() => {
    const sim = simRef.current;
    engineRef.current.reset();
    sim.hits = 0;
    sim.shots = 0;
    sim.reactionSumMs = 0;
    sim.startedAt = 0;
    sim.trackingOnTime = 0;
    sim.trackingTotalTime = 0;
    sim.ripples = [];
    sim.decals = [];
    sim.botX = sim.width / 2;
    sim.botY = sim.height * 0.48;
    sim.botVx = 190;
    sim.botVy = 35;

    const initialTargets: FlickTarget[] = [];
    for (let i = 0; i < 3; i++) {
      initialTargets.push(spawnFlickTarget(initialTargets, sim.width, sim.height));
    }
    sim.targets = initialTargets;
    setTelemetry(INITIAL_TELEMETRY);
  }, [spawnFlickTarget]);

  useEffect(() => {
    resetSession();
  }, [mode, resetSession]);

  // WASD / Shift / Space listeners while on Arena page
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
        simRef.current.keysDown.add(k);
      } else if (k === 'shift') {
        simRef.current.ads = true;
      } else if (e.code === 'Space') {
        e.preventDefault();
        simRef.current.firing = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'a' || k === 's' || k === 'd') {
        simRef.current.keysDown.delete(k);
      } else if (k === 'shift') {
        simRef.current.ads = false;
      } else if (e.code === 'Space') {
        simRef.current.firing = false;
      }
    };

    const onBlur = () => {
      simRef.current.keysDown.clear();
      simRef.current.firing = false;
      simRef.current.ads = false;
      simRef.current.velocity = 0;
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

  // Main 60fps Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
      const w = Math.max(320, Math.round(rect.width));
      const h = Math.max(300, Math.round(rect.height));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      simRef.current.width = w;
      simRef.current.height = h;
      if (!simRef.current.pointerInside) {
        simRef.current.mx = w / 2;
        simRef.current.my = h / 2;
      }
      if (simRef.current.targets.length === 0) {
        const list: FlickTarget[] = [];
        for (let i = 0; i < 3; i++) list.push(spawnFlickTarget(list, w, h));
        simRef.current.targets = list;
      }
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    let rafId = 0;
    let lastTime = performance.now();
    let lastTelemetryPush = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const sim = simRef.current;
      const profile = profileRef.current;
      const currentMode = modeRef.current;
      const currentScene = sceneRef.current;
      const w = sim.width;
      const h = sim.height;
      const dpr = canvas.width / Math.max(1, w);

      // Velocity decay when cursor stops
      if (now - sim.lastMoveTime > 36) {
        sim.velocity *= Math.exp(-16 * dt);
        if (sim.velocity < 6) sim.velocity = 0;
      }

      // Update tracking bot motion
      if (currentMode === 'tracking') {
        sim.botChangeTimer -= dt;
        if (sim.botChangeTimer <= 0) {
          sim.botChangeTimer = 0.55 + Math.random() * 1.1;
          const speed = 155 + Math.random() * 170;
          const dir = Math.random() < 0.5 ? -1 : 1;
          sim.botVx = dir * speed;
          sim.botVy = (Math.random() - 0.5) * 95;
        }
        sim.botX += sim.botVx * dt;
        sim.botY += sim.botVy * dt;

        const minX = w * 0.16;
        const maxX = w * 0.84;
        const minY = h * 0.24;
        const maxY = h * 0.72;
        if (sim.botX < minX) {
          sim.botX = minX;
          sim.botVx = Math.abs(sim.botVx);
        } else if (sim.botX > maxX) {
          sim.botX = maxX;
          sim.botVx = -Math.abs(sim.botVx);
        }
        if (sim.botY < minY) {
          sim.botY = minY;
          sim.botVy = Math.abs(sim.botVy);
        } else if (sim.botY > maxY) {
          sim.botY = maxY;
          sim.botVy = -Math.abs(sim.botVy);
        }
      }

      // Target-lock detection
      let targetLocked = false;
      if (currentMode === 'flick') {
        targetLocked = sim.targets.some((t) => Math.hypot(sim.mx - t.x, sim.my - t.y) <= t.r);
      } else if (currentMode === 'tracking') {
        targetLocked = Math.hypot(sim.mx - sim.botX, sim.my - sim.botY) <= sim.botR;
        if (sim.pointerInside) {
          sim.trackingTotalTime += dt;
          if (targetLocked) sim.trackingOnTime += dt;
        }
      } else {
        targetLocked = Math.hypot(sim.mx - w / 2, sim.my - h * 0.48) <= 34;
      }

      const sceneLum = sceneLuminanceAt(currentScene, sim.mx / Math.max(1, w), sim.my / Math.max(1, h));

      const frame = engineRef.current.step(dt, profile.sensors, {
        firing: sim.firing,
        ads: sim.ads,
        moving: sim.keysDown.size > 0,
        mouseVelocityPxPerSec: sim.velocity,
        sceneLuminance: sceneLum,
        targetLocked,
      });

      // Automatic rifle spray decals when holding fire in Spray mode
      if (currentMode === 'spray' && sim.firing) {
        sim.sprayCooldown -= dt;
        if (sim.sprayCooldown <= 0) {
          sim.sprayCooldown = 0.095;
          if (sim.startedAt === 0) sim.startedAt = now;
          const spreadRadius = Math.max(1.5, frame.dynamicGapOffset * 2.1);
          const angle = Math.random() * Math.PI * 2;
          const dist = Math.random() * spreadRadius;
          const bx = sim.mx + Math.cos(angle) * dist;
          const by = sim.my + Math.sin(angle) * dist;
          const isHit = Math.hypot(bx - w / 2, by - h * 0.48) <= 60;
          sim.shots += 1;
          if (isHit) {
            sim.hits += 1;
            engineRef.current.triggerHitmarker(profile.sensors);
          }
          playTone(isHit);
          sim.decals.push({ x: bx, y: by, hit: isHit, alpha: 1 });
          if (sim.decals.length > 48) sim.decals.shift();
        }
      } else {
        sim.sprayCooldown = 0;
      }

      // Fade ripples and decals
      for (const r of sim.ripples) {
        r.r += 95 * dt;
        r.alpha = Math.max(0, r.alpha - 3.6 * dt);
      }
      sim.ripples = sim.ripples.filter((r) => r.alpha > 0.02);

      for (const d of sim.decals) {
        d.alpha = Math.max(0.28, d.alpha - 0.06 * dt);
      }

      // Render Scene
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.scale(dpr, dpr);
        drawArenaBackdrop(ctx, w, h, currentScene);

        if (currentMode === 'flick') {
          for (const t of sim.targets) {
            const isHovered = Math.hypot(sim.mx - t.x, sim.my - t.y) <= t.r;
            drawTargetDisc(ctx, t.x, t.y, t.r, isHovered, currentScene);
          }
        } else if (currentMode === 'tracking') {
          drawTargetDisc(ctx, sim.botX, sim.botY, sim.botR, targetLocked, currentScene);
        } else {
          drawSprayBoard(ctx, w / 2, h * 0.48, targetLocked, currentScene);
          for (const d of sim.decals) {
            ctx.beginPath();
            ctx.arc(d.x, d.y, 2.6, 0, Math.PI * 2);
            ctx.fillStyle = d.hit
              ? `rgba(48, 209, 88, ${d.alpha})`
              : `rgba(255, 69, 58, ${d.alpha * 0.85})`;
            ctx.fill();
          }
        }

        // Hit / Miss ripples
        for (const r of sim.ripples) {
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
          ctx.strokeStyle = r.hit
            ? `rgba(48, 209, 88, ${r.alpha})`
            : `rgba(255, 255, 255, ${r.alpha * 0.45})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.restore();

        // Render Live Crosshair at exact device-pixel coordinates
        paintCrosshairAt(ctx, sim.mx * dpr, sim.my * dpr, profile, dpr, frame);
      }

      // Push clean throttled telemetry to React UI (~12Hz)
      if (now - lastTelemetryPush > 80) {
        lastTelemetryPush = now;
        const elapsedSec =
          currentMode === 'tracking'
            ? sim.trackingTotalTime
            : sim.startedAt > 0
              ? (now - sim.startedAt) / 1000
              : 0;
        const hitsPerMin = elapsedSec > 1 ? Math.round((sim.hits / elapsedSec) * 60) : 0;
        const avgReactionMs = sim.hits > 0 ? Math.round(sim.reactionSumMs / sim.hits) : 0;
        const trackingPct =
          sim.trackingTotalTime > 0.1
            ? Math.round((sim.trackingOnTime / sim.trackingTotalTime) * 100)
            : 0;

        setTelemetry({
          hits: sim.hits,
          shots: sim.shots,
          avgReactionMs,
          hitsPerMin,
          trackingPct,
          elapsedSec,
          bloomPx: Number(frame.dynamicGapOffset.toFixed(1)),
          velocityPx: frame.velocityPxPerSec,
          luminancePct: Math.round(frame.sceneLuminance * 100),
          adsPct: Math.round(frame.adsFactor * 100),
          isMoving: frame.isMoving,
          targetLocked: frame.targetLocked,
        });
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [playTone, spawnFlickTarget]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const now = performance.now();
    const sim = simRef.current;

    if (sim.lastMoveTime > 0) {
      const dt = (now - sim.lastMoveTime) / 1000;
      if (dt > 0.001 && dt < 0.2) {
        const speed = Math.hypot(x - sim.lastMx, y - sim.lastMy) / dt;
        sim.velocity = sim.velocity * 0.4 + speed * 0.6;
      }
    }
    sim.mx = x;
    sim.my = y;
    sim.lastMx = x;
    sim.lastMy = y;
    sim.lastMoveTime = now;
    sim.pointerInside = true;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    const profile = profileRef.current;
    if (e.button === 2) {
      sim.ads = true;
      return;
    }
    if (e.button !== 0) return;

    sim.firing = true;
    engineRef.current.triggerShot(profile.sensors);

    if (modeRef.current === 'flick') {
      const now = performance.now();
      if (sim.startedAt === 0) sim.startedAt = now;
      sim.shots += 1;

      const hitIndex = sim.targets.findIndex(
        (t) => Math.hypot(sim.mx - t.x, sim.my - t.y) <= t.r + 2
      );
      if (hitIndex >= 0) {
        const hitTarget = sim.targets[hitIndex];
        sim.hits += 1;
        sim.reactionSumMs += Math.min(4000, now - hitTarget.spawnedAt);
        engineRef.current.triggerHitmarker(profile.sensors);
        sim.ripples.push({ x: hitTarget.x, y: hitTarget.y, r: hitTarget.r * 0.7, alpha: 0.9, hit: true });
        const remaining = sim.targets.filter((_, idx) => idx !== hitIndex);
        remaining.push(spawnFlickTarget(remaining, sim.width, sim.height));
        sim.targets = remaining;
        playTone(true);
      } else {
        sim.ripples.push({ x: sim.mx, y: sim.my, r: 5, alpha: 0.6, hit: false });
        playTone(false);
      }
    } else if (modeRef.current === 'tracking') {
      const isHit = Math.hypot(sim.mx - sim.botX, sim.my - sim.botY) <= sim.botR;
      if (isHit) {
        engineRef.current.triggerHitmarker(profile.sensors);
        playTone(true);
      } else {
        playTone(false);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button === 0) simRef.current.firing = false;
    if (e.button === 2) simRef.current.ads = false;
  };

  const accuracyPct =
    telemetry.shots > 0 ? Math.round((telemetry.hits / telemetry.shots) * 100) : 0;
  const activeSensorCount = countActiveSensors(activeProfile.sensors);

  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-5 px-8 py-7">
      <PageHeader
        title="Test-Arena"
        subtitle="60-FPS-Labor für Flicks, Tracking, Spray-Bloom, ADS und adaptiven Hintergrundkontrast."
      >
        <SelectField
          ariaLabel="Aktives Profil in der Arena"
          className="w-[215px]"
          options={config.profiles.map((prof) => ({ id: prof.id, name: prof.name }))}
          value={config.activeProfileId}
          onChange={selectProfile}
        />
        <AppButton
          icon={<SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />}
          onClick={() => setPage('designer')}
        >
          Designer
        </AppButton>
      </PageHeader>

      {/* Clean Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          options={[
            { value: 'flick', label: 'Flick-Test' },
            { value: 'tracking', label: 'Tracking' },
            { value: 'spray', label: 'Spray-Wand' },
          ]}
          value={mode}
          onChange={(v) => setMode(v as ArenaMode)}
        />

        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            size="sm"
            options={[
              { value: 'night', label: 'Nacht' },
              { value: 'desert', label: 'Wüste' },
              { value: 'snow', label: 'Schnee' },
            ]}
            value={scene}
            onChange={(v) => setScene(v as ArenaScene)}
          />

          <AppButton
            size="sm"
            variant="ghost"
            icon={
              soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <VolumeX className="h-3.5 w-3.5" strokeWidth={1.75} />
              )
            }
            onClick={() => setSoundEnabled((v) => !v)}
          >
            {soundEnabled ? 'Ton an' : 'Stumm'}
          </AppButton>

          <AppButton
            size="sm"
            icon={<RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />}
            onClick={resetSession}
          >
            Reset
          </AppButton>
        </div>
      </div>

      {/* Interactive 60fps Arena Viewport */}
      <div className="relative h-[460px] w-full overflow-hidden rounded-[16px] border border-white/[0.08] bg-[#0B0C10]">
        <canvas
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => {
            simRef.current.pointerInside = false;
            simRef.current.firing = false;
            simRef.current.ads = false;
          }}
          onContextMenu={(e) => e.preventDefault()}
          className="block h-full w-full cursor-none touch-none"
        />

        {/* Quiet top-left mode hint */}
        <div
          className={`pointer-events-none absolute top-3.5 left-4 text-[11.5px] font-medium ${
            scene === 'night' ? 'text-white/55' : 'text-black/60'
          }`}
        >
          {mode === 'flick' && 'Ziele anklicken · Rechtsklick: ADS · WASD: Bewegung'}
          {mode === 'tracking' && 'Crosshair auf dem Ziel halten · Ziel- & Tempo-Sensor live'}
          {mode === 'spray' && 'Linksklick halten für Dauerfeuer · Rechtsklick für ADS-Dämpfung'}
        </div>

        <div
          className={`pointer-events-none absolute top-3.5 right-4 font-mono text-[11px] tabular-nums ${
            scene === 'night' ? 'text-white/45' : 'text-black/55'
          }`}
        >
          {activeSensorCount} {activeSensorCount === 1 ? 'Sensor' : 'Sensoren'} aktiv
        </div>
      </div>

      {/* Unboxed Apple-style Session Stats & Live Sensor Telemetry */}
      <div className="grid grid-cols-2 divide-y divide-white/[0.06] overflow-hidden rounded-[14px] border border-white/[0.075] bg-[#161619] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {mode === 'flick' && (
          <>
            <div className="px-4 py-3">
              <div className="text-[11px] text-[#8E8E93]">Treffer</div>
              <div className="mt-0.5 font-mono text-[18px] font-semibold tabular-nums text-[#F5F5F7]">
                {telemetry.hits}
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-[11px] text-[#8E8E93]">Präzision</div>
              <div className="mt-0.5 font-mono text-[18px] font-semibold tabular-nums text-[#F5F5F7]">
                {accuracyPct}%
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-[11px] text-[#8E8E93]">Ø Reaktion</div>
              <div className="mt-0.5 font-mono text-[18px] font-semibold tabular-nums text-[#F5F5F7]">
                {telemetry.avgReactionMs > 0 ? `${telemetry.avgReactionMs} ms` : '—'}
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-[11px] text-[#8E8E93]">Tempo</div>
              <div className="mt-0.5 font-mono text-[18px] font-semibold tabular-nums text-[#F5F5F7]">
                {telemetry.hitsPerMin} / min
              </div>
            </div>
          </>
        )}

        {mode === 'tracking' && (
          <>
            <div className="px-4 py-3">
              <div className="text-[11px] text-[#8E8E93]">Auf Ziel</div>
              <div className="mt-0.5 font-mono text-[18px] font-semibold tabular-nums text-[#F5F5F7]">
                {telemetry.trackingPct}%
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-[11px] text-[#8E8E93]">Zeit</div>
              <div className="mt-0.5 font-mono text-[18px] font-semibold tabular-nums text-[#F5F5F7]">
                {telemetry.elapsedSec.toFixed(1)} s
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-[11px] text-[#8E8E93]">Ziel-Sensor</div>
              <div
                className={`mt-0.5 text-[15px] font-semibold ${
                  telemetry.targetLocked ? 'text-[#FF453A]' : 'text-[#AEAEB2]'
                }`}
              >
                {telemetry.targetLocked ? 'Erfasst' : 'Frei'}
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-[11px] text-[#8E8E93]">Maus-Tempo</div>
              <div className="mt-0.5 font-mono text-[18px] font-semibold tabular-nums text-[#F5F5F7]">
                {telemetry.velocityPx} px/s
              </div>
            </div>
          </>
        )}

        {mode === 'spray' && (
          <>
            <div className="px-4 py-3">
              <div className="text-[11px] text-[#8E8E93]">Schüsse</div>
              <div className="mt-0.5 font-mono text-[18px] font-semibold tabular-nums text-[#F5F5F7]">
                {telemetry.shots}
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-[11px] text-[#8E8E93]">Trefferquote</div>
              <div className="mt-0.5 font-mono text-[18px] font-semibold tabular-nums text-[#F5F5F7]">
                {accuracyPct}%
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-[11px] text-[#8E8E93]">Dynamik-Bloom</div>
              <div className="mt-0.5 font-mono text-[18px] font-semibold tabular-nums text-[#F5F5F7]">
                +{telemetry.bloomPx.toFixed(1)} px
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-[11px] text-[#8E8E93]">ADS-Faktor</div>
              <div className="mt-0.5 font-mono text-[18px] font-semibold tabular-nums text-[#F5F5F7]">
                {telemetry.adsPct}%
              </div>
            </div>
          </>
        )}
      </div>

      {/* Quiet Live Sensor Readout Line */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 font-mono text-[11.5px] tabular-nums text-[#636366]">
        <span>
          Bloom +{telemetry.bloomPx.toFixed(1)} px · Maus {telemetry.velocityPx} px/s · Helligkeit{' '}
          {telemetry.luminancePct}%
        </span>
        <span>
          {telemetry.adsPct > 10 ? `ADS ${telemetry.adsPct}% · ` : ''}
          {telemetry.isMoving ? 'WASD aktiv · ' : ''}
          {telemetry.targetLocked ? 'Ziel erfasst' : 'Bereit'}
        </span>
      </div>
    </div>
  );
};
