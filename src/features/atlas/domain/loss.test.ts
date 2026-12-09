import { describe, expect, it } from 'vitest';
import { seeded } from '@shared/lib/random';
import { fitWith, huber, leastHuber, lossOf, lossReport, meanHuber, type LossSetting } from './loss';
import { scatter, type Point } from './regression';

/** The numbers shipped in src/content/lab/atlas/loss.yaml. */
const truth = { slope: 3, intercept: 5 };
const clean = scatter({ count: 30, truth, noise: 1, xMin: 0, xMax: 10 }, seeded(3));
const OUTLIER_X = 9.8;
const goal = { minOffset: 20, tolerance: 0.05 };
const OFFSETS = Array.from({ length: 81 }, (_, i) => i - 40);
const FAR = OFFSETS.filter((o) => Math.abs(o) >= 20);
const DELTAS = Array.from({ length: 20 }, (_, i) => 0.5 * (i + 1));
const report = (s: LossSetting) => lossReport({ clean, truth, outlierX: OUTLIER_X }, s, goal);

describe('huber', () => {
  it('is half the square within δ and linear beyond it', () => {
    expect(huber(1, 2)).toBe(0.5);
    expect(huber(-4, 2)).toBe(6);
    expect(meanHuber([], { slope: 0, intercept: 0 }, 1)).toBe(0);
  });

  it('matches the MLCC example of 4 errors of 1 in 10 points: MSE 0.4', () => {
    const points: Point[] = Array.from({ length: 10 }, (_, i) => [i, i < 4 ? 1 : 0] as const);
    expect(lossOf(points, { slope: 0, intercept: 0 }, 'mse', 1)).toBeCloseTo(0.4);
    expect(lossOf(points, { slope: 0, intercept: 0 }, 'mae', 1)).toBeCloseTo(0.4);
    expect(lossOf(points, { slope: 0, intercept: 0 }, 'huber', 1)).toBeCloseTo(0.2);
  });

  it('fits a clean line exactly under every loss', () => {
    const line: Point[] = [0, 1, 2, 3, 4].map((x) => [x, 2 * x + 1] as const);
    for (const kind of ['mse', 'mae', 'huber'] as const) {
      const fit = fitWith(line, kind, 1);
      expect(fit.slope).toBeCloseTo(2, 4);
      expect(fit.intercept).toBeCloseTo(1, 4);
    }
    expect(leastHuber(line, 1).slope).toBeCloseTo(2, 4);
  });
});

describe('the shipped dataset', () => {
  it('does not meet the goal at the initial setting: MSE with the outlier on the line', () => {
    const r = report({ kind: 'mse', delta: 1.5, offset: 0 });
    expect(Math.abs(r.slopeError)).toBeLessThan(0.05);
    expect(r.far).toBe(false);
    expect(r.reached).toBe(false);
  });

  it('meets the goal with MAE and the outlier 25 units above the line', () => {
    const r = report({ kind: 'mae', delta: 1.5, offset: 25 });
    expect(r.reached).toBe(true);
    expect(r.slopeError).toBeCloseTo(0.018, 3);
  });

  it('fails with MSE at every offset of 20 or more: the outlier tilts the line', () => {
    for (const offset of FAR) {
      expect(Math.abs(report({ kind: 'mse', delta: 1.5, offset }).slopeError)).toBeGreaterThan(0.1);
    }
  });

  it('passes with MAE at every offset of 20 or more', () => {
    for (const offset of FAR) {
      expect(report({ kind: 'mae', delta: 1.5, offset }).reached).toBe(true);
    }
  });

  it('passes with Huber up to δ = 5 at every far offset, and fails at δ = 10, where it acts like MSE', () => {
    for (const delta of DELTAS.filter((d) => d <= 5)) {
      for (const offset of FAR) {
        expect(report({ kind: 'huber', delta, offset }).reached).toBe(true);
      }
    }
    expect(report({ kind: 'huber', delta: 10, offset: 25 }).reached).toBe(false);
  });

  it('counts no relative slope error against a flat true line, where the ratio is undefined', () => {
    const flat = { slope: 0, intercept: 5 };
    const points = scatter({ count: 10, truth: flat, noise: 1, xMin: 0, xMax: 10 }, seeded(1));
    const r = lossReport({ clean: points, truth: flat, outlierX: 9 }, { kind: 'mae', delta: 1, offset: 30 }, goal);
    expect(r.slopeError).toBe(0);
    expect(r.reached).toBe(true);
  });
});
