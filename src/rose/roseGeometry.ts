import { clamp, createRng, lerp, mixRgb, smoothstep } from './noise';
import { ROSE_PALETTES } from './palettes';
import type { RoseConfig, RoseStats } from './types';

export interface RoseGeometryBuffers {
  positions: Float32Array;
  scatter: Float32Array;
  colors: Float32Array;
  birthOrder: Float32Array;
  sizes: Float32Array;
  randoms: Float32Array;
  kinds: Float32Array;
  stats: RoseStats;
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5)); // ~137.508 deg

function pushParticle(
  arrays: {
    positions: number[];
    scatter: number[];
    colors: number[];
    birthOrder: number[];
    sizes: number[];
    randoms: number[];
    kinds: number[];
  },
  tx: number,
  ty: number,
  tz: number,
  sx: number,
  sy: number,
  sz: number,
  r: number,
  g: number,
  b: number,
  birth: number,
  size: number,
  kind: number,
  edgeAccent: number,
  rng: () => number
): void {
  arrays.positions.push(tx, ty, tz);
  arrays.scatter.push(sx, sy, sz);
  arrays.colors.push(r, g, b);
  arrays.birthOrder.push(clamp(birth, 0, 1));
  arrays.sizes.push(size);
  arrays.randoms.push(rng(), rng(), rng(), edgeAccent);
  arrays.kinds.push(kind);
}

/**
 * Generates an artistic spiral-nebula scatter coordinate so at progress=0
 * particles form a luminous suspended rose-gold stardust vortex.
 */
function sampleNebulaScatter(
  rng: () => number,
  targetY: number,
  biasAngle: number
): [number, number, number] {
  const arm = Math.floor(rng() * 3);
  const radial = 1.05 + Math.pow(rng(), 0.72) * 3.1;
  const armAngle =
    (arm * Math.PI * 2) / 3 +
    radial * 0.85 +
    biasAngle * 0.35 +
    (rng() - 0.5) * 1.45;
  const x = Math.cos(armAngle) * radial + (rng() - 0.5) * 0.6;
  const z = Math.sin(armAngle) * radial + (rng() - 0.5) * 0.6;
  const y =
    targetY * 0.35 +
    Math.sin(radial * 1.3 + armAngle) * 0.5 +
    (rng() - 0.5) * 1.45;
  return [x, y, z];
}

function stemSpinePoint(t: number): [number, number, number] {
  const x = 0.12 * Math.sin(t * Math.PI * 1.1) - 0.03 * t;
  const z = 0.07 * Math.sin(t * Math.PI * 1.6 + 0.45);
  const y = lerp(-0.08, -1.78, t);
  return [x, y, z];
}

export function generateRoseBuffers(config: RoseConfig): RoseGeometryBuffers {
  const rng = createRng(config.seed);
  const palette = ROSE_PALETTES[config.palette];
  const density = clamp(config.particleDensity, 0.5, 1.35);
  const openness = clamp(config.bloomOpenness, 0.55, 1.22);

  const arrays = {
    positions: [] as number[],
    scatter: [] as number[],
    colors: [] as number[],
    birthOrder: [] as number[],
    sizes: [] as number[],
    randoms: [] as number[],
    kinds: [] as number[],
  };

  // ---------------------------------------------------------------------------
  // 1. PHYLLOTAXIS ROSE PETALS (46 broad, cupped, overlapping rose petals)
  // ---------------------------------------------------------------------------
  const petalCount = 46;
  let petalParticles = 0;

  for (let i = 0; i < petalCount; i++) {
    const p = i / (petalCount - 1); // 0 = innermost coiled bud, 1 = outermost lush petal
    const azimuth = i * GOLDEN_ANGLE + (rng() - 0.5) * 0.075;
    const petalPhase = rng() * Math.PI * 2;

    // Rose receptacle dome: inner petals sit slightly higher, outer attach lower
    const baseRadius = 0.045 + 0.31 * Math.pow(p, 1.25);
    const baseY = 0.25 - 0.2 * Math.pow(p, 1.15);

    // Sculpted rose cup: stays cupped rather than splaying flat like a daisy
    const innerTilt = lerp(0.05, 0.22, smoothstep(0, 0.26, p));
    const outerTilt = lerp(0.0, 0.48 * openness, smoothstep(0.18, 1.0, p));
    const tilt = innerTilt + outerTilt + (rng() - 0.5) * 0.035;

    // Compact, lush rose proportions: inner core rises cleanly, outer petals cradle it
    const petalLength =
      (0.64 + 0.52 * Math.pow(p, 0.72)) * (0.94 + 0.06 * openness);

    // Broad wrap angle around the flower axis so every petal forms a full rounded bowl
    const petalHalfAngle =
      lerp(1.22, 0.84, Math.pow(p, 0.65)) * (0.96 + 0.04 * openness);

    // Area-balanced particle budget so the heart isn't over-exposed relative to outer petals
    const countForPetal = Math.round(lerp(420, 1580, Math.pow(p, 0.85)) * density);

    // Core density attenuation prevents additive whiteout in the dense rose center
    const coreLightScale = lerp(0.56, 1.0, smoothstep(0.0, 0.45, p));

    for (let k = 0; k < countForPetal; k++) {
      const stratumRoll = rng();
      let rho: number;
      let psi: number;
      let isRim = false;
      let isVein = false;

      if (stratumRoll < 0.3) {
        // Luminous rolled upper & lateral rim contour — defines every overlapping petal
        isRim = true;
        rho = 0.945 + Math.pow(rng(), 0.4) * 0.055;
        psi = rng() * 2 - 1;
      } else if (stratumRoll < 0.5) {
        // Fine radiating botanical veins
        isVein = true;
        const veinCount = 9;
        const veinIdx = Math.floor(rng() * veinCount);
        const veinBase = (veinIdx / (veinCount - 1)) * 2 - 1;
        rho = 0.08 + rng() * 0.9;
        psi = clamp(
          veinBase + Math.sin(rho * 3.0 + veinBase) * 0.03 + (rng() - 0.5) * 0.015,
          -1,
          1
        );
      } else {
        // Velvety petal lamina
        rho = Math.pow(rng(), 0.56);
        psi = rng() * 2 - 1;
      }

      // Smooth rounded obovate rose petal profile
      const xi = psi * (Math.PI * 0.46);
      const heartDip = 0.028 * Math.exp(-20 * psi * psi) * smoothstep(0.28, 0.85, p);
      const rimArc = 1.0 - 0.09 * Math.pow(Math.sin(xi), 2) - heartDip;

      const rFan = rho * rimArc;
      const u = rFan * Math.sin(xi);
      const s = clamp(rFan * Math.cos(xi * 0.82), 0, 1.02);

      // Cup belly
      const cupBelly =
        0.16 *
        Math.sin(Math.PI * Math.pow(clamp(s, 0, 1), 0.78)) *
        (0.55 + 0.45 * (1 - p * 0.2));

      // Tight inward curl on innermost bud petals
      const inwardPinch =
        p < 0.28 ? -0.095 * (1 - p / 0.28) * Math.pow(s, 2.1) : 0;

      // Sensual outer lip recurve (top edge curls gracefully outward & slightly down)
      const lipT = smoothstep(0.68, 1.0, s);
      const shoulderScroll = 0.68 + 0.32 * Math.pow(Math.sin(xi * 1.3), 2);
      const recurve =
        Math.pow(lipT, 1.6) *
        smoothstep(0.18, 0.58, p) *
        shoulderScroll *
        (0.72 + 0.28 * openness);

      const ruffle =
        Math.sin(psi * 4.0 + petalPhase) *
        0.022 *
        smoothstep(0.4, 1.0, p) *
        Math.pow(s, 2.0);

      const veinRidge = Math.sin(psi * Math.PI * 9) * 0.004 * s;

      // Radial distance from rose vertical axis (compact: max r ~ 1.25)
      const rOut =
        baseRadius +
        petalLength * s * Math.sin(tilt) +
        cupBelly +
        inwardPinch +
        recurve * (0.14 + 0.09 * p) +
        ruffle +
        veinRidge;

      const yLocal =
        baseY +
        petalLength * s * Math.cos(tilt) -
        recurve * (0.065 + 0.055 * p) +
        ruffle * 0.3 -
        0.03 * u * u * s;

      // Broad lateral wrap around rose axis with spiral imbrication
      const widthEnvelope =
        0.24 +
        0.76 * Math.pow(Math.sin(Math.min(1, s * 1.15) * Math.PI * 0.5), 0.62);
      const dTheta = u * petalHalfAngle * widthEnvelope;
      const imbricateR = rOut + u * (0.038 + 0.022 * (1 - p));
      const theta = azimuth + dTheta;

      const tx = imbricateR * Math.sin(theta);
      const tz = imbricateR * Math.cos(theta);
      const ty = yLocal;

      // Color gradient: rich velvet magenta heart -> luminous pink body -> blush rim
      let rgb = mixRgb(palette.innerColor, palette.midColor, smoothstep(0.0, 0.48, p));
      rgb = mixRgb(rgb, palette.outerColor, smoothstep(0.42, 0.96, p));
      rgb = mixRgb(rgb, palette.rimHighlight, smoothstep(0.7, 1.0, s) * 0.42);

      if (isRim) {
        rgb = mixRgb(rgb, palette.rimHighlight, 0.62);
      } else if (isVein) {
        rgb = mixRgb(rgb, palette.rimHighlight, 0.22);
      }

      const shade = (0.9 + rng() * 0.16) * coreLightScale;
      const [sx, sy, sz] = sampleNebulaScatter(rng, ty, theta);

      const layerBirth = lerp(0.32, 0.9, Math.pow(p, 0.92));
      const structureLead = isVein ? -0.035 : isRim ? -0.02 : 0.015;
      const birth = layerBirth + structureLead + (rng() - 0.5) * 0.042;

      const size = isRim
        ? lerp(0.95, 1.38, rng())
        : isVein
          ? lerp(0.78, 1.12, rng())
          : lerp(0.82, 1.25, rng());

      const edgeAccent = isRim ? 1.0 : isVein ? 0.6 : smoothstep(0.65, 1.0, s) * 0.3;

      pushParticle(
        arrays,
        tx,
        ty,
        tz,
        sx,
        sy,
        sz,
        rgb[0] * shade,
        rgb[1] * shade,
        rgb[2] * shade,
        birth,
        size,
        0.0,
        edgeAccent,
        rng
      );
      petalParticles++;
    }
  }

  // ---------------------------------------------------------------------------
  // 2. RECEPTACLE / HIP & 5 ARCHING SEPALS
  // ---------------------------------------------------------------------------
  let botanicalParticles = 0;

  const hipCount = Math.round(900 * density);
  for (let i = 0; i < hipCount; i++) {
    const t = rng();
    const theta = rng() * Math.PI * 2;
    const radius = 0.045 + 0.16 * Math.sin(Math.PI * Math.pow(t, 0.65));
    const tx = Math.cos(theta) * radius;
    const tz = Math.sin(theta) * radius;
    const ty = lerp(0.15, -0.1, t);

    const [sx, sy, sz] = sampleNebulaScatter(rng, ty, theta);
    const rgb = mixRgb(palette.stemColor, palette.sepalColor, 1 - t * 0.55);
    const shade = 0.88 + rng() * 0.24;

    pushParticle(
      arrays,
      tx,
      ty,
      tz,
      sx,
      sy,
      sz,
      rgb[0] * shade,
      rgb[1] * shade,
      rgb[2] * shade,
      lerp(0.24, 0.34, 1 - t) + (rng() - 0.5) * 0.03,
      lerp(0.88, 1.25, rng()),
      2.0,
      0.2,
      rng
    );
    botanicalParticles++;
  }

  const sepalCount = 5;
  const perSepal = Math.round(520 * density);
  for (let sIdx = 0; sIdx < sepalCount; sIdx++) {
    const baseAngle = (sIdx / sepalCount) * Math.PI * 2 + 0.35 + (rng() - 0.5) * 0.12;
    for (let k = 0; k < perSepal; k++) {
      const t = Math.pow(rng(), 0.82);
      const isEdge = rng() < 0.36;
      const lat = isEdge ? (rng() < 0.5 ? -1 : 1) * (0.9 + rng() * 0.1) : rng() * 2 - 1;

      const maxHalfWidth =
        0.15 * Math.sin(Math.PI * Math.pow(t, 0.52)) * Math.pow(1 - t * 0.85, 0.6);
      const rSpan = 0.16 + 0.62 * t * (0.88 + 0.12 * openness);
      const yArc = 0.11 + 0.07 * Math.sin(t * Math.PI * 0.85) - 0.3 * Math.pow(t, 1.65);

      const dAng = lat * (maxHalfWidth / Math.max(0.2, rSpan));
      const theta = baseAngle + dAng;

      const tx = rSpan * Math.sin(theta);
      const tz = rSpan * Math.cos(theta);
      const ty = yArc + (1 - Math.abs(lat)) * 0.02 * (1 - t);

      const [sx, sy, sz] = sampleNebulaScatter(rng, ty, theta);
      const rgb = mixRgb(palette.sepalColor, palette.rimHighlight, isEdge ? 0.12 : 0.0);
      const shade = 0.9 + rng() * 0.25;

      pushParticle(
        arrays,
        tx,
        ty,
        tz,
        sx,
        sy,
        sz,
        rgb[0] * shade,
        rgb[1] * shade,
        rgb[2] * shade,
        lerp(0.28, 0.42, t) + (rng() - 0.5) * 0.03,
        isEdge ? 1.15 : 0.92,
        2.0,
        isEdge ? 0.55 : 0.15,
        rng
      );
      botanicalParticles++;
    }
  }

  // ---------------------------------------------------------------------------
  // 3. GRACEFUL CURVED STEM, HOOKED THORNS & COMPOUND SERRATED LEAVES
  // ---------------------------------------------------------------------------
  const stemCount = Math.round(2200 * density);
  for (let i = 0; i < stemCount; i++) {
    const t = rng();
    const [cx, cy, cz] = stemSpinePoint(t);
    const theta = rng() * Math.PI * 2;
    const radius = lerp(0.052, 0.038, t) * (0.88 + rng() * 0.22);

    const tx = cx + Math.cos(theta) * radius;
    const tz = cz + Math.sin(theta) * radius;
    const ty = cy;

    const [sx, sy, sz] = sampleNebulaScatter(rng, ty, theta);
    const rgb = mixRgb(palette.stemColor, palette.sepalColor, (1 - t) * 0.45);
    const shade = 0.85 + rng() * 0.28;

    pushParticle(
      arrays,
      tx,
      ty,
      tz,
      sx,
      sy,
      sz,
      rgb[0] * shade,
      rgb[1] * shade,
      rgb[2] * shade,
      lerp(0.25, 0.06, t) + (rng() - 0.5) * 0.03,
      lerp(0.8, 1.2, rng()),
      1.0,
      0.15,
      rng
    );
    botanicalParticles++;
  }

  // 5 Hooked Thorns
  const thornSpecs = [
    { t: 0.17, angle: 0.5 },
    { t: 0.34, angle: 2.7 },
    { t: 0.52, angle: 4.5 },
    { t: 0.69, angle: 1.2 },
    { t: 0.84, angle: 3.8 },
  ];
  const perThorn = Math.round(90 * density);

  for (const thorn of thornSpecs) {
    const [cx, cy, cz] = stemSpinePoint(thorn.t);
    const dirX = Math.cos(thorn.angle);
    const dirZ = Math.sin(thorn.angle);
    const tanX = -dirZ;
    const tanZ = dirX;

    for (let k = 0; k < perThorn; k++) {
      const h = Math.pow(rng(), 0.72);
      const baseR = 0.028 * (1 - h);
      const ang = rng() * Math.PI * 2;

      const reach = 0.04 + h * 0.115;
      const hookDip = -0.05 * h * h;

      const tx = cx + dirX * reach + tanX * Math.cos(ang) * baseR;
      const tz = cz + dirZ * reach + tanZ * Math.cos(ang) * baseR;
      const ty = cy + hookDip + Math.sin(ang) * baseR * 1.35;

      const [sx, sy, sz] = sampleNebulaScatter(rng, ty, thorn.angle);
      const rgb = mixRgb(palette.stemColor, palette.thornColor, smoothstep(0.15, 0.85, h));

      pushParticle(
        arrays,
        tx,
        ty,
        tz,
        sx,
        sy,
        sz,
        rgb[0],
        rgb[1],
        rgb[2],
        lerp(0.25, 0.06, thorn.t) + 0.04 + h * 0.02,
        lerp(0.75, 1.1, 1 - h * 0.4),
        1.0,
        0.4,
        rng
      );
      botanicalParticles++;
    }
  }

  // 2 Compound Leaf Sprays positioned clearly above the bottom HUD dock
  const leafBranches = [
    { stemT: 0.27, yaw: -2.45, pitch: 0.25, scale: 0.96 },
    { stemT: 0.47, yaw: 0.48, pitch: 0.18, scale: 1.04 },
  ];

  const leafletCountPerBranch = Math.round(1850 * density);

  for (const branch of leafBranches) {
    const [bx, by, bz] = stemSpinePoint(branch.stemT);
    const dirX = Math.cos(branch.yaw);
    const dirZ = Math.sin(branch.yaw);
    const sideX = -dirZ;
    const sideZ = dirX;

    const leaflets = [
      { distAlongPetiole: 0.54 * branch.scale, sideOffset: 0, angleOffset: 0, size: 1.0 },
      { distAlongPetiole: 0.25 * branch.scale, sideOffset: -0.05, angleOffset: -0.92, size: 0.72 },
      { distAlongPetiole: 0.25 * branch.scale, sideOffset: 0.05, angleOffset: 0.92, size: 0.72 },
    ];

    const petioleCount = Math.round(leafletCountPerBranch * 0.12);
    for (let k = 0; k < petioleCount; k++) {
      const pt = rng();
      const len = 0.54 * branch.scale * pt;
      const archY = Math.sin(pt * Math.PI * 0.75) * 0.11 - pt * 0.07;
      const jitter = (rng() - 0.5) * 0.016;
      const tx = bx + dirX * len + sideX * jitter;
      const tz = bz + dirZ * len + sideZ * jitter;
      const ty = by + archY + (rng() - 0.5) * 0.014;

      const [sx, sy, sz] = sampleNebulaScatter(rng, ty, branch.yaw);
      pushParticle(
        arrays,
        tx,
        ty,
        tz,
        sx,
        sy,
        sz,
        palette.stemColor[0],
        palette.stemColor[1],
        palette.stemColor[2],
        lerp(0.25, 0.06, branch.stemT) + pt * 0.06,
        0.95,
        1.0,
        0.2,
        rng
      );
      botanicalParticles++;
    }

    const bladeBudget = Math.round((leafletCountPerBranch * 0.88) / leaflets.length);
    for (const lf of leaflets) {
      const originX = bx + dirX * lf.distAlongPetiole + sideX * lf.sideOffset;
      const originZ = bz + dirZ * lf.distAlongPetiole + sideZ * lf.sideOffset;
      const originY =
        by +
        Math.sin((lf.distAlongPetiole / (0.54 * branch.scale)) * Math.PI * 0.75) * 0.11 -
        (lf.distAlongPetiole / (0.54 * branch.scale)) * 0.07;

      const lyaw = branch.yaw + lf.angleOffset;
      const lDirX = Math.cos(lyaw);
      const lDirZ = Math.sin(lyaw);
      const lSideX = -lDirZ;
      const lSideZ = lDirX;

      const leafLen = 0.52 * branch.scale * lf.size;
      const leafWidth = 0.21 * branch.scale * lf.size;

      for (let k = 0; k < bladeBudget; k++) {
        const s = Math.pow(rng(), 0.78);
        const mode = rng();

        let lat: number;
        let isEdge = false;
        let isVein = false;

        if (mode < 0.32) {
          isEdge = true;
          lat = rng() < 0.5 ? -1 : 1;
        } else if (mode < 0.5) {
          isVein = true;
          if (rng() < 0.38) {
            lat = (rng() - 0.5) * 0.04;
          } else {
            const side = rng() < 0.5 ? -1 : 1;
            const veinT = rng();
            lat = side * veinT * 0.92;
          }
        } else {
          lat = rng() * 2 - 1;
        }

        const envelope = Math.sin(Math.PI * Math.pow(s, 0.62)) * Math.pow(1 - s * 0.65, 0.32);
        const serration = 1 + 0.095 * Math.sin(s * 26.0) * smoothstep(0.1, 0.9, s);
        const halfW = leafWidth * envelope * serration;

        const vFold = Math.abs(lat) * 0.03 * envelope;
        const droop = -0.12 * Math.pow(s, 1.8) + 0.04 * Math.sin(s * Math.PI);

        const along = s * leafLen;
        const across = lat * halfW;

        const tx = originX + lDirX * along + lSideX * across;
        const tz = originZ + lDirZ * along + lSideZ * across;
        const ty = originY + droop + vFold + branch.pitch * along * 0.15;

        const [sx, sy, sz] = sampleNebulaScatter(rng, ty, lyaw);
        let rgb = mixRgb(palette.stemColor, palette.sepalColor, 0.45 + s * 0.4);
        if (isEdge) {
          rgb = mixRgb(rgb, palette.sepalColor, 0.7);
        } else if (isVein) {
          rgb = mixRgb(rgb, palette.sepalColor, 0.55);
        }
        const shade = 0.88 + rng() * 0.24;

        pushParticle(
          arrays,
          tx,
          ty,
          tz,
          sx,
          sy,
          sz,
          rgb[0] * shade,
          rgb[1] * shade,
          rgb[2] * shade,
          lerp(0.25, 0.06, branch.stemT) + 0.05 + s * 0.07,
          isEdge ? 1.08 : isVein ? 0.9 : 0.85,
          1.0,
          isEdge ? 0.55 : isVein ? 0.35 : 0.1,
          rng
        );
        botanicalParticles++;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 4. AMBIENT GENERATIVE STARDUST & GOLDEN POLLEN (5,400 drifting particles)
  // ---------------------------------------------------------------------------
  const stardustParticles = Math.round(5400 * density);
  for (let i = 0; i < stardustParticles; i++) {
    const r = 0.65 + Math.pow(rng(), 0.72) * 3.1;
    const theta = rng() * Math.PI * 2;
    const ty = lerp(-2.0, 2.0, rng());
    const tx = Math.cos(theta) * r;
    const tz = Math.sin(theta) * r;

    const [sx, sy, sz] = sampleNebulaScatter(rng, ty, theta);
    const rgb = mixRgb(palette.dustColorA, palette.dustColorB, rng());

    pushParticle(
      arrays,
      tx,
      ty,
      tz,
      sx,
      sy,
      sz,
      rgb[0],
      rgb[1],
      rgb[2],
      rng(),
      lerp(0.6, 1.65, Math.pow(rng(), 2.3)),
      3.0,
      rng(),
      rng
    );
  }

  const totalParticles = arrays.positions.length / 3;

  return {
    positions: new Float32Array(arrays.positions),
    scatter: new Float32Array(arrays.scatter),
    colors: new Float32Array(arrays.colors),
    birthOrder: new Float32Array(arrays.birthOrder),
    sizes: new Float32Array(arrays.sizes),
    randoms: new Float32Array(arrays.randoms),
    kinds: new Float32Array(arrays.kinds),
    stats: {
      totalParticles,
      petalCount,
      petalParticles,
      botanicalParticles,
      stardustParticles,
    },
  };
}
