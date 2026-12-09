import { at, cell } from './checked';
import type { House } from './splits';

function pivotDown(m: number[][], c: number): void {
  let pivot = c;
  for (let r = c + 1; r < m.length; r += 1) {
    if (Math.abs(cell(m, r, c)) > Math.abs(cell(m, pivot, c))) {
      pivot = r;
    }
  }
  const top = at(m, c);
  m[c] = at(m, pivot);
  m[pivot] = top;
}

function eliminateBelow(m: number[][], c: number): void {
  const top = at(m, c);
  const lead = cell(m, c, c) || 1e-12;
  for (let r = c + 1; r < m.length; r += 1) {
    const row = at(m, r);
    const f = cell(m, r, c) / lead;
    row.forEach((v, k) => {
      row[k] = v - f * at(top, k);
    });
  }
}

/** Solves A·b = y by Gaussian elimination with partial pivoting; A is small and square. */
export function solveLinear(a: readonly (readonly number[])[], y: readonly number[]): number[] {
  const n = y.length;
  const m = a.map((row, i) => [...row, at(y, i)]);
  for (let c = 0; c < n; c += 1) {
    pivotDown(m, c);
    eliminateBelow(m, c);
  }
  const b = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i -= 1) {
    let sum = cell(m, i, n);
    for (let k = i + 1; k < n; k += 1) {
      sum -= cell(m, i, k) * at(b, k);
    }
    b[i] = sum / (cell(m, i, i) || 1e-12);
  }
  return b;
}

/** Price from size, rooms and age (standardised on the training rows) plus a per-street effect. */
export interface StreetModel {
  readonly shift: readonly number[];
  readonly scale: readonly number[];
  /** Intercept, then one weight per standardised feature. */
  readonly weights: readonly number[];
  /** Effect of each street seen in training; unseen streets get 0. */
  readonly streets: ReadonlyMap<number, number>;
}

function features(model: Pick<StreetModel, 'shift' | 'scale'>, h: House): number[] {
  return [1, ...h.x.map((v, j) => (v - at(model.shift, j)) / at(model.scale, j))];
}

export function predictPrice(model: StreetModel, h: House): number {
  const row = features(model, h);
  return row.reduce((s, v, j) => s + v * at(model.weights, j), 0) + (model.streets.get(h.street) ?? 0);
}

export function meanAbsoluteError(model: StreetModel, rows: readonly House[]): number {
  return rows.length === 0 ? 0 : rows.reduce((s, h) => s + Math.abs(h.price - predictPrice(model, h)), 0) / rows.length;
}

interface StreetSums {
  count: number;
  /** Σ features over the street's rows. */
  readonly x: number[];
  y: number;
}

const P = 4;

interface Gram {
  readonly btb: number[][];
  readonly bty: number[];
  readonly sums: Map<number, StreetSums>;
}

function addTo(target: number[], index: number, value: number): void {
  target[index] = at(target, index) + value;
}

function accumulate(train: readonly House[], frame: Pick<StreetModel, 'shift' | 'scale'>): Gram {
  const btb = Array.from({ length: P }, () => new Array<number>(P).fill(0));
  const bty = new Array<number>(P).fill(0);
  const sums = new Map<number, StreetSums>();
  for (const h of train) {
    const row = features(frame, h);
    const s = sums.get(h.street) ?? { count: 0, x: new Array<number>(P).fill(0), y: 0 };
    s.count += 1;
    s.y += h.price;
    row.forEach((v, a) => {
      addTo(s.x, a, v);
      addTo(bty, a, v * h.price);
      row.forEach((u, b) => {
        addTo(at(btb, a), b, v * u);
      });
    });
    sums.set(h.street, s);
  }
  return { btb, bty, sums };
}

/** Folds the diagonal street block into the feature block: A − Bᵀ S D⁻¹ Sᵀ B and its right-hand side. */
function eliminateStreets(g: Gram, lambda: number): { a: number[][]; rhs: number[] } {
  const a = g.btb.map((line) => [...line]);
  const rhs = [...g.bty];
  for (const s of g.sums.values()) {
    const d = s.count + lambda;
    s.x.forEach((xi, i) => {
      addTo(rhs, i, (-xi * s.y) / d);
      s.x.forEach((xk, k) => {
        addTo(at(a, i), k, (-xi * xk) / d);
      });
    });
  }
  return { a, rhs };
}

/**
 * Least squares by the normal equations on [features | one column per street], with λ added to the street columns'
 * diagonal so a street seen once does not get its whole residual. The street block is diagonal, so it is eliminated
 * (Schur complement) and only a 4 × 4 system is solved. λ → 0 gives each street its own mean: a fit that memorises.
 */
export function fitStreets(train: readonly House[], lambda: number): StreetModel {
  const n = Math.max(train.length, 1);
  const shift = [0, 1, 2].map((j) => train.reduce((s, h) => s + at(h.x, j), 0) / n);
  const scale = shift.map((mu, j) => Math.sqrt(train.reduce((s, h) => s + (at(h.x, j) - mu) ** 2, 0) / n) || 1);
  const gram = accumulate(train, { shift, scale });
  const { a, rhs } = eliminateStreets(gram, lambda);
  const weights = solveLinear(a, rhs);
  const streets = new Map<number, number>();
  for (const [street, s] of gram.sums) {
    const fitted = s.x.reduce((acc, v, i) => acc + v * at(weights, i), 0);
    streets.set(street, (s.y - fitted) / (s.count + lambda));
  }
  return { shift, scale, weights, streets };
}

/** `count` values spaced evenly on a log scale from `from` to `to`. */
export function logSpaced(from: number, to: number, count: number): number[] {
  if (count < 2) {
    return [from];
  }
  const step = Math.log(to / from) / (count - 1);
  return Array.from({ length: count }, (_, i) => from * Math.exp(step * i));
}
