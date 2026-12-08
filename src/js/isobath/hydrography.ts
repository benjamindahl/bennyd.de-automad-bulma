import { AspectRatioKey, AspectRatioSpec, PatternConfig, WaterRipple } from './types/pattern';
import { createRng, SeededSimplex } from './noise';

export const ASPECT_RATIOS: Record<AspectRatioKey, AspectRatioSpec> = {
  free: {
    key: 'free',
    label: 'Frei (Ansicht)',
    shortLabel: 'Frei',
    ratio: null,
    exportWidth: 1400,
    exportHeight: 960,
  },
  '1:1': {
    key: '1:1',
    label: 'Quadrat (1:1)',
    shortLabel: '1:1',
    ratio: 1,
    exportWidth: 1000,
    exportHeight: 1000,
  },
  'a4-portrait': {
    key: 'a4-portrait',
    label: 'A4 Hochformat',
    shortLabel: 'A4 Hoch',
    ratio: 210 / 297,
    exportWidth: 794,
    exportHeight: 1123,
    physicalMm: { width: 210, height: 297 },
  },
  'a4-landscape': {
    key: 'a4-landscape',
    label: 'A4 Querformat',
    shortLabel: 'A4 Quer',
    ratio: 297 / 210,
    exportWidth: 1123,
    exportHeight: 794,
    physicalMm: { width: 297, height: 210 },
  },
  '16:9': {
    key: '16:9',
    label: 'Breitbild (16:9)',
    shortLabel: '16:9',
    ratio: 16 / 9,
    exportWidth: 1600,
    exportHeight: 900,
  },
};

export interface HydroFieldResult {
  values: Float32Array;
  cols: number;
  rows: number;
  minVal: number;
  maxVal: number;
}

interface SeedBundle {
  seed: string;
  primary: SeededSimplex;
  warpA: SeededSimplex;
  warpB: SeededSimplex;
  swellPhase1: number;
  swellPhase2: number;
  swellPhase3: number;
  crossAngleOffset: number;
  offsetX: number;
  offsetY: number;
}

let cachedBundle: SeedBundle | null = null;

function getSeedBundle(seed: string): SeedBundle {
  if (cachedBundle && cachedBundle.seed === seed) {
    return cachedBundle;
  }
  const rng = createRng(seed);
  cachedBundle = {
    seed,
    primary: new SeededSimplex(`${seed}:primary`),
    warpA: new SeededSimplex(`${seed}:warpA`),
    warpB: new SeededSimplex(`${seed}:warpB`),
    swellPhase1: rng() * Math.PI * 2,
    swellPhase2: rng() * Math.PI * 2,
    swellPhase3: rng() * Math.PI * 2,
    crossAngleOffset: 0.35 + rng() * 0.45,
    offsetX: (rng() - 0.5) * 40,
    offsetY: (rng() - 0.5) * 40,
  };
  return cachedBundle;
}

/**
 * Evaluates a top-down hydrographic water elevation field combining:
 * 1. Anisotropic directional current alignment
 * 2. Two-stage fluid domain warping (currents + swirling eddies)
 * 3. Multi-train ocean/river swell interference
 * 4. Interactive damped radial water ripples (cursor wake + clicks)
 */
export function evaluateHydrographicField(
  config: PatternConfig,
  cols: number,
  rows: number,
  aspect: number,
  time: number,
  ripples: WaterRipple[]
): HydroFieldResult {
  const bundle = getSeedBundle(config.seed);
  const { primary, warpA, warpB } = bundle;

  const angleRad = (config.flowAngle * Math.PI) / 180;
  const cosA = Math.cos(angleRad);
  const sinA = Math.sin(angleRad);

  const crossAngle = angleRad + bundle.crossAngleOffset;
  const cosC = Math.cos(crossAngle);
  const sinC = Math.sin(crossAngle);

  const scale = config.scale;
  const aniso = Math.max(1, config.anisotropy);
  const invAniso = 1 / aniso;
  const crossAniso = Math.sqrt(aniso);
  const turb = config.turbulence;
  const swell = config.swellMix;

  const tFlow = time * 0.24 * config.flowSpeed;
  const tZ = time * 0.11 * config.flowSpeed;

  const stride = cols + 1;
  const values = new Float32Array(stride * (rows + 1));

  let minVal = Infinity;
  let maxVal = -Infinity;

  const activeRipples: Array<{
    rx: number;
    ry: number;
    age: number;
    amp: number;
    k: number;
    radius: number;
    envelope: number;
  }> = [];

  for (let i = 0; i < ripples.length; i++) {
    const r = ripples[i];
    const age = time - r.birthTime;
    if (age < 0) continue;
    const envelope = Math.exp(-age * r.decay);
    if (envelope < 0.015) continue;
    activeRipples.push({
      rx: r.x,
      ry: r.y,
      age,
      amp: r.amplitude * config.rippleStrength * envelope,
      k: (Math.PI * 2) / r.wavelength,
      radius: age * r.speed,
      envelope,
    });
  }

  const rippleCount = activeRipples.length;

  for (let iy = 0; iy <= rows; iy++) {
    const ny = iy / rows;
    const cy = ny - 0.5;
    const rowOffset = iy * stride;

    for (let ix = 0; ix <= cols; ix++) {
      const nx = ix / cols;
      const cx = (nx - 0.5) * aspect;

      const along = cx * cosA + cy * sinA;
      const across = -cx * sinA + cy * cosA;

      const ux = along * scale * invAniso + bundle.offsetX - tFlow;
      const uy = across * scale * crossAniso + bundle.offsetY;

      const w1x = warpA.noise3D(ux * 0.65, uy * 0.65, tZ);
      const w1y = warpB.noise3D(ux * 0.65 + 7.3, uy * 0.65 - 4.1, tZ);

      let wx = ux + w1x * (0.48 * turb);
      let wy = uy + w1y * (0.48 * turb);

      if (turb > 0.15) {
        const w2x = warpB.noise3D(wx * 1.25 - 3.7, wy * 1.25 + 2.9, tZ * 1.35 + 1.7);
        const w2y = warpA.noise3D(wx * 1.25 + 5.1, wy * 1.25 - 6.2, tZ * 1.35 - 2.3);
        wx += w2x * (0.26 * turb);
        wy += w2y * (0.26 * turb);
      }

      const n1 = primary.noise3D(wx, wy, tZ * 0.85);
      const n2 = primary.noise3D(wx * 2.02 + 11.4, wy * 2.02 - 8.2, tZ * 1.15);
      const n3 = primary.noise3D(wx * 3.9 - 4.8, wy * 3.9 + 9.6, tZ * 1.5);
      const organicCurrent = n1 * 0.62 + n2 * 0.27 + n3 * 0.11;

      const sAlong = cx * cosC + cy * sinC;
      const sAcross = -cx * sinC + cy * cosC;
      const waveCoord1 =
        (across * scale * 2.4 + w1y * 1.25 * Math.max(0.4, turb)) * Math.PI -
        time * 0.9 * config.flowSpeed +
        bundle.swellPhase1;
      const waveCoord2 =
        (sAcross * scale * 1.85 + w1x * 1.1 * Math.max(0.4, turb)) * Math.PI -
        time * 0.65 * config.flowSpeed +
        bundle.swellPhase2;
      const waveCoord3 =
        ((along * 0.7 + sAlong * 0.5) * scale * 1.4 + w1x * 0.8) * Math.PI +
        time * 0.45 * config.flowSpeed +
        bundle.swellPhase3;

      const sw1 = Math.sin(waveCoord1) + 0.16 * Math.sin(2 * waveCoord1);
      const sw2 = Math.sin(waveCoord2) * 0.58;
      const sw3 = Math.cos(waveCoord3) * 0.32;
      const swellField = (sw1 + sw2 + sw3) * 0.52;

      let h = organicCurrent * (1 - swell * 0.58) + swellField * (swell * 0.88);

      if (rippleCount > 0) {
        for (let rIdx = 0; rIdx < rippleCount; rIdx++) {
          const rp = activeRipples[rIdx];
          const dx = (nx - rp.rx) * aspect;
          const dy = ny - rp.ry;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const ringDelta = dist - rp.radius;
          const spatialDecay = Math.exp(-dist * 3.4) * Math.exp(-(ringDelta * ringDelta) * 14.0);
          if (spatialDecay > 0.005) {
            h += Math.sin(ringDelta * rp.k) * rp.amp * spatialDecay;
          }
        }
      }

      values[rowOffset + ix] = h;
      if (h < minVal) minVal = h;
      if (h > maxVal) maxVal = h;
    }
  }

  return { values, cols, rows, minVal, maxVal };
}
