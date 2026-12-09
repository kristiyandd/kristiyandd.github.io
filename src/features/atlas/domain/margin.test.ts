import { describe, expect, it } from 'vitest';
import { seeded } from '@shared/lib/random';
import {
  decide,
  fitSvm,
  levelLine,
  marginData,
  marginGrid,
  marginReport,
  predict,
  svmAccuracy,
  truth,
  type Labelled,
  type MarginSpec,
  type SvmSetting,
} from './margin';

/** The numbers shipped in src/content/lab/atlas/margin.yaml. */
const shipped: MarginSpec = {
  train: 120,
  validation: 80,
  noise: 0.05,
  wave: { amplitude: 1.2, frequency: 1.1 },
  box: { x: [-3, 3], y: [-3, 3] },
};
const sets = marginData(shipped, seeded(7));
const GOAL = { target: 0.92, maxLogC: 1 };
const LOG_C = Array.from({ length: 11 }, (_, i) => -2 + i / 2);
const LOG_GAMMA = Array.from({ length: 6 }, (_, i) => -1 + i / 2);

const rbf = (logC: number, logGamma: number): SvmSetting => ({ kernel: 'rbf', logC, logGamma });

const SWEEP_TIMEOUT_MS = 60_000;

describe('fitSvm', () => {
  const pair: Labelled[] = [
    { x: [-1, 0], label: -1 },
    { x: [1, 0], label: 1 },
  ];

  it('finds the maximum-margin line between two points: w = (1, 0), rho = 0, margin 2', () => {
    const r = marginReport({ train: pair, validation: pair }, { kernel: 'linear', logC: 3, logGamma: 0 }, GOAL);
    expect(r.model.w?.[0]).toBeCloseTo(1, 3);
    expect(r.model.w?.[1]).toBeCloseTo(0, 6);
    expect(r.model.rho).toBeCloseTo(0, 3);
    expect(r.width).toBeCloseTo(2, 3);
    expect(r.supportVectors).toBe(2);
  });

  it('puts both points on their margin lines and the boundary halfway', () => {
    const model = fitSvm(pair, { kernel: 'linear', logC: 0, logGamma: 0 });
    expect(decide(model, [1, 0])).toBeCloseTo(1, 3);
    expect(decide(model, [-1, 0])).toBeCloseTo(-1, 3);
    expect(predict(model, [0.2, 5])).toBe(1);
    const line = levelLine(model, 0, shipped.box);
    expect(line?.[0][0]).toBeCloseTo(0, 3);
  });

  it('keeps every multiplier within the box, so a small C caps how far a point pulls', () => {
    const model = fitSvm(sets.train, rbf(-1, 0));
    for (const v of model.support) {
      expect(Math.abs(v.coef)).toBeLessThanOrEqual(0.1 + 1e-9);
    }
    expect(Math.abs(model.support.reduce((s, v) => s + v.coef, 0))).toBeLessThan(1e-9);
  });

  it('draws a level line across the box when w points mostly along the second feature', () => {
    const stacked: Labelled[] = [
      { x: [0, -1], label: -1 },
      { x: [0, 1], label: 1 },
    ];
    const line = levelLine(fitSvm(stacked, { kernel: 'linear', logC: 0, logGamma: 0 }), 0, shipped.box);
    expect(line?.[0][0]).toBe(-3);
    expect(line?.[1][0]).toBe(3);
    expect(line?.[0][1]).toBeCloseTo(0, 3);
  });

  it('sets rho to the middle of the feasible interval when every multiplier sits at C', () => {
    const clash: Labelled[] = [
      { x: [1, 0], label: 1 },
      { x: [1, 0], label: -1 },
    ];
    const r = marginReport({ train: clash, validation: [] }, { kernel: 'linear', logC: 0, logGamma: 0 }, GOAL);
    expect(r.model.support.map((v) => v.coef)).toEqual([1, -1]);
    expect(r.model.rho).toBe(0);
    expect(r.model.w).toEqual([0, 0]);
    expect(r.width).toBeNull();
    expect(levelLine(r.model, 0, shipped.box)).toBeNull();
    expect(r.validationAccuracy).toBe(0);
    expect(svmAccuracy(r.model, [])).toBe(0);
  });
});

/** Sweeps the shipped controls by training real models; slow under coverage instrumentation. */
describe('the shipped dataset', { timeout: SWEEP_TIMEOUT_MS }, () => {
  it('is the same for the same seed and flips exactly 5% of the labels', () => {
    expect(marginData(shipped, seeded(7))).toEqual(sets);
    const all = [...sets.train, ...sets.validation];
    expect(all.filter((p) => p.label !== truth(shipped, p.x))).toHaveLength(10);
  });

  it('does not meet the goal at the initial setting, linear with C = 100, nor after switching to RBF alone', () => {
    const r = marginReport(sets, { kernel: 'linear', logC: 2, logGamma: 0 }, GOAL);
    expect(r.reached).toBe(false);
    expect(r.validationAccuracy).toBeCloseTo(0.8625);
    expect(marginReport(sets, rbf(2, 0), GOAL).validationAccuracy).toBeLessThan(0.85);
  });

  it('misses the goal with a straight boundary for every C', () => {
    for (const logC of LOG_C) {
      expect(marginReport(sets, { kernel: 'linear', logC, logGamma: 0 }, GOAL).validationAccuracy).toBeLessThan(0.9);
    }
  });

  it('meets the goal with the RBF kernel, γ = 1 and C = 1 or about 3', () => {
    for (const logC of [0, 0.5]) {
      const r = marginReport(sets, rbf(logC, 0), GOAL);
      expect(r.reached).toBe(true);
      expect(r.validationAccuracy).toBeCloseTo(0.925);
    }
    expect(marginReport(sets, rbf(1, -0.5), GOAL).reached).toBe(true);
  });

  it('gives the largest C the best training accuracy but a validation accuracy below the goal', () => {
    for (const logGamma of LOG_GAMMA) {
      const big = marginReport(sets, rbf(3, logGamma), GOAL);
      expect(big.trainAccuracy).toBeGreaterThanOrEqual(marginReport(sets, rbf(0, logGamma), GOAL).trainAccuracy);
      expect(big.validationAccuracy).toBeLessThan(GOAL.target);
    }
  });

  it('does not count a C above 10, even where validation accuracy is high', () => {
    const r = marginReport(sets, rbf(1.5, -1), GOAL);
    expect(r.validationAccuracy).toBeGreaterThanOrEqual(GOAL.target);
    expect(r.reached).toBe(false);
  });

  it('overfits with a large γ: every training point fits, validation falls below 85%', () => {
    const r = marginReport(sets, rbf(1, 1.5), GOAL);
    expect(r.trainAccuracy).toBeGreaterThan(0.98);
    expect(r.validationAccuracy).toBeLessThan(0.85);
  });
});

describe('marginGrid', () => {
  it('has one cell per column and row, with both classes over the box', () => {
    const cells = marginGrid(fitSvm(sets.train, rbf(0, 0)), shipped.box, { columns: 6, rows: 6 });
    expect(cells).toHaveLength(36);
    expect(new Set(cells.map((c) => c.label))).toEqual(new Set([1, -1]));
  });

  it('draws no level line for the RBF kernel', () => {
    expect(levelLine(fitSvm(sets.train, rbf(0, 0)), 0, shipped.box)).toBeNull();
  });
});
