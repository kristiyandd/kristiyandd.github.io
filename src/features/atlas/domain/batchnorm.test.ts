import { describe, expect, it } from 'vitest';
import {
  batchAt,
  batchnormReport,
  batchStats,
  evalRun,
  HISTORY,
  normalise,
  START,
  statusOf,
  step,
  steps,
  type Layer,
  type Settings,
} from './batchnorm';

/** The numbers shipped in src/content/lab/atlas/batchnorm.yaml. */
const layer: Layer = { stream: { seed: 26, mean: 5, sd: 2 }, input: 7, eps: 1e-5 };
const goal = { tolerance: 0.01, evalBatches: 10 };
const initial: Settings = { batch: 8, momentum: 0.1, mode: 'train' };
const big: Settings = { ...initial, batch: 256 };
const evalMode: Settings = { ...big, mode: 'eval' };

describe('batchStats', () => {
  it('matches the research example: batch 2, 4, 6, 8', () => {
    const s = batchStats([2, 4, 6, 8]);
    expect(s.mean).toBe(5);
    expect(s.biased).toBe(5);
    expect(s.unbiased).toBeCloseTo(20 / 3);
    expect(normalise(2, s.mean, s.biased, 0)).toBeCloseTo(-1.342, 3);
    expect(normalise(4, s.mean, s.biased, 0)).toBeCloseTo(-0.447, 3);
  });

  it('keeps a single value at variance 0 instead of dividing by n − 1 = 0', () => {
    expect(batchStats([3])).toEqual({ mean: 3, biased: 0, unbiased: 0 });
  });
});

describe('batchAt', () => {
  it('gives the same batch for the same index and a different one for the next', () => {
    expect(batchAt(layer.stream, 3, 4)).toEqual(batchAt(layer.stream, 3, 4));
    expect(batchAt(layer.stream, 4, 4)).not.toEqual(batchAt(layer.stream, 3, 4));
  });

  it('draws from μ = 5, σ = 2', () => {
    const s = batchStats(batchAt(layer.stream, 0, 4000));
    expect(s.mean).toBeCloseTo(5, 1);
    expect(Math.sqrt(s.unbiased)).toBeCloseTo(2, 1);
  });
});

describe('step', () => {
  it('moves the running stats by the PyTorch rule in train mode', () => {
    const next = step(layer, START, initial);
    const stats = batchStats(batchAt(layer.stream, 0, 8));
    expect(next.runningMean).toBeCloseTo(0.1 * stats.mean);
    expect(next.runningVar).toBeCloseTo(0.9 + 0.1 * stats.unbiased);
    expect(next.history[0]?.trainOut).toBeCloseTo(normalise(7, stats.mean, stats.biased, 1e-5));
  });

  it('leaves the running stats alone in eval mode', () => {
    const trained = steps(layer, START, big, 5);
    const next = step(layer, trained, evalMode);
    expect(next.runningMean).toBe(trained.runningMean);
    expect(next.runningVar).toBe(trained.runningVar);
    expect(next.steps).toBe(6);
  });

  it(`keeps the last ${String(HISTORY)} steps`, () => {
    expect(steps(layer, START, initial, HISTORY + 5).history).toHaveLength(HISTORY);
  });
});

describe('the shipped exercise', () => {
  it('does not meet the goal at the start', () => {
    expect(batchnormReport(layer, START, goal).reached).toBe(false);
  });

  it('is still far off after 20 train steps with momentum 0.1: 0.9²⁰ of the start remains', () => {
    const r = batchnormReport(layer, steps(layer, START, big, 20), goal);
    expect(r.gap).toBeGreaterThan(0.1);
    expect(r.converged).toBe(false);
  });

  it('fails when evaluated without warm-up: eval outputs are steady but the running mean is still 0', () => {
    const r = batchnormReport(layer, steps(layer, START, evalMode, 10), goal);
    expect(r.steady).toBe(true);
    expect(r.converged).toBe(false);
    expect(r.reached).toBe(false);
  });

  it('never meets the goal in train mode alone, however long it runs', () => {
    const r = batchnormReport(layer, steps(layer, START, big, 100), goal);
    expect(r.converged).toBe(true);
    expect(r.reached).toBe(false);
  });

  it('meets the goal: batch 256, 60 train steps, then 10 eval steps', () => {
    const warm = steps(layer, START, big, 60);
    expect(batchnormReport(layer, warm, goal).converged).toBe(true);
    const nine = steps(layer, warm, evalMode, 9);
    expect(batchnormReport(layer, nine, goal).reached).toBe(false);
    const done = steps(layer, warm, evalMode, 10);
    const r = batchnormReport(layer, done, goal);
    expect(r.reached).toBe(true);
    expect(r.evalSpread).toBe(0);
    const trainOuts = evalRun(done).map((s) => s.trainOut);
    expect(Math.max(...trainOuts) - Math.min(...trainOuts)).toBeGreaterThan(0.05);
  });

  it('stays within 1% from 50 to 140 train steps at batch 256, momentum 0.1', () => {
    for (let n = 50; n <= 140; n += 10) {
      expect(batchnormReport(layer, steps(layer, START, big, n), goal).converged).toBe(true);
    }
  });

  it('wanders in and out of 1% with batch 8', () => {
    const flags = [60, 70, 80, 90, 100, 110, 120, 130, 140, 150].map(
      (n) => batchnormReport(layer, steps(layer, START, initial, n), goal).converged,
    );
    expect(flags).toContain(true);
    expect(flags).toContain(false);
  });

  it('stores the unbiased variance, near σ² = 4', () => {
    expect(steps(layer, START, big, 100).runningVar).toBeCloseTo(4, 0);
  });
});

describe('statusOf', () => {
  it('walks from warming to converged to reached, and flags eval without warm-up', () => {
    const at = (state: Parameters<typeof batchnormReport>[1]) => statusOf(batchnormReport(layer, state, goal));
    const warm = steps(layer, START, big, 60);
    expect(at(START)).toBe('warming');
    expect(at(warm)).toBe('converged');
    expect(at(steps(layer, warm, evalMode, 10))).toBe('reached');
    expect(at(steps(layer, START, evalMode, 3))).toBe('steady');
    expect(at(steps(layer, START, evalMode, 1))).toBe('warming');
  });
});
