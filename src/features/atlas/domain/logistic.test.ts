import { describe, expect, it } from 'vitest';
import { seeded } from '@shared/lib/random';
import {
  breakEven,
  costCurve,
  costOf,
  fitLogistic,
  logisticData,
  logisticReport,
  logLoss,
  lowestCost,
  predict,
  scoredBy,
  sliderValues,
  type Case,
  type LogisticSpec,
} from './logistic';
import { confusion } from './scored';

/** The numbers shipped in src/content/lab/atlas/logistic.yaml. */
const shipped: LogisticSpec = {
  negatives: { count: 1500, mean: 3, spread: 1.2 },
  positives: { count: 500, mean: 5.5, spread: 1.2 },
};
const { train, validation } = logisticData(shipped, seeded(3));
const model = fitLogistic(train);
const scored = scoredBy(model, validation);
const costs = { falsePositive: 1, falseNegative: 5 };
const GOAL = { costs, tolerance: 0.05 };
const SLIDER = sliderValues({ min: 0.01, max: 0.99, step: 0.01 });

describe('fitLogistic', () => {
  const tiny: Case[] = [
    { x: 0, positive: false },
    { x: 1, positive: false },
    { x: 1, positive: true },
    { x: 2, positive: true },
  ];

  it('finds the symmetric model on symmetric data and lowers the log loss below the start', () => {
    const m = fitLogistic(tiny);
    expect(predict(m, 1)).toBeCloseTo(0.5);
    expect(m.w).toBeGreaterThan(0);
    expect(logLoss(m, tiny)).toBeLessThan(logLoss({ w: 0, b: 0 }, tiny));
  });

  it('keeps the weight finite on separable data, because of the L2 penalty', () => {
    const separable: Case[] = [
      { x: 0, positive: false },
      { x: 2, positive: true },
    ];
    expect(Math.abs(fitLogistic(separable).w)).toBeLessThan(5);
  });
});

describe('cost', () => {
  it('charges each error at its price, per example', () => {
    expect(costOf({ tp: 1, fp: 2, fn: 1, tn: 6 }, costs)).toBeCloseTo(0.7);
    expect(costOf({ tp: 0, fp: 0, fn: 0, tn: 0 }, costs)).toBe(0);
  });

  it('puts the break-even probability at 1 / 6 when a miss costs 5 times a false alarm', () => {
    expect(breakEven(costs)).toBeCloseTo(1 / 6);
  });

  it('finds the same lowest cost as trying every score as the threshold', () => {
    const brute = Math.min(
      costOf(confusion(scored, Infinity), costs),
      ...scored.map((s) => costOf(confusion(scored, s.score), costs)),
    );
    expect(lowestCost(scored, costs).cost).toBeCloseTo(brute, 12);
  });
});

describe('the shipped dataset', () => {
  it('is the same for the same seed and has 2,000 validation cases, a quarter positive', () => {
    expect(logisticData(shipped, seeded(3))).toEqual({ train, validation });
    expect(validation).toHaveLength(2000);
    expect(validation.filter((c) => c.positive)).toHaveLength(500);
  });

  it('has its lowest cost near the break-even probability, far below 0.5', () => {
    const best = lowestCost(scored, costs);
    expect(best.cost).toBeCloseTo(0.288, 3);
    expect(best.threshold).toBeGreaterThan(0.12);
    expect(best.threshold).toBeLessThan(0.2);
  });

  it('does not meet the goal at the initial threshold 0.5, which costs 45% more than the lowest', () => {
    const r = logisticReport(scored, 0.5, GOAL);
    expect(r.cost).toBeCloseTo(0.4185, 4);
    expect(r.excess).toBeGreaterThan(0.4);
    expect(r.reached).toBe(false);
  });

  it('meets the goal at threshold 0.2, 3.6% above the lowest', () => {
    const r = logisticReport(scored, 0.2, GOAL);
    expect(r.counts).toEqual({ tp: 438, fp: 287, fn: 62, tn: 1213 });
    expect(r.excess).toBeCloseTo(0.036, 3);
    expect(r.reached).toBe(true);
  });

  it('is met on one unbroken band of slider values, from 0.15 to 0.24', () => {
    const wins = SLIDER.filter((t) => logisticReport(scored, t, GOAL).reached);
    expect(wins[0]).toBe(0.15);
    expect(wins.at(-1)).toBe(0.24);
    expect(wins).toHaveLength(10);
  });

  it('is missed when the threshold goes too low as well: at 0.1 false alarms pile up', () => {
    expect(logisticReport(scored, 0.1, GOAL).reached).toBe(false);
  });
});

describe('costCurve', () => {
  it('prices every slider value, with the shipped curve lowest near the break-even point', () => {
    expect(SLIDER).toHaveLength(99);
    expect(SLIDER[16]).toBe(0.17);
    const curve = costCurve(scored, SLIDER, costs);
    const lowest = curve.reduce((a, b) => (b[1] < a[1] ? b : a));
    expect(lowest[0]).toBeGreaterThanOrEqual(0.15);
    expect(lowest[0]).toBeLessThanOrEqual(0.2);
    expect(curve.find(([t]) => t === 0.5)?.[1]).toBeCloseTo(0.4185, 4);
  });
});

describe('edge cases', () => {
  it('scores empty sets as 0 and a perfect threshold as meeting the goal', () => {
    expect(logLoss({ w: 1, b: 0 }, [])).toBe(0);
    expect(lowestCost([], costs)).toEqual({ cost: 0, threshold: Infinity });
    const clean = [
      { score: 0.9, positive: true },
      { score: 0.1, positive: false },
    ];
    expect(logisticReport(clean, 0.5, GOAL)).toMatchObject({ cost: 0, excess: 0, reached: true });
    expect(logisticReport(clean, 0.05, GOAL)).toMatchObject({ excess: Infinity, reached: false });
  });
});
