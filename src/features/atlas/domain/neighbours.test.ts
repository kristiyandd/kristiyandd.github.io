import { describe, expect, it } from 'vitest';
import { seeded } from '@shared/lib/random';
import {
  accuracy,
  classify,
  decisionGrid,
  fitScaler,
  neighbourData,
  neighbourReport,
  SCALERS,
  transform,
  wideShare,
  type NeighbourSpec,
  type Sample,
} from './neighbours';

/** The numbers shipped in src/content/lab/atlas/neighbours.yaml. */
const shipped: NeighbourSpec = {
  train: 120,
  test: 80,
  signal: { low: 33, high: 51, spread: 7 },
  wide: { min: 15000, max: 95000 },
};
const { train, test } = neighbourData(shipped, seeded(7));
const TARGET = 0.9;
const KS = Array.from({ length: 13 }, (_, i) => 1 + 2 * i);

describe('fitScaler', () => {
  const tiny: Sample[] = [
    { x: [0, 10], label: 0 },
    { x: [2, 30], label: 1 },
  ];

  it('standardises with the population standard deviation', () => {
    const f = fitScaler(tiny, 'standard');
    expect(transform(f, [0, 10])).toEqual([-1, -1]);
    expect(transform(f, [2, 30])).toEqual([1, 1]);
  });

  it('maps the training range onto 0..1 for min-max, and leaves raw values alone for none', () => {
    expect(transform(fitScaler(tiny, 'minmax'), [1, 20])).toEqual([0.5, 0.5]);
    expect(transform(fitScaler(tiny, 'none'), [1, 20])).toEqual([1, 20]);
  });
});

describe('classify', () => {
  const line: Sample[] = [
    { x: [0, 0], label: 0 },
    { x: [1, 0], label: 0 },
    { x: [10, 0], label: 1 },
  ];
  const none = fitScaler(line, 'none');

  it('takes the majority of the k nearest', () => {
    expect(classify(line, none, [9, 0], 1)).toBe(1);
    expect(classify(line, none, [9, 0], 3)).toBe(0);
  });
});

describe('the shipped dataset', () => {
  it('is the same for the same seed', () => {
    expect(neighbourData(shipped, seeded(7))).toEqual({ train, test });
  });

  it('lets the wide feature own the distance until it is scaled', () => {
    expect(wideShare(train, 'none')).toBeGreaterThan(0.999);
    expect(wideShare(train, 'standard')).toBeCloseTo(0.5);
    expect(wideShare(train, 'minmax')).toBeLessThan(0.7);
  });

  it('stays below the goal for every k without scaling', () => {
    for (const k of KS) {
      expect(accuracy(train, test, 'none', k)).toBeLessThan(0.55);
    }
  });

  it('does not meet the goal at the initial settings: no scaler, k = 5', () => {
    expect(neighbourReport(train, test, { scaler: 'none', k: 5 }, TARGET).reached).toBe(false);
  });

  it('meets the goal with standard scaling and k = 15', () => {
    const r = neighbourReport(train, test, { scaler: 'standard', k: 15 }, TARGET);
    expect(r.reached).toBe(true);
    expect(r.accuracy).toBeCloseTo(0.925);
  });

  it('misses the goal with k = 1 even after scaling, as one neighbour follows the noise', () => {
    for (const scaler of SCALERS) {
      expect(accuracy(train, test, scaler, 1)).toBeLessThan(TARGET);
    }
  });
});

describe('decisionGrid', () => {
  it('has one cell per column and row, each with a class', () => {
    const cells = decisionGrid(
      train,
      { scaler: 'standard', k: 5 },
      { x: [15, 70], y: [10000, 100000] },
      { columns: 4, rows: 3 },
    );
    expect(cells).toHaveLength(12);
    expect(cells[0]?.label).toBe(0);
    expect(cells.at(-1)?.label).toBe(1);
  });
});
