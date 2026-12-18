# Rosa — Generative Particle Art

A minimalist one-page 3D generative particle art experience that crystallizes a pink rose out of drifting stardust using React, TypeScript, Three.js, and custom GLSL shaders.

**Live Preview:** [http://rose-generator.netlify.app/](http://rose-generator.netlify.app/)

## Features

- **Botanical Particle Architecture:** Generates 46 golden-angle phyllotaxis rose petals (with curled rims, radial venation, and velvety lamina), a receptacle hip, 5 arching sepals, a curved stem with 5 hooked thorns, 2 compound serrated leaf branches, and 5,400 ambient stardust/pollen particles.
- **Custom GLSL Shaders & Post-Processing:** Animates particles from a 3D curl-flow nebula into the blooming rose using quintic easing and renders with `AdditiveBlending`, ACES filmic tone mapping, and `UnrealBloomPass`.
- **Randomized Variations (`New Seed`):** Clicking **New Seed** generates a new deterministic seed while randomly choosing a pink rose palette (`Damask Rose`, `Champagne Blush`, `Velvet Magenta`, or `Rose Quartz`), formation physics mode (`vortex`, `loom`, or `implosion`), bloom openness, and glow intensity.
- **Continuous Orbit Camera:** Smooth auto-orbiting `OrbitControls` with drag-to-rotate and scroll-to-zoom.

## Tech Stack

- **React 19** & **TypeScript**
- **Three.js** (`OrbitControls`, `EffectComposer`, `RenderPass`, `UnrealBloomPass`, `OutputPass`)
- **Tailwind CSS v4** & **Lucide React**
- **Vite**

## Getting Started

```bash
npm install
npm run dev
```

### Other Scripts

- `npm run build` — Type-check with TypeScript (`tsc --noEmit`) and build for production with Vite
- `npm run preview` — Preview the production build locally

## Project Structure

```text
src/
├── App.tsx                         # Top-level state and randomized New Seed generator
├── components/
│   ├── ParticleRoseCanvas.tsx      # React wrapper for the Three.js WebGL canvas
│   └── RoseHud.tsx                 # Minimalist HUD (Rosa title, seed label, New Seed button)
└── rose/
    ├── RoseEngine.ts               # Three.js scene, OrbitControls, and UnrealBloomPass pipeline
    ├── roseGeometry.ts             # Procedural phyllotaxis rose, stem, thorns, leaves & stardust
    ├── shaders.ts                  # Vertex & fragment GLSL particle shaders
    ├── palettes.ts                 # Pink rose color palettes
    ├── noise.ts                    # Deterministic Mulberry32 PRNG and math helpers
    └── types.ts                    # Shared TypeScript interfaces
```
