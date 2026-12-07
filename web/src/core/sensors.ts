import type { CrosshairSensors, SensorRenderFrame } from './types';

export interface SensorInputState {
  firing: boolean;
  ads: boolean;
  moving: boolean;
  mouseVelocityPxPerSec: number;
  sceneLuminance: number; // 0..1
  targetLocked: boolean;
}

export class CrosshairSensorEngine {
  private bloom = 0;
  private movementOffset = 0;
  private velocityOffset = 0;
  private adsFactor = 0;
  private hitmarkerAlpha = 0;
  private shotPulseCooldown = 0;

  public triggerShot(sensors: CrosshairSensors) {
    if (!sensors.firingBloomEnabled) return;
    const impulse = sensors.firingBloomStrength * 0.58;
    this.bloom = Math.min(sensors.firingBloomStrength, this.bloom + impulse);
  }

  public triggerHitmarker(sensors: CrosshairSensors) {
    if (!sensors.hitmarkerEnabled) return;
    this.hitmarkerAlpha = 1;
  }

  public reset() {
    this.bloom = 0;
    this.movementOffset = 0;
    this.velocityOffset = 0;
    this.adsFactor = 0;
    this.hitmarkerAlpha = 0;
    this.shotPulseCooldown = 0;
  }

  public step(
    dtSeconds: number,
    sensors: CrosshairSensors,
    input: SensorInputState
  ): SensorRenderFrame {
    const dt = Math.max(0.001, Math.min(0.05, dtSeconds));

    // 1. Firing / Spray Bloom Sensor
    if (sensors.firingBloomEnabled) {
      if (input.firing) {
        this.shotPulseCooldown -= dt;
        if (this.shotPulseCooldown <= 0) {
          this.triggerShot(sensors);
          this.shotPulseCooldown = 0.095; // ~630 RPM realistic rifle cadence
        }
      } else {
        this.shotPulseCooldown = 0;
      }
      const decayRate = 3.2 + sensors.firingRecoverySpeed * 1.35;
      this.bloom *= Math.exp(-decayRate * dt);
      if (this.bloom < 0.04) this.bloom = 0;
    } else {
      this.bloom = 0;
    }

    // 2. Movement Error / Counter-Strafe Sensor
    const targetMove = sensors.movementSensorEnabled && input.moving ? sensors.movementSpread : 0;
    const moveLerp = 1 - Math.exp(-(input.moving ? 14 : 22) * dt);
    this.movementOffset += (targetMove - this.movementOffset) * moveLerp;
    if (this.movementOffset < 0.03) this.movementOffset = 0;

    // 3. Mouse Velocity / Flick Sensor
    const normVel = Math.min(1, input.mouseVelocityPxPerSec / 2200);
    const targetVel = sensors.velocitySensorEnabled
      ? normVel * (sensors.velocitySensitivity * 1.4)
      : 0;
    const velLerp = 1 - Math.exp(-16 * dt);
    this.velocityOffset += (targetVel - this.velocityOffset) * velLerp;
    if (this.velocityOffset < 0.03) this.velocityOffset = 0;

    // 4. ADS / Scope Morph Sensor
    const targetAds = sensors.adsSensorEnabled && input.ads ? 1 : 0;
    const adsLerp = 1 - Math.exp(-18 * dt);
    this.adsFactor += (targetAds - this.adsFactor) * adsLerp;
    if (this.adsFactor < 0.005) this.adsFactor = 0;
    if (this.adsFactor > 0.995) this.adsFactor = 1;

    // 5. Hitmarker Flash Decay
    if (this.hitmarkerAlpha > 0) {
      this.hitmarkerAlpha = Math.max(0, this.hitmarkerAlpha - dt * 5.2);
    }

    const combinedSpread = this.bloom + this.movementOffset + this.velocityOffset;
    // ADS dampens spread realistically
    const dynamicGapOffset = combinedSpread * (1 - this.adsFactor * 0.55);

    return {
      dynamicGapOffset,
      adsFactor: this.adsFactor,
      sceneLuminance: Math.max(0, Math.min(1, input.sceneLuminance)),
      targetLocked: sensors.targetLockEnabled && input.targetLocked,
      hitmarkerAlpha: this.hitmarkerAlpha,
      velocityPxPerSec: Math.round(input.mouseVelocityPxPerSec),
      isFiring: input.firing,
      isMoving: input.moving,
    };
  }
}

export function relativeLuminanceFromHex(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0.5;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
