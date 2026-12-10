import { useState, type CSSProperties } from 'react';
import {
  Camera,
  Eye,
  EyeOff,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Target,
} from 'lucide-react';
import { getPhaseForProgress, ROSE_PALETTES } from '../rose/palettes';
import type { FormationMode, PaletteId, RoseConfig, RoseStats } from '../rose/types';

interface RoseHudProps {
  config: RoseConfig;
  progress: number;
  isPlaying: boolean;
  autoRotate: boolean;
  bloomIntensity: number;
  hudVisible: boolean;
  stats: RoseStats | null;
  onTogglePlay: () => void;
  onReplay: () => void;
  onScrub: (nextProgress: number) => void;
  onModeChange: (mode: FormationMode) => void;
  onPaletteChange: (palette: PaletteId) => void;
  onOpennessChange: (openness: number) => void;
  onBloomIntensityChange: (strength: number) => void;
  onNewSeed: () => void;
  onToggleAutoRotate: () => void;
  onResetCamera: () => void;
  onCapture: () => void;
  onToggleHud: () => void;
}

const FORMATION_MODES: { id: FormationMode; label: string }[] = [
  { id: 'vortex', label: 'Vortex' },
  { id: 'loom', label: 'Loom' },
  { id: 'implosion', label: 'Implode' },
];

const PALETTE_ORDER: PaletteId[] = ['damask', 'blush', 'velvet', 'quartz'];

export function RoseHud({
  config,
  progress,
  isPlaying,
  autoRotate,
  bloomIntensity,
  hudVisible,
  stats,
  onTogglePlay,
  onReplay,
  onScrub,
  onModeChange,
  onPaletteChange,
  onOpennessChange,
  onBloomIntensityChange,
  onNewSeed,
  onToggleAutoRotate,
  onResetCamera,
  onCapture,
  onToggleHud,
}: RoseHudProps) {
  const [tuningOpen, setTuningOpen] = useState(false);

  const palette = ROSE_PALETTES[config.palette];
  const phase = getPhaseForProgress(progress);
  const percent = Math.round(progress * 100);

  return (
    <>
      {/* Subtle radial atmospheric vignette around edges */}
      <div
        className="pointer-events-none fixed inset-0 transition-all duration-700"
        style={{
          background: `radial-gradient(circle at 50% 44%, ${palette.backdropGlow} 0%, rgba(10, 3, 8, 0.25) 45%, rgba(4, 1, 5, 0.72) 100%)`,
        }}
      />

      {/* Minimal reveal button when HUD is hidden */}
      {!hudVisible && (
        <button
          type="button"
          onClick={onToggleHud}
          className="fixed right-5 top-5 z-30 flex items-center gap-2 rounded-full border border-rose-200/15 bg-[#11060e]/65 px-3.5 py-2 text-xs text-rose-100/80 backdrop-blur-xl transition hover:border-rose-300/35 hover:text-white"
          title="Show controls (H)"
        >
          <Eye className="h-3.5 w-3.5 text-rose-300" />
          <span className="font-mono tracking-wide">UI</span>
        </button>
      )}

      {/* Main HUD Layer */}
      <div
        className={`pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6 md:p-8 transition-opacity duration-500 ${
          hudVisible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {/* TOP BAR */}
        <header className="flex items-start justify-between gap-4">
          {/* Editorial Title */}
          <div className="pointer-events-auto space-y-1">
            <div className="flex items-baseline gap-2.5">
              <h1 className="font-serif text-2xl sm:text-3xl md:text-4xl font-medium tracking-wide text-rose-50/95 drop-shadow-[0_2px_18px_rgba(244,114,182,0.3)]">
                Rosa
              </h1>
              <span className="font-serif italic text-sm sm:text-base text-rose-200/75">
                {palette.latinSubtitle}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px] tracking-wider text-rose-200/50 uppercase">
              <span>Generative Particle Study</span>
              <span className="text-rose-400/40">•</span>
              <span>Seed #{config.seed}</span>
              {stats && (
                <>
                  <span className="text-rose-400/40">•</span>
                  <span>{(stats.totalParticles / 1000).toFixed(1)}k Particles</span>
                </>
              )}
            </div>
          </div>

          {/* Quick Utility Actions */}
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-rose-200/12 bg-[#11060e]/60 p-1 backdrop-blur-xl shadow-lg shadow-black/40">
            <button
              type="button"
              onClick={onToggleAutoRotate}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                autoRotate
                  ? 'bg-rose-400/20 text-rose-100 border border-rose-300/30'
                  : 'text-rose-200/60 hover:text-rose-100 border border-transparent'
              }`}
              title="Toggle gentle orbit"
            >
              <Orbit className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Orbit</span>
            </button>

            <button
              type="button"
              onClick={onResetCamera}
              className="flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs text-rose-200/65 transition hover:bg-white/5 hover:text-rose-100"
              title="Reset camera angle (R)"
            >
              <Target className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Center</span>
            </button>

            <button
              type="button"
              onClick={onCapture}
              className="flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs text-rose-200/65 transition hover:bg-white/5 hover:text-rose-100"
              title="Download PNG artwork"
            >
              <Camera className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Capture</span>
            </button>

            <button
              type="button"
              onClick={onToggleHud}
              className="flex items-center justify-center rounded-full p-1.5 text-rose-200/65 transition hover:bg-white/5 hover:text-rose-100"
              title="Hide HUD (H)"
            >
              <EyeOff className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>

        {/* BOTTOM PHASE + FLOATING DOCK */}
        <div className="flex flex-col items-center gap-2">
          {/* Current Creation Stage Caption */}
          <div className="pointer-events-none flex items-center gap-2.5 rounded-full border border-rose-200/10 bg-[#12060e]/55 px-3.5 py-1 backdrop-blur-md">
            <span className="font-mono text-[11px] font-medium text-rose-300">
              {phase.roman}.
            </span>
            <span className="font-serif text-sm tracking-wide text-rose-50/90">
              {phase.title}
            </span>
            <span className="hidden md:inline text-rose-200/35">·</span>
            <span className="hidden md:inline text-[11px] text-rose-200/55">
              {phase.subtitle}
            </span>
            <span className="font-mono text-[10px] text-rose-300/75">
              {percent}%
            </span>
          </div>

          {/* Expandable Botanical & Glow Tuning Popover */}
          {tuningOpen && hudVisible && (
            <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-rose-200/15 bg-[#12060f]/85 p-4 backdrop-blur-2xl shadow-2xl shadow-black/60">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-widest text-rose-200/70">
                  Botanical Parameters
                </span>
                <button
                  type="button"
                  onClick={onNewSeed}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-300/25 bg-rose-400/15 px-3 py-1 text-xs font-medium text-rose-100 transition hover:bg-rose-400/25"
                >
                  <Sparkles className="h-3 w-3 text-rose-300" />
                  New Seed
                </button>
              </div>

              <div className="space-y-3.5">
                <label className="block">
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="text-rose-100/80">Bloom Openness</span>
                    <span className="font-mono text-rose-300/80">
                      {Math.round(config.bloomOpenness * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.65}
                    max={1.18}
                    step={0.01}
                    value={config.bloomOpenness}
                    onChange={(e) => onOpennessChange(parseFloat(e.target.value))}
                    className="rose-slider w-full"
                    style={
                      {
                        '--progress': `${((config.bloomOpenness - 0.65) / (1.18 - 0.65)) * 100}%`,
                      } as CSSProperties
                    }
                  />
                </label>

                <label className="block">
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="text-rose-100/80">Luminous Glow</span>
                    <span className="font-mono text-rose-300/80">
                      {bloomIntensity.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.15}
                    max={1.15}
                    step={0.02}
                    value={bloomIntensity}
                    onChange={(e) => onBloomIntensityChange(parseFloat(e.target.value))}
                    className="rose-slider w-full"
                    style={
                      {
                        '--progress': `${((bloomIntensity - 0.15) / (1.15 - 0.15)) * 100}%`,
                      } as CSSProperties
                    }
                  />
                </label>
              </div>
            </div>
          )}

          {/* Primary Floating Control Dock */}
          <div className="pointer-events-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200/14 bg-[#11060e]/70 px-3.5 py-2.5 backdrop-blur-2xl shadow-2xl shadow-black/60">
            {/* Transport Controls + Progress Scrubber */}
            <div className="flex min-w-[220px] flex-1 items-center gap-2.5">
              <button
                type="button"
                onClick={onTogglePlay}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-500/25 border border-rose-300/35 text-rose-100 transition hover:bg-rose-500/40"
                title={isPlaying && progress < 1 ? 'Pause creation (Space)' : 'Play creation (Space)'}
              >
                {isPlaying && progress < 1 ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />
                )}
              </button>

              <button
                type="button"
                onClick={onReplay}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-rose-200/75 transition hover:border-rose-300/30 hover:text-rose-100"
                title="Replay rose genesis from stardust"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              <div className="flex flex-1 items-center gap-2.5 px-1">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.002}
                  value={progress}
                  onChange={(e) => onScrub(parseFloat(e.target.value))}
                  aria-label="Rose creation progress"
                  className="rose-slider w-full"
                  style={{ '--progress': `${progress * 100}%` } as CSSProperties}
                />
              </div>
            </div>

            {/* Divider */}
            <div className="hidden h-5 w-px bg-rose-200/12 md:block" />

            {/* Formation Style + Palette Swatches + Tuning */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Formation Mode Pills */}
              <div className="flex items-center rounded-full border border-white/10 bg-black/30 p-0.5">
                {FORMATION_MODES.map((m) => {
                  const active = config.formationMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onModeChange(m.id)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                        active
                          ? 'bg-rose-400/25 text-rose-50 shadow-sm'
                          : 'text-rose-200/55 hover:text-rose-100'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>

              {/* Pink Rose Palette Swatches */}
              <div
                className="flex items-center gap-1.5 rounded-full border border-white/10 bg-black/30 px-2 py-1"
                aria-label="Rose color palette"
              >
                {PALETTE_ORDER.map((pid) => {
                  const p = ROSE_PALETTES[pid];
                  const active = config.palette === pid;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => onPaletteChange(pid)}
                      title={p.name}
                      className={`h-4 w-4 rounded-full transition-transform ${
                        active
                          ? 'scale-115 ring-2 ring-rose-100/90 ring-offset-1 ring-offset-[#11060e]'
                          : 'opacity-70 hover:scale-110 hover:opacity-100'
                      }`}
                      style={{
                        background: `linear-gradient(135deg, ${p.swatch[0]} 0%, ${p.swatch[1]} 55%, ${p.swatch[2]} 100%)`,
                      }}
                    />
                  );
                })}
              </div>

              {/* Botanical Tuning Toggle */}
              <button
                type="button"
                onClick={() => setTuningOpen((prev) => !prev)}
                className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${
                  tuningOpen
                    ? 'border-rose-300/40 bg-rose-400/25 text-rose-50'
                    : 'border-white/10 bg-white/5 text-rose-200/70 hover:border-rose-300/30 hover:text-rose-100'
                }`}
                title="Botanical tuning & new seed"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <p className="pointer-events-none hidden sm:block font-mono text-[10px] tracking-wider text-rose-200/35">
            DRAG TO ORBIT · SCROLL TO ZOOM · MOVE CURSOR THROUGH THE BLOOM · SPACE PLAY/PAUSE · H HIDE UI
          </p>
        </div>
      </div>
    </>
  );
}
