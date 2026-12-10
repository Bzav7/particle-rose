import { useCallback, useState } from "react";
import { ParticleRoseCanvas } from "./components/ParticleRoseCanvas";
import { RoseHud } from "./components/RoseHud";
import type { FormationMode, PaletteId, RoseConfig } from "./rose/types";

const PALETTES: PaletteId[] = ["damask", "blush", "velvet", "quartz"];
const FORMATION_MODES: FormationMode[] = ["vortex", "loom", "implosion"];

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function createRandomRoseConfig(previousSeed?: number): RoseConfig {
  let seed = Math.floor(1000 + Math.random() * 9000);
  if (seed === previousSeed) {
    seed = ((seed - 999) % 9000) + 1000;
  }

  return {
    seed,
    palette: pickRandom(PALETTES),
    formationMode: pickRandom(FORMATION_MODES),
    bloomOpenness: randomBetween(0.72, 1.15),
    bloomIntensity: randomBetween(0.32, 0.7),
    particleDensity: 1.0,
  };
}

export function App() {
  const [config, setConfig] = useState<RoseConfig>(() => ({
    seed: Math.floor(Math.random() * 10000),
    palette: "damask",
    formationMode: "vortex",
    bloomOpenness: 0.96,
    bloomIntensity: 0.44,
    particleDensity: 1.0,
  }));

  const handleNewSeed = useCallback(() => {
    setConfig((prev) => createRandomRoseConfig(prev.seed));
  }, []);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#060206]">
      <ParticleRoseCanvas config={config} />
      <RoseHud config={config} onNewSeed={handleNewSeed} />
    </main>
  );
}

export default App;
