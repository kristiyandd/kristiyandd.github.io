import { seeded, type Random } from '@shared/lib/random';
import { at, cell } from './checked';
import { gaussian } from './regression';
import { sigmoid } from './scored';

/** A labelled 2-D point for logistic regression. */
export interface Labelled {
  readonly x: readonly [number, number];
  readonly y: 0 | 1;
}

export interface MinibatchSpec {
  readonly train: number;
  readonly validation: number;
  /** Class centres and the spread of each feature; unequal spreads make the loss surface a narrow valley. */
  readonly centres: readonly [readonly [number, number], readonly [number, number]];
  readonly spread: readonly [number, number];
  readonly epochs: number;
  /** Points on the validation-loss curve per epoch. */
  readonly checks: number;
}

function draw(spec: MinibatchSpec, count: number, random: Random): Labelled[] {
  return Array.from({ length: count }, (_, i) => {
    const y = (i % 2) as 0 | 1;
    const [c0, c1] = spec.centres[y];
    return { x: [c0 + spec.spread[0] * gaussian(random), c1 + spec.spread[1] * gaussian(random)] as const, y };
  });
}

export function minibatchData(spec: MinibatchSpec, seed: number): { train: Labelled[]; validation: Labelled[] } {
  const random = seeded(seed);
  return { train: draw(spec, spec.train, random), validation: draw(spec, spec.validation, random) };
}

/** Weights [w1, w2, bias]. */
export type Weights = readonly [number, number, number];

const EPS = 1e-12;

/** Mean log loss (binary cross-entropy) of the model on the points. */
export function logLoss(w: Weights, points: readonly Labelled[]): number {
  if (points.length === 0) {
    return 0;
  }
  let sum = 0;
  for (const p of points) {
    const q = sigmoid(w[0] * p.x[0] + w[1] * p.x[1] + w[2]);
    sum -= p.y === 1 ? Math.log(Math.max(q, EPS)) : Math.log(Math.max(1 - q, EPS));
  }
  return sum / points.length;
}

/** The gradient of the mean log loss over the points at `batch`. */
function gradient(w: Weights, points: readonly Labelled[], batch: readonly number[]) {
  let g0 = 0;
  let g1 = 0;
  let g2 = 0;
  for (const index of batch) {
    const p = at(points, index);
    const e = sigmoid(w[0] * p.x[0] + w[1] * p.x[1] + w[2]) - p.y;
    g0 += e * p.x[0];
    g1 += e * p.x[1];
    g2 += e;
  }
  const n = Math.max(batch.length, 1);
  return [g0 / n, g1 / n, g2 / n] as const;
}

/** The order the training points are visited in each epoch: the same for every batch size and rate. */
export function epochOrders(count: number, epochs: number, seed: number): number[][] {
  return Array.from({ length: epochs }, (_, e) => {
    const random = seeded(seed + e + 1);
    return Array.from({ length: count }, (_, i) => ({ i, key: random() }))
      .sort((a, b) => a.key - b.key)
      .map(({ i }) => i);
  });
}

export function updatesPerEpoch(count: number, batch: number): number {
  return Math.ceil(count / batch);
}

export interface Run {
  /** [examples seen, validation log loss], from the start to the end of the budget. */
  readonly curve: readonly (readonly [number, number])[];
  readonly final: number;
  readonly updates: number;
  readonly weights: Weights;
}

const BLOWUP = 50;

/** Mini-batch gradient descent with a constant rate for a fixed number of epochs; the loss is the batch mean. */
export function train(
  sets: { readonly train: readonly Labelled[]; readonly validation: readonly Labelled[] },
  orders: readonly (readonly number[])[],
  setting: { readonly batch: number; readonly rate: number },
  checks: number,
): Run {
  const n = sets.train.length;
  const every = Math.max(1, Math.floor(n / checks));
  let w: Weights = [0, 0, 0];
  let seen = 0;
  let updates = 0;
  const curve: [number, number][] = [[0, logLoss(w, sets.validation)]];
  for (const order of orders) {
    for (let from = 0; from < n; from += setting.batch) {
      const to = Math.min(from + setting.batch, n);
      const g = gradient(w, sets.train, order.slice(from, to));
      w = [w[0] - setting.rate * g[0], w[1] - setting.rate * g[1], w[2] - setting.rate * g[2]];
      updates += 1;
      const before = Math.floor(seen / every);
      seen += to - from;
      if (Math.floor(seen / every) > before || seen === n * orders.length) {
        curve.push([seen, Math.min(logLoss(w, sets.validation), BLOWUP)]);
      }
    }
  }
  return { curve, final: at(curve, curve.length - 1)[1], updates, weights: w };
}

/** The weights with the lowest training log loss, by Newton's method: the optimum every run is measured against. */
export function optimum(points: readonly Labelled[], iterations = 30): Weights {
  let w: Weights = [0, 0, 0];
  for (let it = 0; it < iterations; it += 1) {
    const g = [0, 0, 0];
    const h = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (const p of points) {
      const q = sigmoid(w[0] * p.x[0] + w[1] * p.x[1] + w[2]);
      const v = [p.x[0], p.x[1], 1];
      v.forEach((va, a) => {
        g[a] = at(g, a) + (q - p.y) * va;
        v.forEach((vb, b) => {
          h[a * 3 + b] = at(h, a * 3 + b) + q * (1 - q) * va * vb;
        });
      });
    }
    const step = solve3(h, g);
    w = [w[0] - step[0], w[1] - step[1], w[2] - step[2]];
  }
  return w;
}

/** Solves a 3 × 3 system H·s = g by Cramer's rule; H is given row by row. */
export function solve3(h: readonly number[], g: readonly number[]): [number, number, number] {
  const m = (r: number, c: number) => at(h, r * 3 + c);
  const det = (cols: readonly (readonly number[])[]) => {
    const e = (k: number, r: number) => cell(cols, k, r);
    return (
      e(0, 0) * (e(1, 1) * e(2, 2) - e(2, 1) * e(1, 2)) -
      e(1, 0) * (e(0, 1) * e(2, 2) - e(2, 1) * e(0, 2)) +
      e(2, 0) * (e(0, 1) * e(1, 2) - e(1, 1) * e(0, 2))
    );
  };
  const columns = [0, 1, 2].map((c) => [m(0, c), m(1, c), m(2, c)]);
  const d = det(columns) || EPS;
  const swap = (k: number) => det(columns.map((col, c) => (c === k ? [...g] : col)));
  return [swap(0) / d, swap(1) / d, swap(2) / d];
}

export interface MinibatchReport extends Run {
  readonly perEpoch: number;
  readonly target: number;
  readonly reached: boolean;
}

/** One run under the budget, judged by its final validation log loss against `factor` × the optimum's. */
export function minibatchReport(
  sets: { readonly train: readonly Labelled[]; readonly validation: readonly Labelled[] },
  orders: readonly (readonly number[])[],
  setting: { readonly batch: number; readonly rate: number },
  goal: { readonly best: number; readonly factor: number; readonly checks: number },
): MinibatchReport {
  const run = train(sets, orders, setting, goal.checks);
  const target = goal.best * goal.factor;
  return {
    ...run,
    perEpoch: updatesPerEpoch(sets.train.length, setting.batch),
    target,
    reached: run.final <= target,
  };
}
