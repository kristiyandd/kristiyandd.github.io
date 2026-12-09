import { describe, expect, it } from 'vitest';
import {
  epochOrders,
  logLoss,
  minibatchData,
  minibatchReport,
  optimum,
  solve3,
  train,
  updatesPerEpoch,
  type Labelled,
  type MinibatchSpec,
} from './minibatch';

/** The numbers shipped in src/content/lab/atlas/minibatch.yaml. */
const shipped: MinibatchSpec = {
  train: 2000,
  validation: 1000,
  centres: [
    [1, 4],
    [2.5, 6],
  ],
  spread: [1, 2],
  epochs: 5,
  checks: 20,
};
const SEED = 2;
const FACTOR = 1.1;
const sets = minibatchData(shipped, SEED);
const orders = epochOrders(shipped.train, shipped.epochs, SEED);
const best = logLoss(optimum(sets.train), sets.validation);
const goal = { best, factor: FACTOR, checks: shipped.checks };
/** The learning-rate slider: log₁₀ η from −1 to 1 in steps of 0.25. */
const RATES = Array.from({ length: 9 }, (_, i) => 10 ** (-1 + 0.25 * i));
const run = (batch: number, rate: number) => minibatchReport(sets, orders, { batch, rate }, goal);

describe('basics', () => {
  it('counts updates per epoch as ⌈N / B⌉', () => {
    expect([1, 8, 32, 128, 2000].map((b) => updatesPerEpoch(2000, b))).toEqual([2000, 250, 63, 16, 1]);
  });

  it('scores a coin-flip model at ln 2', () => {
    const points: Labelled[] = [
      { x: [0, 0], y: 0 },
      { x: [1, 1], y: 1 },
    ];
    expect(logLoss([0, 0, 0], points)).toBeCloseTo(Math.LN2);
    expect(logLoss([0, 0, 0], [])).toBe(0);
  });

  it('solves a 3 × 3 system, and gives a singular one with g = 0 the zero step instead of NaN', () => {
    expect(solve3([2, 0, 0, 0, 4, 0, 1, 0, 1], [2, 8, 3])).toEqual([1, 2, 2]);
    expect(solve3([1, 2, 3, 2, 4, 6, 0, 0, 1], [0, 0, 0])).toEqual([0, 0, 0]);
  });

  it('visits the same order for every setting, a fresh shuffle each epoch', () => {
    expect(epochOrders(2000, 5, SEED)).toEqual(orders);
    expect(orders[0]).not.toEqual(orders[1]);
    expect([...(orders[0] ?? [])].sort((a, b) => a - b)).toEqual(Array.from({ length: 2000 }, (_, i) => i));
  });

  it('makes ⌈N / B⌉ × epochs updates and ends its curve at N × epochs examples', () => {
    const r = train(sets, orders, { batch: 128, rate: 0.1 }, shipped.checks);
    expect(r.updates).toBe(80);
    expect(r.curve.at(-1)?.[0]).toBe(10000);
    expect(r.curve[0]?.[1]).toBeCloseTo(Math.LN2);
  });
});

describe('the shipped dataset', () => {
  it('has a reachable optimum well below a coin flip', () => {
    expect(best).toBeCloseTo(0.409, 2);
  });

  it('does not meet the goal at the initial setting: full batch, η = 0.1', () => {
    expect(run(2000, 0.1).reached).toBe(false);
  });

  it('meets the goal with B = 32 and η = 10^−0.5 ≈ 0.32', () => {
    const r = run(32, 10 ** -0.5);
    expect(r.reached).toBe(true);
    expect(r.final / best).toBeLessThan(1.05);
  });

  it('runs out of updates with the full batch: 5 updates miss at every rate', () => {
    for (const rate of RATES) {
      const r = run(2000, rate);
      expect(r.updates).toBe(5);
      expect(r.reached).toBe(false);
    }
  });

  it('stays too noisy with B = 1 at every rate on the slider', () => {
    for (const rate of RATES) {
      expect(run(1, rate).final / best).toBeGreaterThan(1.3);
    }
  });

  it('misses with B = 128 too: 80 updates are not enough at any stable rate', () => {
    for (const rate of RATES) {
      expect(run(128, rate).reached).toBe(false);
    }
  });

  it('is reached by B = 8 and B = 32 at a moderate rate', () => {
    expect(RATES.filter((r) => run(8, r).reached).length).toBeGreaterThanOrEqual(2);
    expect(RATES.filter((r) => run(32, r).reached).length).toBeGreaterThanOrEqual(2);
  });
});
