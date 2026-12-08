import { describe, expect, it } from 'vitest';
import { seeded } from '@shared/lib/random';
import {
  bestDegree,
  capacityReport,
  capacitySets,
  cosineSample,
  evalPoly,
  polyFit,
  polyMse,
  scoreDegrees,
  solveLeastSquares,
} from './capacity';
import type { Point } from './regression';

const SHIPPED = { seed: 1, train: 15, validation: 30, noise: 0.1, maxDegree: 12, initial: 1 };

function shipped() {
  return scoreDegrees(capacitySets(SHIPPED, seeded(SHIPPED.seed)), SHIPPED.maxDegree);
}

describe('solveLeastSquares', () => {
  it('solves a square system exactly', () => {
    const c = solveLeastSquares(
      [
        [2, 1],
        [1, 3],
      ],
      [3, 5],
    );
    expect(c[0]).toBeCloseTo(0.8);
    expect(c[1]).toBeCloseTo(1.4);
  });

  it('gives the least-squares answer for an overdetermined system', () => {
    const c = solveLeastSquares([[1], [1], [1]], [1, 2, 6]);
    expect(c[0]).toBeCloseTo(3);
  });
});

describe('polyFit', () => {
  it('recovers a polynomial the points lie on', () => {
    const points: Point[] = [0, 0.2, 0.4, 0.6, 0.8, 1].map((x) => [x, 1 - 2 * x + 3 * x * x] as const);
    const poly = polyFit(points, 2, 0, 1);
    expect(polyMse(points, poly)).toBeCloseTo(0, 10);
    expect(evalPoly(poly, 0.5)).toBeCloseTo(0.75);
  });

  it('never fits the training set worse as the degree grows', () => {
    const scores = shipped();
    scores.slice(1).forEach((s, i) => {
      expect(s.train).toBeLessThanOrEqual((scores[i]?.train ?? 0) + 1e-9);
    });
  });

  it('scores an empty set as zero error', () => {
    expect(polyMse([], { coef: [1], lo: 0, hi: 1 })).toBe(0);
  });
});

describe('cosineSample', () => {
  it('is the same for the same seed and covers [0, 1]', () => {
    const a = cosineSample(10, 0.1, seeded(4));
    expect(a).toEqual(cosineSample(10, 0.1, seeded(4)));
    expect(Math.min(...a.map(([x]) => x))).toBeLessThan(0.1);
    expect(Math.max(...a.map(([x]) => x))).toBeGreaterThan(0.9);
  });
});

describe('the shipped capacity exercise', () => {
  const scores = shipped();
  const best = bestDegree(scores);

  it('has a U-shaped validation error: too simple and too complex both lose', () => {
    const at = (d: number) => scores[d - 1]?.validation ?? Number.NaN;
    expect(best).toBe(3);
    expect(at(1)).toBeGreaterThan(3 * at(best));
    expect(at(SHIPPED.maxDegree)).toBeGreaterThan(10 * at(best));
  });

  it('starts away from the goal', () => {
    expect(capacityReport(scores, SHIPPED.initial)?.reached).toBe(false);
  });

  it('is reached at the best degree, and not by the degree with the lowest training error', () => {
    expect(capacityReport(scores, 3)?.reached).toBe(true);
    expect(capacityReport(scores, SHIPPED.maxDegree)?.reached).toBe(false);
  });

  it('shows a wider train-validation gap at high degree than at the best one', () => {
    const high = capacityReport(scores, SHIPPED.maxDegree)?.gap ?? 0;
    const good = capacityReport(scores, best)?.gap ?? 0;
    expect(high).toBeGreaterThan(good);
  });

  it('fits the training set more closely at every higher degree, and validates worse', () => {
    const at = scores[best - 1];
    scores.slice(best).forEach((s) => {
      expect(s.train).toBeLessThan(at?.train ?? 0);
      expect(s.validation).toBeGreaterThan(at?.validation ?? 0);
    });
  });

  it('reports nothing for a degree it did not fit', () => {
    expect(capacityReport(scores, 99)).toBeNull();
  });
});
