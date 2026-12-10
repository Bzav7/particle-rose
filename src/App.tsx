import { useCallback, useEffect, useState } from 'react';
import { ParticleRoseCanvas } from './components/ParticleRoseCanvas';
import { RoseHud } from './components/RoseHud';
import type { FormationMode, PaletteId, RoseConfig, RoseStats } from './rose/types';

function randomSeed(): number {
  return Math.floor(1000 + Math.random() * 8999);
}

export function App() {
  const [config, setConfig] = useState<RoseConfig>(() => ({
    seed: 4218,
    palette: 'damask',
    formationMode: 'vortex',
    bloomOpenness: 0.96,
    particleDensity: 1.0,
  }));

  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [bloomIntensity, setBloomIntensity] = useState(0.44);
  const [hudVisible, setHudVisible] = useState(true);
  const [stats, setStats] = useState<RoseStats | null>(null);
  const [resetCameraSignal, setResetCameraSignal] = useState(0);
  const [captureSignal, setCaptureSignal] = useState(0);

  const handleTogglePlay = useCallback(() => {
    if (progress >= 0.999) {
      setProgress(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((prev) => !prev);
    }
  }, [progress]);

  const handleReplay = useCallback(() => {
    setProgress(0);
    setIsPlaying(true);
  }, []);

  const handleScrub = useCallback((nextProgress: number) => {
    setIsPlaying(false);
    setProgress(nextProgress);
  }, []);

  const handleModeChange = useCallback((formationMode: FormationMode) => {
    setConfig((prev) => ({ ...prev, formationMode }));
  }, []);

  const handlePaletteChange = useCallback((palette: PaletteId) => {
    setConfig((prev) => ({ ...prev, palette }));
  }, []);

  const handleOpennessChange = useCallback((bloomOpenness: number) => {
    setConfig((prev) => ({ ...prev, bloomOpenness }));
  }, []);

  const handleNewSeed = useCallback(() => {
    setConfig((prev) => ({ ...prev, seed: randomSeed() }));
    setProgress(0);
    setIsPlaying(true);
  }, []);

  const handleCaptureReady = useCallback(
    (dataUrl: string) => {
      const link = document.createElement('a');
      link.download = `rosa-particle-seed-${config.seed}.png`;
      link.href = dataUrl;
      link.click();
    },
    [config.seed]
  );

  // Keyboard shortcuts: Space = play/pause, H = toggle HUD, R = reset camera
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (event.code === 'Space') {
        event.preventDefault();
        handleTogglePlay();
      } else if (event.key === 'h' || event.key === 'H') {
        setHudVisible((prev) => !prev);
      } else if (event.key === 'r' || event.key === 'R') {
        setResetCameraSignal((n) => n + 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay]);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#060206]">
      <ParticleRoseCanvas
        config={config}
        progress={progress}
        isPlaying={isPlaying}
        autoRotate={autoRotate}
        bloomIntensity={bloomIntensity}
        resetCameraSignal={resetCameraSignal}
        captureSignal={captureSignal}
        onProgressChange={setProgress}
        onStatsChange={setStats}
        onCaptureReady={handleCaptureReady}
      />

      <RoseHud
        config={config}
        progress={progress}
        isPlaying={isPlaying}
        autoRotate={autoRotate}
        bloomIntensity={bloomIntensity}
        hudVisible={hudVisible}
        stats={stats}
        onTogglePlay={handleTogglePlay}
        onReplay={handleReplay}
        onScrub={handleScrub}
        onModeChange={handleModeChange}
        onPaletteChange={handlePaletteChange}
        onOpennessChange={handleOpennessChange}
        onBloomIntensityChange={setBloomIntensity}
        onNewSeed={handleNewSeed}
        onToggleAutoRotate={() => setAutoRotate((prev) => !prev)}
        onResetCamera={() => setResetCameraSignal((n) => n + 1)}
        onCapture={() => setCaptureSignal((n) => n + 1)}
        onToggleHud={() => setHudVisible((prev) => !prev)}
      />
    </main>
  );
}

export default App;
