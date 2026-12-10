import { useEffect, useRef } from 'react';
import { RoseEngine } from '../rose/RoseEngine';
import type { RoseConfig } from '../rose/types';

interface ParticleRoseCanvasProps {
  config: RoseConfig;
}

export function ParticleRoseCanvas({ config }: ParticleRoseCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RoseEngine | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const engine = new RoseEngine(container, config);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Initial mount only; seed updates trigger rebuildRose below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const prevSeedRef = useRef(config.seed);
  useEffect(() => {
    if (prevSeedRef.current === config.seed) return;
    prevSeedRef.current = config.seed;
    engineRef.current?.rebuildRose(config);
  }, [config]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D generative pink particle rose canvas"
    />
  );
}
