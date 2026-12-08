import type { Random } from '@shared/lib/random';
import { gaussian } from './regression';

/** One feature of the churn table: its log-odds weight on the outcome, or a column filled in after it. */
export interface FeatureSpec {
  readonly id: string;
  /** Effect of one standard deviation of the feature on the log-odds of leaving. */
  readonly weight: number;
  /** Recorded after the outcome: equals the outcome in history and is still empty (0) for future rows. */
  readonly after?: boolean | undefined;
}

export interface LeakSpec {
  readonly features: readonly FeatureSpec[];
  readonly bias: number;
  readonly train: number;
  readonly test: number;
  readonly future: number;
  /** Share of history rows where the after-the-fact column disagrees with the outcome (clerical noise). */
  readonly slip: number;
}

export interface Row {
  readonly x: readonly number[];
  readonly y: 0 | 1;
}

function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

function row(spec: LeakSpec, random: Random, future: boolean): Row {
  const raw = spec.features.map((f) => (f.after ? 0 : gaussian(random)));
  const z = spec.features.reduce((sum, f, j) => sum + f.weight * (raw[j] ?? 0), spec.bias);
  const y: 0 | 1 = random() < sigmoid(z) ? 1 : 0;
  const slipped = random() < spec.slip;
  const x = spec.features.map((f, j) => {
    if (!f.after) {
      return raw[j] ?? 0;
    }
    return future ? 0 : slipped ? 1 - y : y;
  });
  return { x, y };
}

export interface LeakData {
  readonly train: Row[];
  readonly test: Row[];
  /** Later customers, scored at the moment of prediction: no outcome yet, so nothing recorded after it. */
  readonly future: Row[];
}

export function leakData(spec: LeakSpec, random: Random): LeakData {
  const many = (n: number, future: boolean) => Array.from({ length: n }, () => row(spec, random, future));
  return { train: many(spec.train, false), test: many(spec.test, false), future: many(spec.future, true) };
}

function pick(x: readonly number[], used: readonly boolean[]): number[] {
  return x.filter((_, j) => used[j] === true);
}

export interface Model {
  readonly mean: readonly number[];
  readonly sd: readonly number[];
  readonly w: readonly number[];
  readonly b: number;
}

const EPOCHS = 400;
const RATE = 0.5;

function stats(xs: readonly (readonly number[])[], width: number): { mean: number[]; sd: number[] } {
  const mean = Array.from({ length: width }, (_, j) => xs.reduce((s, x) => s + (x[j] ?? 0), 0) / xs.length);
  const sd = mean.map((m, j) => Math.sqrt(xs.reduce((s, x) => s + ((x[j] ?? 0) - m) ** 2, 0) / xs.length) || 1);
  return { mean, sd };
}

/** Logistic regression by full-batch gradient descent on features standardised with training statistics only. */
export function fitLogistic(rows: readonly Row[], used: readonly boolean[]): Model {
  const raw = rows.map((r) => pick(r.x, used));
  const width = raw[0]?.length ?? 0;
  const { mean, sd } = stats(raw, width);
  const xs = raw.map((x) => x.map((v, j) => (v - (mean[j] ?? 0)) / (sd[j] ?? 1)));
  const w = new Array<number>(width).fill(0);
  let b = 0;
  for (let epoch = 0; epoch < EPOCHS; epoch += 1) {
    const gw = new Array<number>(width).fill(0);
    let gb = 0;
    xs.forEach((x, i) => {
      const err = sigmoid(x.reduce((s, v, j) => s + v * (w[j] ?? 0), b)) - (rows[i]?.y ?? 0);
      x.forEach((v, j) => {
        gw[j] = (gw[j] ?? 0) + err * v;
      });
      gb += err;
    });
    w.forEach((_, j) => {
      w[j] = (w[j] ?? 0) - (RATE * (gw[j] ?? 0)) / xs.length;
    });
    b -= (RATE * gb) / xs.length;
  }
  return { mean, sd, w, b };
}

export function predictRow(model: Model, x: readonly number[], used: readonly boolean[]): 0 | 1 {
  const z = pick(x, used).reduce(
    (s, v, j) => s + ((v - (model.mean[j] ?? 0)) / (model.sd[j] ?? 1)) * (model.w[j] ?? 0),
    model.b,
  );
  return z >= 0 ? 1 : 0;
}

export function scoreRows(model: Model, rows: readonly Row[], used: readonly boolean[]): number {
  const right = rows.filter((r) => predictRow(model, r.x, used) === r.y).length;
  return rows.length === 0 ? 0 : right / rows.length;
}

export interface LeakGoal {
  /** The future accuracy the honest features can reach must be at least this. */
  readonly floor: number;
  /** The test and future accuracies may differ by at most this. */
  readonly gap: number;
}

export interface LeakReport {
  readonly test: number;
  readonly future: number;
  readonly gap: number;
  readonly reached: boolean;
}

/** Train on the training rows with the chosen columns, then score the random test split and the later rows. */
export function leakReport(data: LeakData, used: readonly boolean[], goal: LeakGoal): LeakReport {
  const model = fitLogistic(data.train, used);
  const test = scoreRows(model, data.test, used);
  const future = scoreRows(model, data.future, used);
  const gap = Math.abs(test - future);
  return { test, future, gap, reached: future >= goal.floor && gap <= goal.gap };
}
