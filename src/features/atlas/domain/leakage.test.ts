import { describe, expect, it } from 'vitest';
import { seeded } from '@shared/lib/random';
import { fitLogistic, leakData, leakReport, predictRow, scoreRows, type LeakSpec, type Row } from './leakage';

/** The numbers shipped in src/content/lab/atlas/leakage.yaml. */
const shipped: LeakSpec = {
  bias: -0.4,
  train: 300,
  test: 150,
  future: 200,
  slip: 0.03,
  features: [
    { id: 'tenure', weight: -1.2 },
    { id: 'calls', weight: 1.1 },
    { id: 'bill', weight: 0.6 },
    { id: 'fee', weight: 0, after: true },
  ],
};
const goal = { floor: 0.72, gap: 0.05 };
const data = leakData(shipped, seeded(5));
const ALL = [true, true, true, true];
const FEE = 3;

function subsets(width: number): boolean[][] {
  return Array.from({ length: 2 ** width }, (_, n) => Array.from({ length: width }, (_, j) => (n >> j) % 2 === 1));
}

describe('fitLogistic', () => {
  const rows: Row[] = [
    { x: [-2], y: 0 },
    { x: [-1], y: 0 },
    { x: [1], y: 1 },
    { x: [2], y: 1 },
  ];

  it('separates a separable column', () => {
    const model = fitLogistic(rows, [true]);
    expect(scoreRows(model, rows, [true])).toBe(1);
    expect(predictRow(model, [3], [true])).toBe(1);
  });

  it('falls back to the majority when no feature is used', () => {
    const model = fitLogistic([...rows, { x: [0], y: 1 }], [false]);
    expect(predictRow(model, [-5], [false])).toBe(1);
  });
});

describe('leakData', () => {
  it('fills the after-the-fact column in history and leaves it empty for future rows', () => {
    const agree = data.train.filter((r) => r.x[FEE] === r.y).length / data.train.length;
    expect(agree).toBeGreaterThan(0.95);
    expect(data.future.every((r) => r.x[FEE] === 0)).toBe(true);
  });

  it('is the same for the same seed', () => {
    expect(leakData(shipped, seeded(5))).toEqual(data);
  });
});

describe('the shipped dataset', () => {
  it('looks too good on the test split at the initial settings, and does not meet the goal', () => {
    const r = leakReport(data, ALL, goal);
    expect(r.test).toBeGreaterThan(0.95);
    expect(r.future).toBeLessThan(0.7);
    expect(r.reached).toBe(false);
  });

  it('meets the goal once the fee column is switched off', () => {
    const r = leakReport(data, [true, true, true, false], goal);
    expect(r.reached).toBe(true);
    expect(r.test).toBeCloseTo(0.78);
    expect(r.future).toBeCloseTo(0.785);
  });

  it('cannot meet the goal with the fee column in, whatever else is chosen', () => {
    for (const used of subsets(4).filter((u) => u[FEE] === true)) {
      expect(leakReport(data, used, goal).reached).toBe(false);
    }
  });

  it('cannot meet the goal by dropping every feature', () => {
    expect(leakReport(data, [false, false, false, false], goal).reached).toBe(false);
  });
});
