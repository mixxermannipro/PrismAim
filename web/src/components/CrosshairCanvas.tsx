import React, { useEffect, useRef } from 'react';
import { renderCrosshair } from '../core/painter';
import { NEUTRAL_SENSOR_FRAME, type CrosshairProfile, type SensorRenderFrame } from '../core/types';

interface CrosshairCanvasProps {
  profile: CrosshairProfile;
  zoom?: number;
  sensorFrame?: SensorRenderFrame;
  reserveDynamicPad?: number;
  className?: string;
}

export const CrosshairCanvas: React.FC<CrosshairCanvasProps> = ({
  profile,
  zoom = 1,
  sensorFrame = NEUTRAL_SENSOR_FRAME,
  reserveDynamicPad = 0,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderCrosshair(canvas, profile, zoom, sensorFrame, reserveDynamicPad);
  }, [profile, zoom, sensorFrame, reserveDynamicPad]);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none block select-none ${className}`}
      style={{ imageRendering: 'pixelated' }}
    />
  );
};
