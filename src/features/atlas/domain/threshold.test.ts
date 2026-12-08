import { describe, expect, it } from 'vitest';
import { seeded } from '@shared/lib/random';
import { histogram, steps } from './scored';
import { thresholdReport, thresholdSamples } from './threshold';

const SHIPPED = {
  seed: 3,
  negatives: { count: 950, mean: -3.5, spread: 1 },
  positives: { count: 50, mean: 0, spread: 1 },
  goal: { recall: 0.9, precision: 0.7 },
  initial: 0.5,
  step: 0.01,
};

const samples = thresholdSamples(SHIPPED, seeded(SHIPPED.seed));

function at(threshold: number) {
  return thresholdReport(samples, threshold, SHIPPED.goal);
}

describe('thresholdSamples', () => {
  it('is fixed by the seed and keeps 5 % positives', () => {
    expect(samples).toEqual(thresholdSamples(SHIPPED, seeded(SHIPPED.seed)));
    expect(samples.filter((s) => s.positive)).toHaveLength(50);
    expect(samples.every((s) => s.score > 0 && s.score < 1)).toBe(true);
  });
});

describe('histogram', () => {
  it('gives each class shares that add up to 1', () => {
    const bins = histogram(samples, 20);
    expect(bins).toHaveLength(20);
    expect(bins.reduce((sum, b) => sum + b.negatives, 0)).toBeCloseTo(1);
    expect(bins.reduce((sum, b) => sum + b.positives, 0)).toBeCloseTo(1);
  });

  it('is empty for no samples', () => {
    expect(histogram([], 4).every((b) => b.negatives === 0 && b.positives === 0)).toBe(true);
  });

  it('keeps scores outside the range in the end bins and draws a staircase', () => {
    const bins = histogram(
      [
        { score: -5, positive: false },
        { score: 5, positive: true },
      ],
      2,
      [-1, 1],
    );
    expect(bins.map((b) => [b.negatives, b.positives])).toEqual([
      [1, 0],
      [0, 1],
    ]);
    expect(steps(bins, 'positives')).toEqual([
      [-1, 0],
      [0, 0],
      [0, 1],
      [1, 1],
    ]);
  });
});

describe('the shipped threshold exercise', () => {
  it('starts at 0.5, which misses the recall target', () => {
    const r = at(SHIPPED.initial);
    expect(r.reached).toBe(false);
    expect(r.rates.recall).toBeLessThan(SHIPPED.goal.recall);
  });

  it('is reached at 0.20, a value on the slider steps', () => {
    const r = at(0.2);
    expect(r.reached).toBe(true);
    expect(r.rates.recall).toBeGreaterThanOrEqual(0.9);
    expect(r.rates.precision).toBeGreaterThanOrEqual(0.7);
  });

  it('has a narrow window: only a few slider steps meet both targets', () => {
    const steps = Array.from({ length: 99 }, (_, i) => (i + 1) * SHIPPED.step);
    const winning = steps.filter((t) => at(t).reached);
    expect(winning.length).toBeGreaterThan(0);
    expect(winning.length).toBeLessThanOrEqual(8);
  });

  it('fails the precision target when the threshold drops too far', () => {
    const r = at(0.05);
    expect(r.rates.recall).toBeGreaterThanOrEqual(0.9);
    expect(r.rates.precision).toBeLessThan(0.7);
  });

  it('flags everything at threshold 0: recall 100 %, precision the 5 % share of positives', () => {
    const r = at(0);
    expect(r.rates.recall).toBe(1);
    expect(r.rates.precision).toBeCloseTo(0.05);
  });

  it('has an always-negative baseline of 95 % accuracy', () => {
    expect(at(SHIPPED.initial).baseline).toBeCloseTo(0.95);
  });
});
