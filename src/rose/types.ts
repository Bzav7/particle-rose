export type FormationMode = 'vortex' | 'loom' | 'implosion';

export type PaletteId = 'damask' | 'blush' | 'velvet' | 'quartz';

export interface RosePalette {
  id: PaletteId;
  name: string;
  latinSubtitle: string;
  swatch: [string, string, string];
  /** Deep inner heart / bud core */
  innerColor: [number, number, number];
  /** Mid-crown lush petal rose */
  midColor: [number, number, number];
  /** Outer petal body */
  outerColor: [number, number, number];
  /** Luminous curled rim & vein highlights */
  rimHighlight: [number, number, number];
  /** Sepals & calyx base */
  sepalColor: [number, number, number];
  /** Stem & serrated leaves */
  stemColor: [number, number, number];
  /** Hooked rose thorns */
  thornColor: [number, number, number];
  /** Ambient generative stardust */
  dustColorA: [number, number, number];
  dustColorB: [number, number, number];
  /** Subtle radial backdrop glow */
  backdropGlow: string;
}

export interface RoseConfig {
  seed: number;
  palette: PaletteId;
  formationMode: FormationMode;
  bloomOpenness: number;
  particleDensity: number;
}

export interface CreationPhase {
  id: string;
  roman: string;
  title: string;
  subtitle: string;
  start: number;
  end: number;
}

export interface RoseStats {
  totalParticles: number;
  petalCount: number;
  petalParticles: number;
  botanicalParticles: number;
  stardustParticles: number;
}
