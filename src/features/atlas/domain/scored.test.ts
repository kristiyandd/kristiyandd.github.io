import { describe, expect, it } from 'vitest';
import { seeded } from '@shared/lib/random';
import { auc, binormalAuc, confusion, normalCdf, normals, rates, rocCurve, sigmoid, type Scored } from './scored';

const samples: Scored[] = [
  { score: 0.9, positive: true },
  { score: 0.8, positive: true },
  { score: 0.7, positive: false },
  { score: 0.6, positive: true },
  { score: 0.3, positive: false },
  { score: 0.1, positive: false },
];

describe('confusion and rates', () => {
  it('counts the four outcomes at a threshold, inclusive', () => {
    expect(confusion(samples, 0.6)).toEqual({ tp: 3, fp: 1, fn: 0, tn: 2 });
    expect(confusion(samples, 0.75)).toEqual({ tp: 2, fp: 0, fn: 1, tn: 3 });
  });

  it('matches the hand-worked precision, recall and F1', () => {
    const r = rates({ tp: 5, fp: 2, fn: 2, tn: 91 });
    expect(r.recall).toBeCloseTo(5 / 7);
    expect(r.precision).toBeCloseTo(5 / 7);
    expect(r.f1).toBeCloseTo(10 / 14);
    expect(r.accuracy).toBeCloseTo(0.96);
    expect(r.fpr).toBeCloseTo(2 / 93);
  });

  it('scores precision as 0 when nothing is called positive', () => {
    expect(rates({ tp: 0, fp: 0, fn: 4, tn: 6 }).precision).toBe(0);
  });
});

describe('auc', () => {
  it('counts the share of positive-negative pairs ranked right', () => {
    expect(auc(samples)).toBeCloseTo(8 / 9);
  });

  it('counts ties as half and is 0.5 without both classes', () => {
    expect(
      auc([
        { score: 1, positive: true },
        { score: 1, positive: false },
      ]),
    ).toBeCloseTo(0.5);
    expect(auc([{ score: 1, positive: true }])).toBe(0.5);
  });

  it('equals the area under the ROC curve', () => {
    const curve = rocCurve(samples);
    const area = curve
      .slice(1)
      .reduce((sum, [x, y], i) => sum + (x - (curve[i]?.[0] ?? 0)) * (y + (curve[i]?.[1] ?? 0)) * 0.5, 0);
    expect(area).toBeCloseTo(auc(samples));
  });
});

describe('rocCurve', () => {
  it('runs from (0, 0) to (1, 1) without going back', () => {
    const curve = rocCurve(samples);
    expect(curve[0]).toEqual([0, 0]);
    expect(curve.at(-1)).toEqual([1, 1]);
    curve.slice(1).forEach(([x, y], i) => {
      expect(x).toBeGreaterThanOrEqual(curve[i]?.[0] ?? 0);
      expect(y).toBeGreaterThanOrEqual(curve[i]?.[1] ?? 0);
    });
  });
});

describe('the normal model', () => {
  it('has the textbook CDF values', () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 6);
    expect(normalCdf(1.6449)).toBeCloseTo(0.95, 4);
    expect(normalCdf(-1.96)).toBeCloseTo(0.025, 4);
  });

  it('gives AUC 0.5 for no separation and 0.871 for d = 1.6', () => {
    expect(binormalAuc(0)).toBeCloseTo(0.5);
    expect(binormalAuc(1.6)).toBeCloseTo(0.871, 3);
    expect(binormalAuc(1.81)).toBeLessThan(0.9);
    expect(binormalAuc(1.82)).toBeGreaterThanOrEqual(0.9);
  });

  it('draws the same normals for the same seed', () => {
    expect(normals(5, seeded(2))).toEqual(normals(5, seeded(2)));
    expect(sigmoid(0)).toBe(0.5);
  });
});
