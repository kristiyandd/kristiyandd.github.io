import { seeded, type Random } from '@shared/lib/random';
import { gaussian } from './regression';

export type Vec = readonly [number, number];

export interface Blob {
  readonly centre: Vec;
  readonly spread: Vec;
  readonly count: number;
}

/** Points drawn round each blob centre with normal noise, x and y spreads set per blob. */
export function blobs(specs: readonly Blob[], random: Random): Vec[] {
  return specs.flatMap((b) =>
    Array.from(
      { length: b.count },
      () => [b.centre[0] + b.spread[0] * gaussian(random), b.centre[1] + b.spread[1] * gaussian(random)] as const,
    ),
  );
}

function dist2(a: Vec, b: Vec): number {
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
}

function nearest(p: Vec, centres: readonly Vec[]): number {
  let best = 0;
  centres.forEach((c, i) => {
    if (dist2(p, c) < dist2(p, centres[best] ?? c)) {
      best = i;
    }
  });
  return best;
}

export type Init = 'random' | 'kmeans++';

/** scikit-learn's init='random': k distinct observations picked at random. */
function randomInit(points: readonly Vec[], k: number, random: Random): Vec[] {
  const picked = new Set<number>();
  while (picked.size < Math.min(k, points.length)) {
    picked.add(Math.floor(random() * points.length));
  }
  return [...picked].map((i) => points[i] ?? [0, 0]);
}

/** k-means++ (Arthur & Vassilvitskii 2007): each next centre is drawn with probability proportional to D². */
function plusPlusInit(points: readonly Vec[], k: number, random: Random): Vec[] {
  const centres: Vec[] = [points[Math.floor(random() * points.length)] ?? [0, 0]];
  while (centres.length < k) {
    const d = points.map((p) => Math.min(...centres.map((c) => dist2(p, c))));
    const total = d.reduce((sum, v) => sum + v, 0);
    let target = random() * total;
    const index = d.findIndex((v) => {
      target -= v;
      return target < 0;
    });
    centres.push(points[index < 0 ? points.length - 1 : index] ?? [0, 0]);
  }
  return centres;
}

export interface Start {
  readonly k: number;
  readonly init: Init;
  /** Start number, from 1; the same start always gives the same centres. */
  readonly start: number;
  readonly seed: number;
}

export function initialCentres(points: readonly Vec[], s: Start): Vec[] {
  const random = seeded(s.seed * 7919 + s.start * 104729 + (s.init === 'random' ? 0 : 1));
  return s.init === 'random' ? randomInit(points, s.k, random) : plusPlusInit(points, s.k, random);
}

export function assign(points: readonly Vec[], centres: readonly Vec[]): number[] {
  return points.map((p) => nearest(p, centres));
}

/** Each centre moves to the mean of its points; a centre with no points stays where it is. */
export function update(points: readonly Vec[], labels: readonly number[], centres: readonly Vec[]): Vec[] {
  return centres.map((c, j) => {
    const own = points.filter((_, i) => labels[i] === j);
    if (own.length === 0) {
      return c;
    }
    return [own.reduce((s, p) => s + p[0], 0) / own.length, own.reduce((s, p) => s + p[1], 0) / own.length] as const;
  });
}

/** Sum of squared distances from each point to the centre of its cluster. */
export function inertia(points: readonly Vec[], labels: readonly number[], centres: readonly Vec[]): number {
  return points.reduce((sum, p, i) => sum + dist2(p, centres[labels[i] ?? 0] ?? p), 0);
}

/** scikit-learn scales `tol` by the mean variance of the features. */
export function tolerance(points: readonly Vec[], tol: number): number {
  const variance = (j: 0 | 1) => {
    const mean = points.reduce((s, p) => s + p[j], 0) / points.length;
    return points.reduce((s, p) => s + (p[j] - mean) ** 2, 0) / points.length;
  };
  return tol * ((variance(0) + variance(1)) / 2);
}

export type Phase = 'assign' | 'update';

export interface RunState {
  readonly centres: readonly Vec[];
  readonly labels: readonly number[] | null;
  /** The step the next click performs. */
  readonly next: Phase;
  /** Inertia after each completed update. */
  readonly history: readonly number[];
  readonly done: boolean;
}

export function startRun(centres: readonly Vec[]): RunState {
  return { centres, labels: null, next: 'assign', history: [], done: false };
}

export interface Limits {
  /** Already scaled by `tolerance`. */
  readonly tol: number;
  readonly maxIter: number;
}

function same(a: readonly number[] | null, b: readonly number[]): boolean {
  return a !== null && a.every((v, i) => v === b[i]);
}

/** One half-step of Lloyd's algorithm: assign every point to its nearest centre, or move every centre to its mean. */
export function step(points: readonly Vec[], state: RunState, limits: Limits): RunState {
  if (state.done) {
    return state;
  }
  if (state.next === 'assign') {
    const labels = assign(points, state.centres);
    const settled = same(state.labels, labels);
    return { ...state, labels, next: 'update', done: settled };
  }
  const labels = state.labels ?? assign(points, state.centres);
  const centres = update(points, labels, state.centres);
  const shift = centres.reduce((s, c, j) => s + dist2(c, state.centres[j] ?? c), 0);
  const history = [...state.history, inertia(points, labels, centres)];
  const done = shift <= limits.tol || history.length >= limits.maxIter;
  return { centres, labels, next: 'assign', history, done };
}

export function runToEnd(points: readonly Vec[], state: RunState, limits: Limits): RunState {
  let s = state;
  while (!s.done) {
    s = step(points, s, limits);
  }
  return s;
}

/** The final inertia of a run from the given start, run to the end. */
export function finalInertia(points: readonly Vec[], centres: readonly Vec[], limits: Limits): number {
  const end = runToEnd(points, startRun(centres), limits);
  return end.history.at(-1) ?? inertia(points, assign(points, end.centres), end.centres);
}

export interface Reference {
  readonly k: number;
  readonly init: Init;
  readonly starts: number;
  readonly seed: number;
}

/** The lowest final inertia over `starts` runs: the yardstick for "as low as it gets" on this data. */
export function bestInertia(points: readonly Vec[], ref: Reference, limits: Limits): number {
  let best = Infinity;
  for (let start = 1; start <= ref.starts; start += 1) {
    best = Math.min(best, finalInertia(points, initialCentres(points, { ...ref, start }), limits));
  }
  return best;
}

/** How many of `starts` runs end within `within` (a share) of `best`. */
export function hits(points: readonly Vec[], ref: Reference, limits: Limits, target: number): number {
  let count = 0;
  for (let start = 1; start <= ref.starts; start += 1) {
    if (finalInertia(points, initialCentres(points, { ...ref, start }), limits) <= target) {
      count += 1;
    }
  }
  return count;
}

/** The goal: a run that has finished with an inertia within `within` of the best. */
export function reachedBest(state: RunState, best: number, within: number): boolean {
  const last = state.history.at(-1);
  return state.done && last !== undefined && last <= best * (1 + within);
}
