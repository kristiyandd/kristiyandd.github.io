import { describe, expect, it } from 'vitest';
import { split, splitsData, splitsReport, SELECTORS, type House, type SplitsSpec } from './splits';

/** The numbers shipped in src/content/lab/atlas/splits.yaml. */
const shipped: SplitsSpec = {
  houses: 1500,
  duplicates: 1000,
  future: 3000,
  streets: 800,
  spread: { street: 40, noise: 25 },
  validation: 0.2,
  search: { from: 0.01, to: 100, count: 40 },
};
const SEED = 2;
const TOLERANCE = 0.1;
const data = splitsData(shipped, SEED);
const SHARES = [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4];

const SWEEP_TIMEOUT_MS = 60_000;

describe('splitsData', () => {
  it('is the same for the same seed and plants the near-duplicates', () => {
    expect(splitsData(shipped, SEED)).toEqual(data);
    expect(data.listings).toHaveLength(2500);
    expect(new Set(data.listings.map((h) => h.group)).size).toBe(1500);
    expect(data.future).toHaveLength(3000);
  });
});

describe('split', () => {
  const rows: House[] = [0, 1, 2, 0, 3, 1, 4, 5, 6, 7].map((g, i) => ({ x: [i, 1, 1], street: 0, price: i, group: g }));

  it('cuts test, then validation, then train', () => {
    const s = split(rows, 0.2, 0.2, false);
    expect(s.test.map((h) => h.price)).toEqual([0, 1]);
    expect(s.validation.map((h) => h.price)).toEqual([2, 3]);
    expect(s.train).toHaveLength(6);
    expect(s.removed).toBe(0);
  });

  it('drops held-out listings of a house that is already in train or validation', () => {
    const s = split(rows, 0.2, 0.2, true);
    expect(s.test.map((h) => h.group)).toEqual([]);
    expect(s.validation.map((h) => h.group)).toEqual([2, 0]);
    expect(s.removed).toBe(2);
  });

  it('reports a gap of 0 when there is no future to compare with', () => {
    const r = splitsReport(
      { listings: rows, future: [] },
      shipped,
      { testShare: 0.2, dedupe: false, select: 'validation' },
      TOLERANCE,
    );
    expect(r.future).toBe(0);
    expect(r.gap).toBe(0);
    expect(r.reached).toBe(true);
  });
});

/** Sweeps the shipped controls by training real models; slow under coverage instrumentation. */
describe('the shipped dataset', { timeout: SWEEP_TIMEOUT_MS }, () => {
  it('does not meet the goal at the initial setting: 10% test, no dedupe, chosen on test', () => {
    const r = splitsReport(data, shipped, { testShare: 0.1, dedupe: false, select: 'test' }, TOLERANCE);
    expect(r.reached).toBe(false);
    expect(r.gap).toBeGreaterThan(0.3);
  });

  it('meets the goal with 25% test, dedupe on and the choice made on validation', () => {
    const r = splitsReport(data, shipped, { testShare: 0.25, dedupe: true, select: 'validation' }, TOLERANCE);
    expect(r.reached).toBe(true);
    expect(r.gap).toBeLessThan(0.02);
    expect(r.reported).toBeCloseTo(29.8, 1);
    expect(r.future).toBeCloseTo(29.4, 1);
  });

  it('meets the goal at every test share from 20% with dedupe on and validation choosing', () => {
    for (const testShare of SHARES.filter((t) => t >= 0.2)) {
      expect(splitsReport(data, shipped, { testShare, dedupe: true, select: 'validation' }, TOLERANCE).reached).toBe(
        true,
      );
    }
  });

  it('misses with a 10% test split: after dedupe it holds too few houses to measure', () => {
    const r = splitsReport(data, shipped, { testShare: 0.1, dedupe: true, select: 'validation' }, TOLERANCE);
    expect(r.sizes.test).toBeLessThan(100);
    expect(r.reached).toBe(false);
  });

  it('reports far better than the future without dedupe, at every share and either selector', () => {
    for (const testShare of SHARES) {
      for (const select of SELECTORS) {
        const r = splitsReport(data, shipped, { testShare, dedupe: false, select }, TOLERANCE);
        expect(r.reported).toBeLessThan(r.future);
        expect(r.gap).toBeGreaterThan(0.23);
        expect(r.gap).toBeLessThan(0.38);
        expect(r.reached).toBe(false);
      }
    }
  });

  it('never meets the goal when the test split chooses, and reports the luckiest model', () => {
    for (const testShare of SHARES) {
      const r = splitsReport(data, shipped, { testShare, dedupe: true, select: 'test' }, TOLERANCE);
      expect(r.honest).toBe(false);
      expect(r.reached).toBe(false);
      expect(r.reported).toBe(Math.min(...r.curves.test));
    }
  });

  it('memorises without dedupe: training error far below the future error', () => {
    const r = splitsReport(data, shipped, { testShare: 0.2, dedupe: false, select: 'validation' }, TOLERANCE);
    expect(r.train).toBeLessThan(0.5 * r.future);
  });
});
