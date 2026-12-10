import type { CreationPhase, PaletteId, RosePalette } from './types';

export const ROSE_PALETTES: Record<PaletteId, RosePalette> = {
  damask: {
    id: 'damask',
    name: 'Damask Rose',
    latinSubtitle: 'Rosa × damascena',
    swatch: ['#c21e56', '#f76b9b', '#ffd6e6'],
    innerColor: [0.68, 0.03, 0.26],
    midColor: [0.95, 0.22, 0.51],
    outerColor: [1.0, 0.46, 0.68],
    rimHighlight: [1.0, 0.74, 0.86],
    sepalColor: [0.15, 0.66, 0.36],
    stemColor: [0.1, 0.5, 0.26],
    thornColor: [0.62, 0.18, 0.26],
    dustColorA: [1.0, 0.58, 0.78],
    dustColorB: [1.0, 0.82, 0.68],
    backdropGlow: 'rgba(194, 30, 86, 0.14)',
  },
  blush: {
    id: 'blush',
    name: 'Champagne Blush',
    latinSubtitle: 'Rosa alba blush',
    swatch: ['#d64575', '#ff9ebb', '#fff0f5'],
    innerColor: [0.78, 0.16, 0.38],
    midColor: [0.98, 0.46, 0.66],
    outerColor: [1.0, 0.68, 0.81],
    rimHighlight: [1.0, 0.86, 0.92],
    sepalColor: [0.18, 0.62, 0.38],
    stemColor: [0.12, 0.48, 0.29],
    thornColor: [0.66, 0.26, 0.34],
    dustColorA: [1.0, 0.75, 0.86],
    dustColorB: [1.0, 0.88, 0.74],
    backdropGlow: 'rgba(235, 118, 160, 0.13)',
  },
  velvet: {
    id: 'velvet',
    name: 'Velvet Magenta',
    latinSubtitle: 'Rosa gallica purpurea',
    swatch: ['#8a0b3a', '#e0286c', '#ff9ec2'],
    innerColor: [0.48, 0.02, 0.18],
    midColor: [0.85, 0.08, 0.38],
    outerColor: [0.98, 0.28, 0.56],
    rimHighlight: [1.0, 0.62, 0.8],
    sepalColor: [0.13, 0.56, 0.32],
    stemColor: [0.09, 0.42, 0.24],
    thornColor: [0.54, 0.12, 0.22],
    dustColorA: [0.98, 0.38, 0.66],
    dustColorB: [0.96, 0.68, 0.86],
    backdropGlow: 'rgba(155, 16, 72, 0.16)',
  },
  quartz: {
    id: 'quartz',
    name: 'Rose Quartz',
    latinSubtitle: 'Rosa crystallina',
    swatch: ['#b8327d', '#ff6eb4', '#ffe3f8'],
    innerColor: [0.64, 0.08, 0.44],
    midColor: [0.98, 0.28, 0.66],
    outerColor: [1.0, 0.56, 0.84],
    rimHighlight: [0.98, 0.82, 0.96],
    sepalColor: [0.14, 0.66, 0.52],
    stemColor: [0.1, 0.5, 0.4],
    thornColor: [0.64, 0.22, 0.42],
    dustColorA: [1.0, 0.56, 0.86],
    dustColorB: [0.85, 0.82, 1.0],
    backdropGlow: 'rgba(218, 78, 158, 0.14)',
  },
};

export const CREATION_PHASES: CreationPhase[] = [
  {
    id: 'nebula',
    roman: 'I',
    title: 'Primordial Drift',
    subtitle: 'Unbound stardust suspended in a curl-noise field',
    start: 0.0,
    end: 0.16,
  },
  {
    id: 'stem',
    roman: 'II',
    title: 'Botanical Axis',
    subtitle: 'Vascular filaments weaving stem, thorns, and serrated leaves',
    start: 0.16,
    end: 0.36,
  },
  {
    id: 'calyx',
    roman: 'III',
    title: 'Calyx & Heart Bud',
    subtitle: 'Sepals anchor the golden-angle spiral core',
    start: 0.36,
    end: 0.58,
  },
  {
    id: 'bloom',
    roman: 'IV',
    title: 'Phyllotaxis Unfurling',
    subtitle: 'Forty-six imbricated rose petals crystallize outward',
    start: 0.58,
    end: 0.92,
  },
  {
    id: 'living',
    roman: 'V',
    title: 'Living Rose',
    subtitle: 'Harmonic breath, luminous veins, and drifting pollen',
    start: 0.92,
    end: 1.01,
  },
];

export function getPhaseForProgress(progress: number): CreationPhase {
  const clamped = Math.max(0, Math.min(1, progress));
  for (const phase of CREATION_PHASES) {
    if (clamped >= phase.start && clamped < phase.end) {
      return phase;
    }
  }
  return CREATION_PHASES[CREATION_PHASES.length - 1];
}
