import { describe, expect, it } from 'vitest';
import { seeded } from '@shared/lib/random';
import {
  closeToBest,
  leastAbsolute,
  leastSquares,
  mae,
  mse,
  regressionReport,
  rSquared,
  scatter,
  type Point,
} from './regression';

const onLine: Point[] = [
  [0, 1],
  [1, 3],
  [2, 5],
  [3, 7],
];

describe('leastSquares', () => {
  it('recovers a line the points lie on exactly', () => {
    const line = leastSquares(onLine);
    expect(line.slope).toBeCloseTo(2);
    expect(line.intercept).toBeCloseTo(1);
    expect(mse(onLine, line)).toBeCloseTo(0);
    expect(rSquared(onLine, line)).toBeCloseTo(1);
  });

  it('matches the textbook answer on a small noisy set', () => {
    const points: Point[] = [
      [1, 2],
      [2, 3],
      [3, 5],
      [4, 4],
    ];
    const line = leastSquares(points);
    expect(line.slope).toBeCloseTo(0.8);
    expect(line.intercept).toBeCloseTo(1.5);
    expect(mse(points, line)).toBeCloseTo(0.45);
  });

  it('has no smaller MSE anywhere nearby', () => {
    const points = scatter(
      { count: 20, truth: { slope: 0.8, intercept: 1.5 }, noise: 1, xMin: 0, xMax: 10 },
      seeded(3),
    );
    const best = leastSquares(points);
    for (const [ds, di] of [
      [0.05, 0],
      [-0.05, 0],
      [0, 0.1],
      [0, -0.1],
    ] as const) {
      expect(mse(points, { slope: best.slope + ds, intercept: best.intercept + di })).toBeGreaterThan(
        mse(points, best),
      );
    }
  });
});

describe('rSquared', () => {
  it('is 0 for the mean and negative for a line worse than the mean', () => {
    expect(rSquared(onLine, { slope: 0, intercept: 4 })).toBeCloseTo(0);
    expect(rSquared(onLine, { slope: -2, intercept: 7 })).toBeLessThan(0);
  });
});

describe('an outlier', () => {
  const clean = scatter({ count: 20, truth: { slope: 0.8, intercept: 1.5 }, noise: 0.6, xMin: 0, xMax: 10 }, seeded(5));
  const dirty: Point[] = [...clean, [9.5, 0]];

  it('tilts the least-squares slope much more than the least-absolute one', () => {
    const shift = (fit: (p: readonly Point[]) => { slope: number }) => Math.abs(fit(dirty).slope - fit(clean).slope);
    expect(shift(leastSquares)).toBeGreaterThan(3 * shift(leastAbsolute));
  });

  it('is what the least-absolute fit is for: it scores the lower MAE', () => {
    expect(mae(dirty, leastAbsolute(dirty))).toBeLessThanOrEqual(mae(dirty, leastSquares(dirty)) + 1e-9);
  });
});

describe('closeToBest', () => {
  it('accepts the best line and lines within the tolerance, and rejects a poor one', () => {
    const best = leastSquares(onLine);
    expect(closeToBest(onLine, best, 0)).toBe(true);
    expect(closeToBest(onLine, { slope: 0, intercept: 4 }, 0.05)).toBe(false);
  });
});

describe('scatter', () => {
  it('is the same for the same seed and spreads along the whole x range', () => {
    const spec = { count: 12, truth: { slope: 1, intercept: 0 }, noise: 0.5, xMin: 0, xMax: 12 };
    const a = scatter(spec, seeded(9));
    expect(a).toEqual(scatter(spec, seeded(9)));
    expect(Math.min(...a.map(([x]) => x))).toBeLessThan(1);
    expect(Math.max(...a.map(([x]) => x))).toBeGreaterThan(11);
  });
});

describe('regressionReport', () => {
  const clean = scatter(
    { count: 18, truth: { slope: 0.8, intercept: 1.5 }, noise: 0.9, xMin: 0, xMax: 10 },
    seeded(11),
  );

  it('scores a hand line against least squares on the same points', () => {
    const r = regressionReport(clean, null, leastSquares(clean), 0.05);
    expect(r.close).toBe(true);
    expect(r.yours).toBeCloseTo(r.bestMse);
    expect(r.robust).toBeNull();
  });

  it('adds the outlier to the points and fits the robust line only then', () => {
    const r = regressionReport(clean, [9.2, 0.6], { slope: 0.2, intercept: 4 }, 0.05);
    expect(r.points).toHaveLength(clean.length + 1);
    expect(r.robust).not.toBeNull();
    expect(r.close).toBe(false);
    expect(r.best.slope).toBeLessThan(r.clean.slope);
  });

  it('starts the visitor far from the goal with the shipped data', () => {
    expect(regressionReport(clean, null, { slope: 0.2, intercept: 4 }, 0.05).close).toBe(false);
  });
});
