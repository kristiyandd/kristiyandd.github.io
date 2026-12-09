import type { Random } from '@shared/lib/random';
import { gaussian } from './regression';
import { confusion, sigmoid, type Confusion, type Scored } from './scored';

/** One example: a single feature and whether it is positive. */
export interface Case {
  readonly x: number;
  readonly positive: boolean;
}

export interface ClassSpec {
  readonly count: number;
  readonly mean: number;
  readonly spread: number;
}

export interface LogisticSpec {
  readonly negatives: ClassSpec;
  readonly positives: ClassSpec;
}

function draw(spec: ClassSpec, positive: boolean, random: Random): Case[] {
  return Array.from({ length: spec.count }, () => ({ x: spec.mean + spec.spread * gaussian(random), positive }));
}

function cases(spec: LogisticSpec, random: Random): Case[] {
  return [...draw(spec.negatives, false, random), ...draw(spec.positives, true, random)];
}

/** A training set to fit the model and a validation set of the same make-up to choose the threshold on. */
export function logisticData(spec: LogisticSpec, random: Random): { train: Case[]; validation: Case[] } {
  return { train: cases(spec, random), validation: cases(spec, random) };
}

export interface Model {
  readonly w: number;
  readonly b: number;
}

export function predict(model: Model, x: number): number {
  return sigmoid(model.w * x + model.b);
}

/** Mean log loss, with each probability kept away from 0 and 1 so a confident mistake stays finite. */
export function logLoss(model: Model, data: readonly Case[]): number {
  const eps = 1e-12;
  const total = data.reduce((sum, c) => {
    const p = Math.min(Math.max(predict(model, c.x), eps), 1 - eps);
    return sum - (c.positive ? Math.log(p) : Math.log(1 - p));
  }, 0);
  return data.length === 0 ? 0 : total / data.length;
}

/**
 * Logistic regression fitted by Newton's method on ½w² + C·Σ log loss, the L2-regularised objective scikit-learn
 * minimises by default; the intercept is not penalised.
 */
export function fitLogistic(data: readonly Case[], c = 1, rounds = 25): Model {
  let w = 0;
  let b = 0;
  for (let round = 0; round < rounds; round += 1) {
    let gw = w;
    let gb = 0;
    let hww = 1;
    let hwb = 0;
    let hbb = 1e-9;
    for (const d of data) {
      const p = sigmoid(w * d.x + b);
      const r = c * (p - (d.positive ? 1 : 0));
      const s = c * p * (1 - p);
      gw += r * d.x;
      gb += r;
      hww += s * d.x * d.x;
      hwb += s * d.x;
      hbb += s;
    }
    const det = hww * hbb - hwb * hwb;
    w -= (hbb * gw - hwb * gb) / det;
    b -= (hww * gb - hwb * gw) / det;
  }
  return { w, b };
}

export interface Costs {
  readonly falsePositive: number;
  readonly falseNegative: number;
}

/** The average cost per example: each false positive and each false negative charged at its own price. */
export function costOf(counts: Confusion, costs: Costs): number {
  const n = counts.tp + counts.fp + counts.fn + counts.tn;
  return n === 0 ? 0 : (counts.fp * costs.falsePositive + counts.fn * costs.falseNegative) / n;
}

export function scoredBy(model: Model, data: readonly Case[]): Scored[] {
  return data.map((c) => ({ score: predict(model, c.x), positive: c.positive }));
}

/**
 * The lowest cost any threshold can reach. Starting from calling nothing positive, it lowers the cut one distinct
 * score at a time, so every possible confusion matrix is seen once.
 */
export function lowestCost(scored: readonly Scored[], costs: Costs): { cost: number; threshold: number } {
  const sorted = [...scored].sort((a, b) => b.score - a.score);
  const n = sorted.length;
  let fp = 0;
  let fn = sorted.filter((s) => s.positive).length;
  const priced = () => (n === 0 ? 0 : (fp * costs.falsePositive + fn * costs.falseNegative) / n);
  let best = { cost: priced(), threshold: Infinity };
  sorted.forEach((s, i) => {
    fp += s.positive ? 0 : 1;
    fn -= s.positive ? 1 : 0;
    const cost = priced();
    if (sorted[i + 1]?.score !== s.score && cost < best.cost) {
      best = { cost, threshold: s.score };
    }
  });
  return best;
}

/** With calibrated probabilities, calling positive pays off once p·cost(FN) exceeds (1 − p)·cost(FP). */
export function breakEven(costs: Costs): number {
  return costs.falsePositive / (costs.falsePositive + costs.falseNegative);
}

export interface LogisticReport {
  readonly counts: Confusion;
  readonly cost: number;
  readonly lowest: number;
  /** How far the cost is above the lowest, as a share of the lowest. */
  readonly excess: number;
  readonly reached: boolean;
}

export function logisticReport(
  scored: readonly Scored[],
  threshold: number,
  goal: { readonly costs: Costs; readonly tolerance: number },
): LogisticReport {
  const counts = confusion(scored, threshold);
  const cost = costOf(counts, goal.costs);
  const lowest = lowestCost(scored, goal.costs).cost;
  const excess = lowest === 0 ? (cost === 0 ? 0 : Infinity) : cost / lowest - 1;
  return { counts, cost, lowest, excess, reached: excess <= goal.tolerance + 1e-9 };
}

/** The cost at each threshold, as points ready to draw. */
export function costCurve(scored: readonly Scored[], thresholds: readonly number[], costs: Costs): [number, number][] {
  return thresholds.map((t) => [t, costOf(confusion(scored, t), costs)]);
}

/** The thresholds a slider offers, from `min` to `max` in steps of `step`, rounded to the step's decimals. */
export function sliderValues(range: { readonly min: number; readonly max: number; readonly step: number }): number[] {
  const count = Math.round((range.max - range.min) / range.step);
  return Array.from({ length: count + 1 }, (_, i) => Number((range.min + i * range.step).toFixed(6)));
}
