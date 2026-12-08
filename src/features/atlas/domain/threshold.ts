import type { Random } from '@shared/lib/random';
import { confusion, normals, rates, sigmoid, type Confusion, type Rates, type Scored } from './scored';

export interface ClassSpec {
  readonly count: number;
  /** Mean of the class on the logit scale, before the sigmoid turns it into a score in (0, 1). */
  readonly mean: number;
  readonly spread: number;
}

export interface ThresholdSpec {
  readonly negatives: ClassSpec;
  readonly positives: ClassSpec;
}

function draw(spec: ClassSpec, positive: boolean, random: Random): Scored[] {
  return normals(spec.count, random).map((z) => ({ score: sigmoid(spec.mean + spec.spread * z), positive }));
}

/** A fixed set of scored examples with rare positives, the way a fraud or defect model sees them. */
export function thresholdSamples(spec: ThresholdSpec, random: Random): Scored[] {
  return [...draw(spec.negatives, false, random), ...draw(spec.positives, true, random)];
}

export interface ThresholdGoal {
  readonly recall: number;
  readonly precision: number;
}

export interface ThresholdReport {
  readonly counts: Confusion;
  readonly rates: Rates;
  /** Accuracy of a model that calls everything negative. */
  readonly baseline: number;
  readonly reached: boolean;
}

export function thresholdReport(samples: readonly Scored[], threshold: number, goal: ThresholdGoal): ThresholdReport {
  const counts = confusion(samples, threshold);
  const r = rates(counts);
  return {
    counts,
    rates: r,
    baseline: samples.length === 0 ? 0 : (counts.fp + counts.tn) / samples.length,
    reached: r.recall >= goal.recall && r.precision >= goal.precision,
  };
}
