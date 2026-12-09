import type { Random } from '@shared/lib/random';
import { at, cell } from './checked';
import { gaussian } from './regression';

/** A sample with any number of raw features and its class, 0, 1, 2 … */
export interface Sample {
  readonly x: readonly number[];
  readonly label: number;
}

/** One feature: its value is `centre + spread · N(0, 1)`, with `centre` set per class. */
export interface FeatureSpec {
  readonly centres: readonly number[];
  readonly spread: number;
}

export interface PcaSpec {
  readonly train: number;
  readonly validation: number;
  /** One entry per feature; every feature lists one centre per class. */
  readonly features: readonly FeatureSpec[];
}

function draw(spec: PcaSpec, count: number, random: Random): Sample[] {
  const classes = spec.features[0]?.centres.length ?? 1;
  return Array.from({ length: count }, (_, i) => {
    const label = i % classes;
    return { x: spec.features.map((f) => at(f.centres, label) + f.spread * gaussian(random)), label };
  });
}

/** A training set and a validation set from the same process, the classes taking turns. */
export function pcaData(spec: PcaSpec, random: Random): { train: Sample[]; validation: Sample[] } {
  return { train: draw(spec, spec.train, random), validation: draw(spec, spec.validation, random) };
}

type Matrix = number[][];

function mean(rows: readonly (readonly number[])[], j: number): number {
  return rows.reduce((s, r) => s + at(r, j), 0) / Math.max(rows.length, 1);
}

/** Per feature: subtract the training mean, then divide by the training standard deviation or by 1. */
export interface Scaling {
  readonly shift: readonly number[];
  readonly scale: readonly number[];
}

export function fitScaling(train: readonly Sample[], standardise: boolean): Scaling {
  const rows = train.map((s) => s.x);
  const d = rows[0]?.length ?? 0;
  const shift = Array.from({ length: d }, (_, j) => mean(rows, j));
  const scale = shift.map((m, j) =>
    standardise ? Math.sqrt(rows.reduce((s, r) => s + (at(r, j) - m) ** 2, 0) / rows.length) || 1 : 1,
  );
  return { shift, scale };
}

export function scaled(f: Scaling, x: readonly number[]): number[] {
  return x.map((v, j) => (v - at(f.shift, j)) / at(f.scale, j));
}

/** The covariance matrix of rows that are already centred, divided by n − 1 as scikit-learn's PCA does. */
function covariance(rows: readonly (readonly number[])[]): Matrix {
  const d = rows[0]?.length ?? 0;
  const n = Math.max(rows.length - 1, 1);
  return Array.from({ length: d }, (_, a) =>
    Array.from({ length: d }, (_, b) => rows.reduce((s, r) => s + at(r, a) * at(r, b), 0) / n),
  );
}

/** Turns columns p and q of every row by the angle (c, s). */
function turnColumns(rows: Matrix, [p, q]: readonly [number, number], c: number, s: number): void {
  for (const row of rows) {
    const rp = at(row, p);
    const rq = at(row, q);
    row[p] = c * rp - s * rq;
    row[q] = s * rp + c * rq;
  }
}

/** One Jacobi rotation, m ← Jᵀ m J, chosen to zero m[p][q]; the eigenvectors collect in v ← v J. */
function rotate(m: Matrix, v: Matrix, p: number, q: number): void {
  const theta = (cell(m, q, q) - cell(m, p, p)) / (2 * cell(m, p, q));
  const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
  const c = 1 / Math.sqrt(t * t + 1);
  const s = t * c;
  turnColumns(m, [p, q], c, s);
  turnColumns(v, [p, q], c, s);
  const rowP = at(m, p);
  const rowQ = at(m, q);
  for (let k = 0; k < rowP.length; k += 1) {
    const pk = at(rowP, k);
    const qk = at(rowQ, k);
    rowP[k] = c * pk - s * qk;
    rowQ[k] = s * pk + c * qk;
  }
}

/** One sweep over every off-diagonal pair; returns the squared off-diagonal mass before it. */
function sweep(m: Matrix, v: Matrix): number {
  let off = 0;
  for (let p = 0; p < m.length; p += 1) {
    for (let q = p + 1; q < m.length; q += 1) {
      off += cell(m, p, q) ** 2;
      if (Math.abs(cell(m, p, q)) > 1e-300) {
        rotate(m, v, p, q);
      }
    }
  }
  return off;
}

export interface Component {
  readonly variance: number;
  /** A unit vector; its largest entry is positive so the sign is stable. */
  readonly direction: readonly number[];
}

/** Eigenpairs of a symmetric matrix by cyclic Jacobi rotations, largest eigenvalue first. */
export function eigen(matrix: readonly (readonly number[])[]): Component[] {
  const d = matrix.length;
  const m: Matrix = matrix.map((row) => [...row]);
  const v: Matrix = Array.from({ length: d }, (_, i) => Array.from({ length: d }, (_, j) => (i === j ? 1 : 0)));
  let rounds = 0;
  while (rounds < 50 && sweep(m, v) > 1e-24) {
    rounds += 1;
  }
  return Array.from({ length: d }, (_, i) => {
    const direction = v.map((row) => at(row, i));
    const top = direction.reduce((best, x) => (Math.abs(x) > Math.abs(best) ? x : best), 0);
    return { variance: cell(m, i, i), direction: top < 0 ? direction.map((x) => -x) : direction };
  }).sort((a, b) => b.variance - a.variance);
}

/** A scaler and a PCA, both fitted on the training set only. */
export interface PcaFit {
  readonly scaling: Scaling;
  readonly components: readonly Component[];
  /** Each component's share of the total variance; the shares sum to 1. */
  readonly ratios: readonly number[];
}

export function fitPca(train: readonly Sample[], standardise: boolean): PcaFit {
  const scaling = fitScaling(train, standardise);
  const components = eigen(covariance(train.map((s) => scaled(scaling, s.x))));
  const total = components.reduce((s, c) => s + c.variance, 0) || 1;
  return { scaling, components, ratios: components.map((c) => c.variance / total) };
}

/** The sample's coordinates on the first `keep` principal components. */
export function project(fit: PcaFit, x: readonly number[], keep: number): number[] {
  const z = scaled(fit.scaling, x);
  return fit.components.slice(0, keep).map((c) => z.reduce((s, v, j) => s + v * at(c.direction, j), 0));
}

export interface Centroid {
  readonly label: number;
  readonly at: readonly number[];
}

/** The mean of each class's training samples in the kept components. */
export function centroids(fit: PcaFit, train: readonly Sample[], keep: number): Centroid[] {
  const labels = [...new Set(train.map((s) => s.label))].sort((a, b) => a - b);
  return labels.map((label) => {
    const rows = train.filter((s) => s.label === label).map((s) => project(fit, s.x, keep));
    return { label, at: Array.from({ length: keep }, (_, j) => mean(rows, j)) };
  });
}

/** The class of the nearest centroid by Euclidean distance; ties go to the lower label. */
export function nearest(points: readonly Centroid[], z: readonly number[]): number {
  let best = points[0]?.label ?? 0;
  let bestD = Infinity;
  for (const p of points) {
    const d = z.reduce((s, v, j) => s + (v - at(p.at, j)) ** 2, 0);
    if (d < bestD) {
      bestD = d;
      best = p.label;
    }
  }
  return best;
}

export interface PcaSetting {
  readonly standardise: boolean;
  readonly keep: number;
}

export interface PcaGoal {
  readonly target: number;
  /** The most components a winning setting may keep. */
  readonly maxKeep: number;
}

export interface PcaReport {
  readonly fit: PcaFit;
  readonly centroids: readonly Centroid[];
  readonly accuracy: number;
  /** The kept components' share of the total variance. */
  readonly kept: number;
  readonly reached: boolean;
}

export function pcaReport(
  sets: { readonly train: readonly Sample[]; readonly validation: readonly Sample[] },
  setting: PcaSetting,
  goal: PcaGoal,
): PcaReport {
  const fit = fitPca(sets.train, setting.standardise);
  const points = centroids(fit, sets.train, setting.keep);
  const right = sets.validation.filter((s) => nearest(points, project(fit, s.x, setting.keep)) === s.label).length;
  const accuracy = sets.validation.length === 0 ? 0 : right / sets.validation.length;
  return {
    fit,
    centroids: points,
    accuracy,
    kept: fit.ratios.slice(0, setting.keep).reduce((s, r) => s + r, 0),
    reached: accuracy >= goal.target && setting.keep <= goal.maxKeep,
  };
}
