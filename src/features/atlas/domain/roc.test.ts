import { describe, expect, it } from 'vitest';
import { seeded } from '@shared/lib/random';
import { rocDraws, rocReport, separated } from './roc';

const SHIPPED = {
  seed: 7,
  count: 200,
  goal: { auc: 0.9, maxFpr: 0.05, minTpr: 0.8 },
  separation: 0.8,
  threshold: 0,
};

const draws = rocDraws(SHIPPED.count, seeded(SHIPPED.seed));

describe('separated', () => {
  it('shifts only the positives', () => {
    const near = separated(draws, 0);
    const far = separated(draws, 2);
    expect(far.filter((s) => !s.positive)).toEqual(near.filter((s) => !s.positive));
    expect(far.filter((s) => s.positive).map((s) => s.score)).toEqual(
      near.filter((s) => s.positive).map((s) => s.score + 2),
    );
  });
});

describe('rocReport', () => {
  it('tracks the population AUC on the sample', () => {
    for (const d of [0, 1, 2]) {
      const r = rocReport(draws, d, 0, SHIPPED.goal);
      expect(Math.abs(r.auc - r.population)).toBeLessThan(0.04);
    }
  });

  it('grows AUC with separation', () => {
    const aucs = [0, 0.5, 1, 1.5, 2, 2.5, 3].map((d) => rocReport(draws, d, 0, SHIPPED.goal).auc);
    aucs.slice(1).forEach((a, i) => {
      expect(a).toBeGreaterThan(aucs[i] ?? 0);
    });
  });

  it('places the threshold point on the curve', () => {
    const r = rocReport(draws, 1.5, 0.5, SHIPPED.goal);
    expect(r.curve.some(([x, y]) => x === r.point[0] && y === r.point[1])).toBe(true);
  });
});

describe('the shipped ROC exercise', () => {
  it('starts with too little separation and a threshold that lets in half the negatives', () => {
    const r = rocReport(draws, SHIPPED.separation, SHIPPED.threshold, SHIPPED.goal);
    expect(r.reached).toBe(false);
    expect(r.auc).toBeLessThan(0.9);
  });

  it('is not reached by separation alone at the starting threshold', () => {
    expect(rocReport(draws, 3, SHIPPED.threshold, SHIPPED.goal).reached).toBe(false);
  });

  it('is reached at separation 3.0 and threshold 1.65, values on the slider steps', () => {
    const r = rocReport(draws, 3, 1.65, SHIPPED.goal);
    expect(r.reached).toBe(true);
    expect(r.point[0]).toBeLessThanOrEqual(0.05);
    expect(r.point[1]).toBeGreaterThanOrEqual(0.8);
  });

  it('cannot reach the operating point while the classes overlap heavily', () => {
    const thresholds = Array.from({ length: 161 }, (_, i) => -3 + i * 0.05);
    expect(thresholds.some((t) => rocReport(draws, 1.5, t, SHIPPED.goal).reached)).toBe(false);
  });
});
