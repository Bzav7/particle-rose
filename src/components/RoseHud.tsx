import { Sparkles } from "lucide-react";
import { ROSE_PALETTES } from "../rose/palettes";
import type { RoseConfig } from "../rose/types";

interface RoseHudProps {
  config: RoseConfig;
  onNewSeed: () => void;
}

export function RoseHud({ config, onNewSeed }: RoseHudProps) {
  const palette = ROSE_PALETTES[config.palette];

  return (
    <>
      {/* Subtle radial atmospheric vignette around edges */}
      <div
        className="pointer-events-none fixed inset-0 transition-all duration-700"
        style={{
          background: `radial-gradient(circle at 50% 44%, ${palette.backdropGlow} 0%, rgba(10, 3, 8, 0.25) 45%, rgba(4, 1, 5, 0.72) 100%)`,
        }}
      />

      {/* Minimal Top Bar: Rosa + Seed on left, New Seed button on right */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between p-4 sm:p-6 md:p-8">
        <div className="space-y-1">
          <h1 className="font-serif text-2xl sm:text-3xl md:text-4xl font-medium tracking-wide text-rose-50/95 drop-shadow-[0_2px_18px_rgba(244,114,182,0.3)]">
            Rose
          </h1>
          <div className="font-mono text-[11px] tracking-wider text-rose-200/55 uppercase">
            Seed #{config.seed}
          </div>
        </div>

        <button
          type="button"
          onClick={onNewSeed}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-rose-200/18 bg-[#11060e]/65 px-4 py-2 text-xs font-medium text-rose-100 backdrop-blur-xl shadow-lg shadow-black/40 transition hover:border-rose-300/40 hover:bg-rose-400/20 hover:text-white cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5 text-rose-300" />
          <span>New Seed</span>
        </button>
      </header>
    </>
  );
}
