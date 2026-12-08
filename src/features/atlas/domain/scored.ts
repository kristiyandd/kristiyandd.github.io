import type { Random } from '@shared/lib/random';
import { gaussian, type Point } from './regression';

/** One example a binary classifier has scored: higher scores mean "more likely positive". */
export interface Scored {
  readonly score: number;
  readonly positive: boolean;
}

export interface Confusion {
  readonly tp: number;
  readonly fp: number;
  readonly fn: number;
  readonly tn: number;
}

/** Counts the four outcomes when every score at or above `threshold` is called positive. */
export function confusion(samples: readonly Scored[], threshold: number): Confusion {
  let tp = 0;
  let fp = 0;
  let fn = 0;
  let tn = 0;
  for (const s of samples) {
    const called = s.score >= threshold;
    if (s.positive) {
      tp += called ? 1 : 0;
      fn += called ? 0 : 1;
    } else {
      fp += called ? 1 : 0;
      tn += called ? 0 : 1;
    }
  }
  return { tp, fp, fn, tn };
}

function ratio(part: number, whole: number): number {
  return whole === 0 ? 0 : part / whole;
}

export interface Rates {
  /** Of the examples called positive, the share that are. 0 when nothing is called positive. */
  readonly precision: number;
  /** Of the positives, the share that are found: the true-positive rate. */
  readonly recall: number;
  readonly f1: number;
  readonly accuracy: number;
  /** Of the negatives, the share wrongly called positive. */
  readonly fpr: number;
}

export function rates(c: Confusion): Rates {
  const precision = ratio(c.tp, c.tp + c.fp);
  const recall = ratio(c.tp, c.tp + c.fn);
  return {
    precision,
    recall,
    f1: ratio(2 * c.tp, 2 * c.tp + c.fp + c.fn),
    accuracy: ratio(c.tp + c.tn, c.tp + c.fp + c.fn + c.tn),
    fpr: ratio(c.fp, c.fp + c.tn),
  };
}

/** The probability a random positive outscores a random negative, ties counting half (the Mann-Whitney U form). */
export function auc(samples: readonly Scored[]): number {
  const sorted = [...samples].sort((a, b) => a.score - b.score);
  let rankSum = 0;
  let positives = 0;
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j < sorted.length && sorted[j]?.score === sorted[i]?.score) {
      j += 1;
    }
    const midRank = (i + 1 + j) / 2;
    const tiedPositives = sorted.slice(i, j).filter((s) => s.positive).length;
    rankSum += midRank * tiedPositives;
    positives += tiedPositives;
    i = j;
  }
  const negatives = sorted.length - positives;
  if (positives === 0 || negatives === 0) {
    return 0.5;
  }
  return (rankSum - (positives * (positives + 1)) / 2) / (positives * negatives);
}

export type RocPoint = readonly [fpr: number, tpr: number];

/** The ROC curve: one (FPR, TPR) point per distinct threshold, from (0, 0) to (1, 1). */
export function rocCurve(samples: readonly Scored[]): RocPoint[] {
  const sorted = [...samples].sort((a, b) => b.score - a.score);
  const positives = sorted.filter((s) => s.positive).length;
  const negatives = sorted.length - positives;
  const out: RocPoint[] = [[0, 0]];
  let tp = 0;
  let fp = 0;
  sorted.forEach((s, i) => {
    tp += s.positive ? 1 : 0;
    fp += s.positive ? 0 : 1;
    if (sorted[i + 1]?.score !== s.score) {
      out.push([ratio(fp, negatives), ratio(tp, positives)]);
    }
  });
  return out;
}

/** The standard normal CDF, via the Abramowitz-Stegun 7.1.26 erf approximation (error below 1.5e-7). */
export function normalCdf(z: number): number {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const erf = 1 - poly * Math.exp(-x * x);
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

/** AUC of two unit-variance normal classes whose means are `d` apart: Φ(d / √2). */
export function binormalAuc(d: number): number {
  return normalCdf(d / Math.SQRT2);
}

export function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

/** `count` standard normal draws from a seeded stream. */
export function normals(count: number, random: Random): number[] {
  return Array.from({ length: count }, () => gaussian(random));
}

export interface Bin {
  readonly from: number;
  readonly to: number;
  /** Share of the class's examples whose score falls in this bin. */
  readonly negatives: number;
  readonly positives: number;
}

function share(count: number, total: number): number {
  return total === 0 ? 0 : count / total;
}

/** Score histogram over [lo, hi], each class normalised to its own size so a rare class stays visible. */
export function histogram(samples: readonly Scored[], bins: number, range: readonly [number, number] = [0, 1]): Bin[] {
  const [lo, hi] = range;
  const width = (hi - lo) / bins;
  const counts = Array.from({ length: bins }, () => ({ negatives: 0, positives: 0 }));
  let positives = 0;
  for (const s of samples) {
    const bin = counts[Math.min(Math.max(Math.floor((s.score - lo) / width), 0), bins - 1)];
    if (bin && s.positive) {
      bin.positives += 1;
    } else if (bin) {
      bin.negatives += 1;
    }
    positives += s.positive ? 1 : 0;
  }
  const negatives = samples.length - positives;
  return counts.map((c, i) => ({
    from: lo + i * width,
    to: lo + (i + 1) * width,
    negatives: share(c.negatives, negatives),
    positives: share(c.positives, positives),
  }));
}

/** The outline of one class's histogram as a staircase of points, ready to draw as a line. */
export function steps(bins: readonly Bin[], cls: 'negatives' | 'positives'): Point[] {
  return bins.flatMap((b) => [[b.from, b[cls]] as const, [b.to, b[cls]] as const]);
}
