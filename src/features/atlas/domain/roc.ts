import type { Random } from '@shared/lib/random';
import { auc, binormalAuc, confusion, normals, rates, rocCurve, type RocPoint, type Scored } from './scored';

/** Fixed standard normal draws for each class; the separation only shifts the positives, so the noise stays put. */
export interface RocDraws {
  readonly negatives: readonly number[];
  readonly positives: readonly number[];
}

export function rocDraws(count: number, random: Random): RocDraws {
  return { negatives: normals(count, random), positives: normals(count, random) };
}

/** Negatives score N(0, 1), positives N(separation, 1): the binormal model behind AUC = Φ(d / √2). */
export function separated(draws: RocDraws, separation: number): Scored[] {
  return [
    ...draws.negatives.map((z) => ({ score: z, positive: false })),
    ...draws.positives.map((z) => ({ score: separation + z, positive: true })),
  ];
}

export interface RocGoal {
  readonly auc: number;
  readonly maxFpr: number;
  readonly minTpr: number;
}

export interface RocReport {
  readonly curve: readonly RocPoint[];
  /** AUC measured on the sample, by the Mann-Whitney count. */
  readonly auc: number;
  /** AUC of the two normal populations the sample is drawn from. */
  readonly population: number;
  readonly point: RocPoint;
  readonly reached: boolean;
}

export function rocReport(draws: RocDraws, separation: number, threshold: number, goal: RocGoal): RocReport {
  const samples = separated(draws, separation);
  const r = rates(confusion(samples, threshold));
  const area = auc(samples);
  return {
    curve: rocCurve(samples),
    auc: area,
    population: binormalAuc(separation),
    point: [r.fpr, r.recall],
    reached: area >= goal.auc && r.fpr <= goal.maxFpr && r.recall >= goal.minTpr,
  };
}
