import { ContourPolyline, PatternConfig, Point2D } from './types/pattern';
import { HydroFieldResult } from './hydrography';
import { SeededSimplex } from './noise';

interface Segment {
  e1: number;
  p1: Point2D;
  e2: number;
  p2: Point2D;
}

const MS_CASES: ReadonlyArray<ReadonlyArray<[number, number]>> = [
  [],
  [[3, 0]],
  [[0, 1]],
  [[3, 1]],
  [[1, 2]],
  [[3, 0], [1, 2]],
  [[0, 2]],
  [[3, 2]],
  [[2, 3]],
  [[2, 0]],
  [[0, 1], [2, 3]],
  [[2, 1]],
  [[1, 3]],
  [[1, 0]],
  [[0, 3]],
  [],
];

const MS_SADDLE_ALT_5: ReadonlyArray<[number, number]> = [[3, 2], [0, 1]];
const MS_SADDLE_ALT_10: ReadonlyArray<[number, number]> = [[0, 3], [1, 2]];

function interpEdge(
  edge: number,
  ix: number,
  iy: number,
  tl: number,
  tr: number,
  br: number,
  bl: number,
  iso: number,
  cellW: number,
  cellH: number
): Point2D {
  const safeT = (a: number, b: number): number => {
    const d = b - a;
    if (Math.abs(d) < 1e-7) return 0.5;
    const t = (iso - a) / d;
    return t < 0 ? 0 : t > 1 ? 1 : t;
  };

  switch (edge) {
    case 0:
      return { x: (ix + safeT(tl, tr)) * cellW, y: iy * cellH };
    case 1:
      return { x: (ix + 1) * cellW, y: (iy + safeT(tr, br)) * cellH };
    case 2:
      return { x: (ix + safeT(bl, br)) * cellW, y: (iy + 1) * cellH };
    default:
      return { x: ix * cellW, y: (iy + safeT(tl, bl)) * cellH };
  }
}

function edgeId(edge: number, ix: number, iy: number, cols: number, rows: number): number {
  const horizCount = cols * (rows + 1);
  switch (edge) {
    case 0:
      return iy * cols + ix;
    case 2:
      return (iy + 1) * cols + ix;
    case 3:
      return horizCount + iy * (cols + 1) + ix;
    default:
      return horizCount + iy * (cols + 1) + (ix + 1);
  }
}

function chainSegments(segments: Segment[]): Array<{ points: Point2D[]; closed: boolean }> {
  if (segments.length === 0) return [];

  const edgeToSegs = new Map<number, number[]>();
  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    let list1 = edgeToSegs.get(s.e1);
    if (!list1) {
      list1 = [i];
      edgeToSegs.set(s.e1, list1);
    } else {
      list1.push(i);
    }
    let list2 = edgeToSegs.get(s.e2);
    if (!list2) {
      list2 = [i];
      edgeToSegs.set(s.e2, list2);
    } else {
      list2.push(i);
    }
  }

  const visited = new Uint8Array(segments.length);
  const chains: Array<{ points: Point2D[]; closed: boolean }> = [];

  const extendDirection = (startEdge: number, outPoints: Point2D[]): boolean => {
    let currEdge = startEdge;
    while (true) {
      const candidates = edgeToSegs.get(currEdge);
      if (!candidates) return false;
      let nextIdx = -1;
      for (let c = 0; c < candidates.length; c++) {
        if (!visited[candidates[c]]) {
          nextIdx = candidates[c];
          break;
        }
      }
      if (nextIdx === -1) return false;
      visited[nextIdx] = 1;
      const seg = segments[nextIdx];
      if (seg.e1 === currEdge) {
        outPoints.push(seg.p2);
        currEdge = seg.e2;
      } else {
        outPoints.push(seg.p1);
        currEdge = seg.e1;
      }
      if (currEdge === startEdge) return true;
    }
  };

  for (let i = 0; i < segments.length; i++) {
    if (visited[i]) continue;
    visited[i] = 1;
    const seg = segments[i];

    const forward: Point2D[] = [seg.p1, seg.p2];
    let closed = false;
    let currEdge = seg.e2;
    while (true) {
      const candidates = edgeToSegs.get(currEdge);
      if (!candidates) break;
      let nextIdx = -1;
      for (let c = 0; c < candidates.length; c++) {
        if (!visited[candidates[c]]) {
          nextIdx = candidates[c];
          break;
        }
      }
      if (nextIdx === -1) break;
      visited[nextIdx] = 1;
      const nextSeg = segments[nextIdx];
      if (nextSeg.e1 === currEdge) {
        forward.push(nextSeg.p2);
        currEdge = nextSeg.e2;
      } else {
        forward.push(nextSeg.p1);
        currEdge = nextSeg.e1;
      }
      if (currEdge === seg.e1) {
        closed = true;
        break;
      }
    }

    if (closed) {
      if (forward.length > 2) {
        forward.pop();
      }
      if (forward.length >= 4) {
        chains.push({ points: forward, closed: true });
      }
    } else {
      const backward: Point2D[] = [];
      extendDirection(seg.e1, backward);
      if (backward.length > 0) {
        backward.reverse();
        const merged = backward.concat(forward);
        if (merged.length >= 3) {
          chains.push({ points: merged, closed: false });
        }
      } else if (forward.length >= 3) {
        chains.push({ points: forward, closed: false });
      }
    }
  }

  return chains;
}

function smoothChaikin(points: Point2D[], closed: boolean, passes: number): Point2D[] {
  let pts = points;
  for (let p = 0; p < passes; p++) {
    const n = pts.length;
    if (n < 3) break;
    const next: Point2D[] = [];
    if (closed) {
      for (let i = 0; i < n; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % n];
        next.push(
          { x: 0.75 * a.x + 0.25 * b.x, y: 0.75 * a.y + 0.25 * b.y },
          { x: 0.25 * a.x + 0.75 * b.x, y: 0.25 * a.y + 0.75 * b.y }
        );
      }
    } else {
      next.push(pts[0]);
      for (let i = 0; i < n - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        next.push(
          { x: 0.75 * a.x + 0.25 * b.x, y: 0.75 * a.y + 0.25 * b.y },
          { x: 0.25 * a.x + 0.75 * b.x, y: 0.25 * a.y + 0.75 * b.y }
        );
      }
      next.push(pts[n - 1]);
    }
    pts = next;
  }
  return pts;
}

let cachedWobbleSeed = '';
let cachedWobbleNoise: SeededSimplex | null = null;

function getWobbleNoise(seed: string): SeededSimplex {
  if (cachedWobbleNoise && cachedWobbleSeed === seed) {
    return cachedWobbleNoise;
  }
  cachedWobbleSeed = seed;
  cachedWobbleNoise = new SeededSimplex(`${seed}:handink`);
  return cachedWobbleNoise;
}

function applyHandDrawnWobble(
  points: Point2D[],
  closed: boolean,
  levelIndex: number,
  config: PatternConfig,
  noise: SeededSimplex
): Point2D[] {
  const amp = config.wobbleAmount;
  if (amp <= 0.02 || points.length < 3) return points;

  const n = points.length;
  const freq = 0.014 * config.wobbleFrequency;
  const fineFreq = 0.048 * config.wobbleFrequency;
  const levelOffset = levelIndex * 19.37;
  const out: Point2D[] = new Array(n);

  for (let i = 0; i < n; i++) {
    const curr = points[i];
    const prev = i === 0 ? (closed ? points[n - 1] : curr) : points[i - 1];
    const next = i === n - 1 ? (closed ? points[0] : curr) : points[i + 1];

    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.sqrt(tx * tx + ty * ty) || 1;
    const nx = -ty / len;
    const ny = tx / len;

    const drift = noise.noise2D(curr.x * freq + levelOffset, curr.y * freq - levelOffset * 0.6);
    const tremor = noise.noise2D(curr.x * fineFreq - levelOffset * 0.4, curr.y * fineFreq + levelOffset);
    const disp = (drift * 0.72 + tremor * 0.28) * amp;

    out[i] = {
      x: curr.x + nx * disp,
      y: curr.y + ny * disp,
    };
  }

  return out;
}

function applyInkBreaks(
  points: Point2D[],
  closed: boolean,
  levelIndex: number,
  inkBreaks: number,
  noise: SeededSimplex
): Array<{ points: Point2D[]; closed: boolean }> {
  if (inkBreaks <= 0.01 || points.length < 6) {
    return [{ points, closed }];
  }

  const threshold = 1.0 - inkBreaks * 1.15;
  const freq = 0.018;
  const offset = levelIndex * 31.13;

  const workPts = closed ? [...points, points[0]] : points;
  const segments: Array<{ points: Point2D[]; closed: boolean }> = [];
  let current: Point2D[] = [];
  let brokeAny = false;

  for (let i = 0; i < workPts.length; i++) {
    const pt = workPts[i];
    const nVal = (noise.noise2D(pt.x * freq + offset, pt.y * freq - offset) + 1) * 0.5;
    if (nVal > threshold) {
      brokeAny = true;
      if (current.length >= 3) {
        segments.push({ points: current, closed: false });
      }
      current = [];
    } else {
      current.push(pt);
    }
  }

  if (!brokeAny) {
    return [{ points, closed }];
  }

  if (current.length >= 3) {
    segments.push({ points: current, closed: false });
  }
  return segments;
}

export function extractWaterContours(
  field: HydroFieldResult,
  width: number,
  height: number,
  config: PatternConfig
): ContourPolyline[] {
  const { values, cols, rows } = field;
  const stride = cols + 1;
  const cellW = width / cols;
  const cellH = height / rows;

  const rangeMin = -1.05;
  const rangeMax = 1.05;
  const count = Math.max(4, Math.round(config.contourCount));
  const wobbleNoise = getWobbleNoise(config.seed);

  const allContours: ContourPolyline[] = [];

  for (let l = 0; l < count; l++) {
    const t = (l + 0.5) / count;
    const iso = rangeMin + t * (rangeMax - rangeMin);
    const isIndex = config.indexEvery > 0 && l % config.indexEvery === 0;

    const segments: Segment[] = [];

    for (let iy = 0; iy < rows; iy++) {
      const rowA = iy * stride;
      const rowB = (iy + 1) * stride;
      for (let ix = 0; ix < cols; ix++) {
        const tl = values[rowA + ix];
        const tr = values[rowA + ix + 1];
        const br = values[rowB + ix + 1];
        const bl = values[rowB + ix];

        let mask = 0;
        if (tl >= iso) mask |= 1;
        if (tr >= iso) mask |= 2;
        if (br >= iso) mask |= 4;
        if (bl >= iso) mask |= 8;

        if (mask === 0 || mask === 15) continue;

        let pairs = MS_CASES[mask];
        if (mask === 5) {
          const center = 0.25 * (tl + tr + br + bl);
          if (center >= iso) pairs = MS_SADDLE_ALT_5;
        } else if (mask === 10) {
          const center = 0.25 * (tl + tr + br + bl);
          if (center >= iso) pairs = MS_SADDLE_ALT_10;
        }

        for (let p = 0; p < pairs.length; p++) {
          const [ea, eb] = pairs[p];
          segments.push({
            e1: edgeId(ea, ix, iy, cols, rows),
            p1: interpEdge(ea, ix, iy, tl, tr, br, bl, iso, cellW, cellH),
            e2: edgeId(eb, ix, iy, cols, rows),
            p2: interpEdge(eb, ix, iy, tl, tr, br, bl, iso, cellW, cellH),
          });
        }
      }
    }

    const chains = chainSegments(segments);
    for (let c = 0; c < chains.length; c++) {
      const ch = chains[c];
      const smoothed =
        config.smoothingPasses > 0
          ? smoothChaikin(ch.points, ch.closed, config.smoothingPasses)
          : ch.points;
      const inked = applyHandDrawnWobble(smoothed, ch.closed, l, config, wobbleNoise);
      const pieces = applyInkBreaks(inked, ch.closed, l, config.inkBreaks, wobbleNoise);

      for (let k = 0; k < pieces.length; k++) {
        allContours.push({
          points: pieces[k].points,
          closed: pieces[k].closed,
          levelIndex: l,
          levelValue: iso,
          isIndex,
        });
      }
    }
  }

  return allContours;
}
