import { useEffect, useRef } from 'react';
import { RoseEngine } from '../rose/RoseEngine';
import type { RoseConfig, RoseStats } from '../rose/types';

interface ParticleRoseCanvasProps {
  config: RoseConfig;
  progress: number;
  isPlaying: boolean;
  autoRotate: boolean;
  bloomIntensity: number;
  resetCameraSignal: number;
  captureSignal: number;
  onProgressChange: (nextProgress: number) => void;
  onStatsChange: (stats: RoseStats) => void;
  onCaptureReady: (dataUrl: string) => void;
}

export function ParticleRoseCanvas({
  config,
  progress,
  isPlaying,
  autoRotate,
  bloomIntensity,
  resetCameraSignal,
  captureSignal,
  onProgressChange,
  onStatsChange,
  onCaptureReady,
}: ParticleRoseCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RoseEngine | null>(null);

  const onProgressRef = useRef(onProgressChange);
  const onStatsRef = useRef(onStatsChange);
  const onCaptureRef = useRef(onCaptureReady);

  useEffect(() => {
    onProgressRef.current = onProgressChange;
  }, [onProgressChange]);

  useEffect(() => {
    onStatsRef.current = onStatsChange;
  }, [onStatsChange]);

  useEffect(() => {
    onCaptureRef.current = onCaptureReady;
  }, [onCaptureReady]);

  // Mount Three.js engine once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const engine = new RoseEngine(container, config, {
      onFrameProgress: (next) => onProgressRef.current(next),
      onStats: (stats) => onStatsRef.current(stats),
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Initial mount only; incremental updates handled below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Rebuild geometry buffers when botanical seed, palette, openness, or density change
  const geometryKey = `${config.seed}:${config.palette}:${config.bloomOpenness.toFixed(2)}:${config.particleDensity.toFixed(2)}`;
  const prevGeometryKeyRef = useRef(geometryKey);

  useEffect(() => {
    if (prevGeometryKeyRef.current === geometryKey) return;
    prevGeometryKeyRef.current = geometryKey;
    engineRef.current?.rebuildRose(config);
  }, [config, geometryKey]);

  // Instant uniform updates (zero geometry rebuild)
  useEffect(() => {
    engineRef.current?.setFormationMode(config.formationMode);
  }, [config.formationMode]);

  useEffect(() => {
    engineRef.current?.setProgress(progress);
  }, [progress]);

  useEffect(() => {
    engineRef.current?.setPlaying(isPlaying);
  }, [isPlaying]);

  useEffect(() => {
    engineRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  useEffect(() => {
    engineRef.current?.setBloomIntensity(bloomIntensity);
  }, [bloomIntensity]);

  // One-shot signals for camera reset & PNG snapshot
  const prevResetSignalRef = useRef(resetCameraSignal);
  useEffect(() => {
    if (resetCameraSignal !== prevResetSignalRef.current) {
      prevResetSignalRef.current = resetCameraSignal;
      engineRef.current?.resetCamera();
    }
  }, [resetCameraSignal]);

  const prevCaptureSignalRef = useRef(captureSignal);
  useEffect(() => {
    if (captureSignal !== prevCaptureSignalRef.current) {
      prevCaptureSignalRef.current = captureSignal;
      const engine = engineRef.current;
      if (engine) {
        onCaptureRef.current(engine.capturePng());
      }
    }
  }, [captureSignal]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D generative pink particle rose canvas"
    />
  );
}
