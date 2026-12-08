import type { Random } from '@shared/lib/random';
import { gaussian } from './regression';

/** A sample with two raw features, [signal, wide], and its class, 0 or 1. */
export interface Sample {
  readonly x: readonly [number, number];
  readonly label: 0 | 1;
}

export type Scaler = 'none' | 'standard' | 'minmax';

export const SCALERS: readonly Scaler[] = ['none', 'standard', 'minmax'];

export interface NeighbourSpec {
  readonly train: number;
  readonly test: number;
  /** Class means and spread of the feature that separates the classes, such as age. */
  readonly signal: { readonly low: number; readonly high: number; readonly spread: number };
  /** The range of the feature on a far larger scale that carries no class information, such as income. */
  readonly wide: { readonly min: number; readonly max: number };
}

function draw(spec: NeighbourSpec, count: number, random: Random): Sample[] {
  return Array.from({ length: count }, (_, i) => {
    const label = (i % 2) as 0 | 1;
    const centre = label === 1 ? spec.signal.high : spec.signal.low;
    const signal = centre + spec.signal.spread * gaussian(random);
    const wide = spec.wide.min + (spec.wide.max - spec.wide.min) * random();
    return { x: [signal, wide] as const, label };
  });
}

/** A training set and a held-out set drawn from the same process, half of each class. */
export function neighbourData(spec: NeighbourSpec, random: Random): { train: Sample[]; test: Sample[] } {
  return { train: draw(spec, spec.train, random), test: draw(spec, spec.test, random) };
}

/** Per feature: subtract `shift`, divide by `scale`. Learned from the training set only. */
export interface Fitted {
  readonly shift: readonly [number, number];
  readonly scale: readonly [number, number];
}

function column(samples: readonly Sample[], j: 0 | 1): number[] {
  return samples.map((s) => s.x[j]);
}

function standard(values: readonly number[]): [number, number] {
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return [mean, Math.sqrt(variance) || 1];
}

function minmax(values: readonly number[]): [number, number] {
  const min = Math.min(...values);
  return [min, Math.max(...values) - min || 1];
}

/** StandardScaler uses the population standard deviation; MinMaxScaler maps the training range onto [0, 1]. */
export function fitScaler(train: readonly Sample[], scaler: Scaler): Fitted {
  if (scaler === 'none') {
    return { shift: [0, 0], scale: [1, 1] };
  }
  const fit = scaler === 'standard' ? standard : minmax;
  const [a, b] = [fit(column(train, 0)), fit(column(train, 1))];
  return { shift: [a[0], b[0]], scale: [a[1], b[1]] };
}

export function transform(f: Fitted, x: readonly [number, number]): [number, number] {
  return [(x[0] - f.shift[0]) / f.scale[0], (x[1] - f.shift[1]) / f.scale[1]];
}

/** Majority vote of the k nearest training samples by Euclidean distance; ties in distance keep training order. */
export function classify(train: readonly Sample[], f: Fitted, x: readonly [number, number], k: number): 0 | 1 {
  const [q0, q1] = transform(f, x);
  const near = train
    .map((s, i) => {
      const [a, b] = transform(f, s.x);
      return { d: (a - q0) ** 2 + (b - q1) ** 2, i, label: s.label };
    })
    .sort((p, q) => p.d - q.d || p.i - q.i)
    .slice(0, k);
  const ones = near.filter((n) => n.label === 1).length;
  return ones * 2 > near.length ? 1 : 0;
}

export function accuracy(train: readonly Sample[], test: readonly Sample[], scaler: Scaler, k: number): number {
  const f = fitScaler(train, scaler);
  const right = test.filter((s) => classify(train, f, s.x, k) === s.label).length;
  return test.length === 0 ? 0 : right / test.length;
}

/** The wide feature's share of the summed feature variances after scaling: its weight in a squared distance. */
export function wideShare(train: readonly Sample[], scaler: Scaler): number {
  const f = fitScaler(train, scaler);
  const scaled = train.map((s) => transform(f, s.x));
  const variance = (j: 0 | 1) => {
    const [, sd] = standard(scaled.map((p) => p[j]));
    return sd * sd;
  };
  const wide = variance(1);
  return wide / (variance(0) + wide);
}

export interface Cell {
  readonly x: number;
  readonly y: number;
  readonly label: 0 | 1;
}

export interface Box {
  readonly x: readonly [number, number];
  readonly y: readonly [number, number];
}

/** The predicted class at the centre of each cell of a `columns` by `rows` grid over the box. */
export function decisionGrid(
  train: readonly Sample[],
  setting: { readonly scaler: Scaler; readonly k: number },
  box: Box,
  size: { readonly columns: number; readonly rows: number },
): Cell[] {
  const f = fitScaler(train, setting.scaler);
  const w = (box.x[1] - box.x[0]) / size.columns;
  const h = (box.y[1] - box.y[0]) / size.rows;
  const cells: Cell[] = [];
  for (let r = 0; r < size.rows; r += 1) {
    for (let c = 0; c < size.columns; c += 1) {
      const x = box.x[0] + w * c;
      const y = box.y[0] + h * r;
      cells.push({ x, y, label: classify(train, f, [x + w / 2, y + h / 2], setting.k) });
    }
  }
  return cells;
}

export interface NeighbourReport {
  readonly accuracy: number;
  readonly share: number;
  readonly reached: boolean;
}

export function neighbourReport(
  train: readonly Sample[],
  test: readonly Sample[],
  setting: { readonly scaler: Scaler; readonly k: number },
  target: number,
): NeighbourReport {
  const acc = accuracy(train, test, setting.scaler, setting.k);
  return { accuracy: acc, share: wideShare(train, setting.scaler), reached: acc >= target };
}
