import type { Random } from '@shared/lib/random';
import { at } from './checked';

export type Sign = 1 | -1;
export type Kernel = 'linear' | 'rbf';

export const KERNELS: readonly Kernel[] = ['linear', 'rbf'];

/** A point with two features and its class, +1 or −1. */
export interface Labelled {
  readonly x: readonly [number, number];
  readonly label: Sign;
}

export interface MarginSpec {
  readonly train: number;
  readonly validation: number;
  /** Share of all points whose label is flipped, such as 0.05. */
  readonly noise: number;
  /** The true boundary is y = amplitude · sin(frequency · x); points above it are +1. */
  readonly wave: { readonly amplitude: number; readonly frequency: number };
  /** Points are drawn uniformly over this box. */
  readonly box: { readonly x: readonly [number, number]; readonly y: readonly [number, number] };
}

/** The class the true boundary gives a point, before any label noise. */
export function truth(spec: MarginSpec, x: readonly [number, number]): Sign {
  return x[1] > spec.wave.amplitude * Math.sin(spec.wave.frequency * x[0]) ? 1 : -1;
}

/** Points drawn over the box and split in order; exactly round(noise · total) of them get the wrong label. */
export function marginData(spec: MarginSpec, random: Random): { train: Labelled[]; validation: Labelled[] } {
  const total = spec.train + spec.validation;
  const { x, y } = spec.box;
  const points = Array.from({ length: total }, () => {
    const p: [number, number] = [x[0] + (x[1] - x[0]) * random(), y[0] + (y[1] - y[0]) * random()];
    return { x: p, label: truth(spec, p), key: random() };
  });
  const flipped = new Set(
    points
      .map((p, i) => ({ i, key: p.key }))
      .sort((a, b) => a.key - b.key)
      .slice(0, Math.round(spec.noise * total))
      .map((p) => p.i),
  );
  const all: Labelled[] = points.map((p, i) => ({ x: p.x, label: flipped.has(i) ? (-p.label as Sign) : p.label }));
  return { train: all.slice(0, spec.train), validation: all.slice(spec.train) };
}

/** The penalty C and the RBF width γ are set on a log₁₀ scale, as a grid search spaces them. */
export interface SvmSetting {
  readonly kernel: Kernel;
  readonly logC: number;
  readonly logGamma: number;
}

type KernelFn = (a: readonly [number, number], b: readonly [number, number]) => number;

export function kernelOf(setting: SvmSetting): KernelFn {
  if (setting.kernel === 'linear') {
    return (a, b) => a[0] * b[0] + a[1] * b[1];
  }
  const gamma = 10 ** setting.logGamma;
  return (a, b) => Math.exp(-gamma * ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2));
}

/** A fitted soft-margin SVM: f(x) = Σ αᵢ yᵢ K(xᵢ, x) − rho over the support vectors. */
export interface SvmModel {
  readonly setting: SvmSetting;
  readonly support: readonly { readonly x: readonly [number, number]; readonly coef: number }[];
  readonly rho: number;
  /** The weight vector, for the linear kernel only. */
  readonly w: readonly [number, number] | null;
  readonly iterations: number;
}

const TAU = 1e-12;
const EPS = 1e-3;
const ALPHA_ZERO = 1e-8;

interface Solver {
  readonly y: readonly Sign[];
  readonly k: readonly Float64Array[];
  readonly c: number;
  readonly alpha: Float64Array;
  readonly grad: Float64Array;
}

/** The per-element SMO loops index directly, as in mlp.ts; a checked call per element slows them under coverage. */
function canRise(s: Solver, t: number): boolean {
  const a = s.alpha[t] ?? 0;
  return s.y[t] === 1 ? a < s.c : a > 0;
}

function canFall(s: Solver, t: number): boolean {
  const a = s.alpha[t] ?? 0;
  return s.y[t] === -1 ? a < s.c : a > 0;
}

/** The maximal violating pair (Keerthi et al.; Fan, Chen and Lin 2005), or null when the gap is below EPS. */
function violatingPair(s: Solver): [number, number] | null {
  let i = -1;
  let j = -1;
  let up = -Infinity;
  let low = Infinity;
  for (let t = 0; t < s.y.length; t += 1) {
    const v = -(s.y[t] ?? 1) * (s.grad[t] ?? 0);
    if (canRise(s, t) && v > up) {
      up = v;
      i = t;
    }
    if (canFall(s, t) && v < low) {
      low = v;
      j = t;
    }
  }
  return i < 0 || j < 0 || up - low < EPS ? null : [i, j];
}

/** Opposite labels move both multipliers together, keeping αi − αj = diff; clip back into [0, C]. */
function clipOpposite(ai: number, aj: number, diff: number, c: number): [number, number] {
  let [p, q] = [ai, aj];
  if (diff > 0) {
    if (q < 0) {
      [p, q] = [diff, 0];
    }
    if (p > c) {
      [p, q] = [c, c - diff];
    }
  } else {
    if (p < 0) {
      [p, q] = [0, -diff];
    }
    if (q > c) {
      [p, q] = [c + diff, c];
    }
  }
  return [p, q];
}

/** Equal labels trade between the multipliers, keeping αi + αj = sum; clip back into [0, C]. */
function clipSame(ai: number, aj: number, sum: number, c: number): [number, number] {
  let [p, q] = [ai, aj];
  if (sum > c) {
    if (p > c) {
      [p, q] = [c, sum - c];
    }
    if (q > c) {
      [p, q] = [sum - c, c];
    }
  } else {
    if (q < 0) {
      [p, q] = [sum, 0];
    }
    if (p < 0) {
      [p, q] = [0, sum];
    }
  }
  return [p, q];
}

/** The libsvm two-variable update, clipped to the box 0 ≤ α ≤ C on the line yᵀα = const. */
function step(s: Solver, i: number, j: number): void {
  const { alpha, grad, c, k } = s;
  const yi = at(s.y, i);
  const yj = at(s.y, j);
  const ki = at(k, i);
  const kj = at(k, j);
  const quad = Math.max(at(ki, i) + at(kj, j) - 2 * at(ki, j), TAU);
  const oldI = at(alpha, i);
  const oldJ = at(alpha, j);
  const gi = at(grad, i);
  const gj = at(grad, j);
  const [ai, aj] =
    yi === yj
      ? clipSame(oldI - (gi - gj) / quad, oldJ + (gi - gj) / quad, oldI + oldJ, c)
      : clipOpposite(oldI + (-gi - gj) / quad, oldJ + (-gi - gj) / quad, oldI - oldJ, c);
  alpha[i] = ai;
  alpha[j] = aj;
  const di = ai - oldI;
  const dj = aj - oldJ;
  for (let t = 0; t < grad.length; t += 1) {
    grad[t] = (grad[t] ?? 0) + (s.y[t] ?? 1) * (yi * (ki[t] ?? 0) * di + yj * (kj[t] ?? 0) * dj);
  }
}

/** rho as libsvm sets it: the mean of yG over free vectors, else the midpoint of the feasible interval. */
function offset(s: Solver): number {
  let free = 0;
  let sum = 0;
  let ub = Infinity;
  let lb = -Infinity;
  for (let t = 0; t < s.y.length; t += 1) {
    const a = at(s.alpha, t);
    const yg = at(s.y, t) * at(s.grad, t);
    if (a > ALPHA_ZERO && a < s.c - ALPHA_ZERO) {
      free += 1;
      sum += yg;
    } else if (a >= s.c - ALPHA_ZERO === (s.y[t] === -1)) {
      ub = Math.min(ub, yg);
    } else {
      lb = Math.max(lb, yg);
    }
  }
  return free > 0 ? sum / free : (ub + lb) / 2;
}

/** Trains the C-SVM dual with SMO; deterministic, and stops after `maxIterations` updates at the latest. */
export function fitSvm(train: readonly Labelled[], setting: SvmSetting, maxIterations = 300000): SvmModel {
  const kernel = kernelOf(setting);
  const n = train.length;
  const k = train.map((a) => Float64Array.from(train, (b) => kernel(a.x, b.x)));
  const s: Solver = {
    y: train.map((p) => p.label),
    k,
    c: 10 ** setting.logC,
    alpha: new Float64Array(n),
    grad: new Float64Array(n).fill(-1),
  };
  let iterations = 0;
  for (let pair = violatingPair(s); pair && iterations < maxIterations; pair = violatingPair(s)) {
    step(s, pair[0], pair[1]);
    iterations += 1;
  }
  const support = train
    .map((p, t) => ({ x: p.x, coef: at(s.alpha, t) * p.label }))
    .filter((v) => Math.abs(v.coef) > ALPHA_ZERO);
  const w: [number, number] | null =
    setting.kernel === 'linear'
      ? support.reduce<[number, number]>((acc, v) => [acc[0] + v.coef * v.x[0], acc[1] + v.coef * v.x[1]], [0, 0])
      : null;
  return { setting, support, rho: offset(s), w, iterations };
}

export function decide(model: SvmModel, x: readonly [number, number]): number {
  const kernel = kernelOf(model.setting);
  return model.support.reduce((sum, v) => sum + v.coef * kernel(v.x, x), 0) - model.rho;
}

export function predict(model: SvmModel, x: readonly [number, number]): Sign {
  return decide(model, x) >= 0 ? 1 : -1;
}

export function svmAccuracy(model: SvmModel, points: readonly Labelled[]): number {
  const right = points.filter((p) => predict(model, p.x) === p.label).length;
  return points.length === 0 ? 0 : right / points.length;
}

export interface MarginGoal {
  readonly target: number;
  /** The largest log₁₀ C that counts, such as 1 for C ≤ 10. */
  readonly maxLogC: number;
}

export interface MarginReport {
  readonly model: SvmModel;
  readonly trainAccuracy: number;
  readonly validationAccuracy: number;
  readonly supportVectors: number;
  /** The margin width 2 / ‖w‖, for the linear kernel only. */
  readonly width: number | null;
  readonly reached: boolean;
}

export function marginReport(
  sets: { readonly train: readonly Labelled[]; readonly validation: readonly Labelled[] },
  setting: SvmSetting,
  goal: MarginGoal,
): MarginReport {
  const model = fitSvm(sets.train, setting);
  const validationAccuracy = svmAccuracy(model, sets.validation);
  const norm = model.w ? Math.hypot(model.w[0], model.w[1]) : 0;
  return {
    model,
    trainAccuracy: svmAccuracy(model, sets.train),
    validationAccuracy,
    supportVectors: model.support.length,
    width: model.w && norm > 0 ? 2 / norm : null,
    reached: validationAccuracy >= goal.target && setting.logC <= goal.maxLogC + 1e-9,
  };
}

export interface MarginCell {
  readonly x: number;
  readonly y: number;
  readonly label: Sign;
}

/** The predicted class at the centre of each cell of a `columns` by `rows` grid over the box. */
export function marginGrid(
  model: SvmModel,
  box: MarginSpec['box'],
  size: { readonly columns: number; readonly rows: number },
): MarginCell[] {
  const w = (box.x[1] - box.x[0]) / size.columns;
  const h = (box.y[1] - box.y[0]) / size.rows;
  const cells: MarginCell[] = [];
  for (let r = 0; r < size.rows; r += 1) {
    for (let c = 0; c < size.columns; c += 1) {
      const x = box.x[0] + w * c;
      const y = box.y[0] + h * r;
      cells.push({ x, y, label: predict(model, [x + w / 2, y + h / 2]) });
    }
  }
  return cells;
}

/** Two points on w·x − rho = level spanning the box, or null without a linear model. */
export function levelLine(
  model: SvmModel,
  level: number,
  box: MarginSpec['box'],
): [readonly [number, number], readonly [number, number]] | null {
  const w = model.w;
  if (!w || (w[0] === 0 && w[1] === 0)) {
    return null;
  }
  const rhs = level + model.rho;
  if (Math.abs(w[1]) >= Math.abs(w[0])) {
    const point = (x: number) => [x, (rhs - w[0] * x) / w[1]] as const;
    return [point(box.x[0]), point(box.x[1])];
  }
  const point = (y: number) => [(rhs - w[1] * y) / w[0], y] as const;
  return [point(box.y[0]), point(box.y[1])];
}
