import type { Random } from '@shared/lib/random';
import { gaussian, type Point } from './regression';

/** A polynomial in u = x rescaled to [-1, 1] over [lo, hi], which keeps high degrees numerically stable. */
export interface Poly {
  readonly coef: readonly number[];
  readonly lo: number;
  readonly hi: number;
}

function unit(x: number, lo: number, hi: number): number {
  return (2 * (x - lo)) / (hi - lo || 1) - 1;
}

export function evalPoly(poly: Poly, x: number): number {
  const u = unit(x, poly.lo, poly.hi);
  return poly.coef.reduceRight((sum, c) => sum * u + c, 0);
}

type Matrix = number[][];

function cell(m: Matrix, i: number, j: number): number {
  return m[i]?.[j] ?? 0;
}

function put(m: Matrix, i: number, j: number, value: number): void {
  const row = m[i];
  if (row) {
    row[j] = value;
  }
}

/** Reflects columns k.. of `m` (and the right-hand side in its last column) by the Householder vector `v`. */
function reflect(m: Matrix, v: readonly number[], k: number): void {
  const vv = v.reduce((sum, x) => sum + x * x, 0);
  const cols = m[0]?.length ?? 0;
  for (let j = k; j < cols; j += 1) {
    const s = v.reduce((sum, x, i) => sum + x * cell(m, k + i, j), 0);
    const f = (2 * s) / vv;
    v.forEach((x, i) => {
      put(m, k + i, j, cell(m, k + i, j) - f * x);
    });
  }
}

/** Least squares min |A c - b| by Householder QR on the augmented matrix [A | b]; stable where normal equations are not. */
export function solveLeastSquares(a: readonly (readonly number[])[], b: readonly number[]): number[] {
  const n = a[0]?.length ?? 0;
  const m: Matrix = a.map((row, i) => [...row, b[i] ?? 0]);
  for (let k = 0; k < Math.min(n, m.length); k += 1) {
    const column = m.slice(k).map((row) => row[k] ?? 0);
    const norm = Math.hypot(...column);
    const alpha = (column[0] ?? 0) > 0 ? -norm : norm;
    const v = column.map((x, i) => (i === 0 ? x - alpha : x));
    if (v.some((x) => x !== 0)) {
      reflect(m, v, k);
    }
  }
  const c = new Array<number>(n).fill(0);
  for (let k = Math.min(n, m.length) - 1; k >= 0; k -= 1) {
    let s = cell(m, k, n);
    for (let j = k + 1; j < n; j += 1) {
      s -= cell(m, k, j) * (c[j] ?? 0);
    }
    const d = cell(m, k, k);
    c[k] = d === 0 ? 0 : s / d;
  }
  return c;
}

/** The degree-`degree` polynomial with the least squared error on `points`, over the range [lo, hi]. */
export function polyFit(points: readonly Point[], degree: number, lo: number, hi: number): Poly {
  const rows = points.map(([x]) => {
    const u = unit(x, lo, hi);
    return Array.from({ length: degree + 1 }, (_, p) => u ** p);
  });
  return {
    coef: solveLeastSquares(
      rows,
      points.map(([, y]) => y),
    ),
    lo,
    hi,
  };
}

export function polyMse(points: readonly Point[], poly: Poly): number {
  if (points.length === 0) {
    return 0;
  }
  return points.reduce((sum, [x, y]) => sum + (y - evalPoly(poly, x)) ** 2, 0) / points.length;
}

/** The curve behind the data: a cosine that no low-degree polynomial follows well. */
export function truth(x: number): number {
  return Math.cos(1.5 * Math.PI * x);
}

/** `count` points spread evenly over [0, 1] round the cosine, with normal noise of standard deviation `noise`. */
export function cosineSample(count: number, noise: number, random: Random): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const x = (i + random()) / count;
    return [x, truth(x) + noise * gaussian(random)] as const;
  });
}

export interface CapacitySpec {
  readonly train: number;
  readonly validation: number;
  readonly noise: number;
}

export interface CapacitySets {
  readonly train: readonly Point[];
  readonly validation: readonly Point[];
}

/** The training and validation sets, drawn from one seeded stream so every visit sees the same data. */
export function capacitySets(spec: CapacitySpec, random: Random): CapacitySets {
  return {
    train: cosineSample(spec.train, spec.noise, random),
    validation: cosineSample(spec.validation, spec.noise, random),
  };
}

export interface DegreeScore {
  readonly degree: number;
  readonly poly: Poly;
  readonly train: number;
  readonly validation: number;
}

/** Fits every degree from 1 to `maxDegree` on the training set and scores it on both sets. */
export function scoreDegrees(sets: CapacitySets, maxDegree: number): DegreeScore[] {
  return Array.from({ length: maxDegree }, (_, i) => {
    const degree = i + 1;
    const poly = polyFit(sets.train, degree, 0, 1);
    return { degree, poly, train: polyMse(sets.train, poly), validation: polyMse(sets.validation, poly) };
  });
}

/** The degree with the lowest validation error: the one the visitor is asked to find. */
export function bestDegree(scores: readonly DegreeScore[]): number {
  return (
    scores.reduce<DegreeScore | null>((best, s) => (best === null || s.validation < best.validation ? s : best), null)
      ?.degree ?? 0
  );
}

export interface CapacityReport {
  readonly current: DegreeScore;
  readonly best: number;
  /** Validation error minus training error: a wide gap is the mark of overfitting. */
  readonly gap: number;
  readonly reached: boolean;
}

export function capacityReport(scores: readonly DegreeScore[], degree: number): CapacityReport | null {
  const current = scores.find((s) => s.degree === degree);
  if (!current) {
    return null;
  }
  const best = bestDegree(scores);
  return {
    current,
    best,
    gap: current.validation - current.train,
    reached: degree === best,
  };
}
