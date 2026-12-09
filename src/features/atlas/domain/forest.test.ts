import { describe, expect, it } from 'vitest';
import { seeded } from '@shared/lib/random';
import {
  bootstrap,
  forestBank,
  forestProbability,
  forestReport,
  fullTree,
  meanCurve,
  meanOf,
  singleAccuracy,
  spreadOf,
  type ForestBank,
} from './forest';
import { accuracyOf, fieldData, probability, type FieldSpec } from './tree';

/** The numbers shipped in src/content/lab/atlas/forest.yaml. */
const shipped: FieldSpec = { train: 280, validation: 200, size: 10, radius: 3.2, flip: 0.06, extra: 3 };
const drawn = fieldData(shipped, seeded(4));
const sets = { train: drawn.train, test: drawn.validation };
const SEEDS = Array.from({ length: 10 }, (_, i) => 101 + i);
const TREES = 100;
const GOAL = { margin: 0.05, spread: 0.01 };
const single = singleAccuracy(sets);
const banks = new Map<number, ForestBank>();

function bank(maxFeatures: number): ForestBank {
  const known = banks.get(maxFeatures);
  if (known !== undefined) {
    return known;
  }
  const made = forestBank(sets, { trees: TREES, maxFeatures }, SEEDS);
  banks.set(maxFeatures, made);
  return made;
}

const SWEEP_TIMEOUT_MS = 60_000;

describe('bootstrap', () => {
  it('draws as many rows as there are, about a third of them never', () => {
    const counts = bootstrap(3000, seeded(1));
    expect(counts.reduce((sum, c) => sum + c, 0)).toBe(3000);
    const left = counts.filter((c) => c === 0).length / 3000;
    expect(left).toBeGreaterThan(0.33);
    expect(left).toBeLessThan(0.4);
  });
});

describe('statistics', () => {
  it('takes the mean and the population standard deviation', () => {
    expect(meanOf([1, 3])).toBe(2);
    expect(spreadOf([1, 3])).toBe(1);
    expect(meanOf([])).toBe(0);
  });
});

/** Sweeps the shipped controls by training real models; slow under coverage instrumentation. */
describe('the shipped forest', { timeout: SWEEP_TIMEOUT_MS }, () => {
  it('scores one full-depth tree at 85.5% on the test set', () => {
    expect(single).toBeCloseTo(0.855);
    const tree = fullTree(sets.train);
    expect(accuracyOf((x) => probability(tree, x), sets.train)).toBe(1);
  });

  it('is the same for the same seeds, and averages the trees it holds', () => {
    const b = bank(2);
    expect(forestBank(sets, { trees: 3, maxFeatures: 2 }, SEEDS).accuracy[4]).toEqual(b.accuracy[4]?.slice(0, 3));
    const x = sets.test[0]?.x ?? [];
    const first = b.trees[0];
    expect(first).toBeDefined();
    if (first !== undefined) {
      expect(forestProbability(b.trees, 1, x)).toBe(probability(first, x));
    }
    expect(b.trees).toHaveLength(TREES);
    expect(b.accuracy).toHaveLength(SEEDS.length);
  });

  it('does not meet the goal with a single tree, at any max_features', () => {
    for (const mf of [1, 2, 3, 4, 5]) {
      expect(forestReport(bank(mf), 1, single, GOAL).reached).toBe(false);
    }
  });

  it('does not meet the goal at the initial setting: 1 tree with all 5 features', () => {
    const r = forestReport(bank(5), 1, single, GOAL);
    expect(r.spread).toBeGreaterThan(GOAL.spread);
  });

  it('never beats the single tree by 5 points with all 5 features per split, however many trees', () => {
    for (let n = 1; n <= TREES; n += 1) {
      expect(forestReport(bank(5), n, single, GOAL).mean).toBeLessThan(single + GOAL.margin);
    }
  });

  it('meets the goal with 50 trees and 2 features per split', () => {
    const r = forestReport(bank(2), 50, single, GOAL);
    expect(r.mean).toBeCloseTo(0.9315, 4);
    expect(r.spread).toBeLessThan(0.008);
    expect(r.reached).toBe(true);
  });

  it('stays met with 2 features per split from 25 trees up to the cap', () => {
    for (let n = 25; n <= TREES; n += 1) {
      expect(forestReport(bank(2), n, single, GOAL).reached).toBe(true);
    }
  });

  it('gains little past 50 trees: the curve flattens', () => {
    const curve = meanCurve(bank(2));
    expect(curve).toHaveLength(TREES);
    expect((curve[9] ?? 0) - (curve[0] ?? 0)).toBeGreaterThan(0.05);
    expect(Math.abs((curve[99] ?? 0) - (curve[49] ?? 0))).toBeLessThan(0.01);
  });

  it('reports out-of-bag accuracy close to the test accuracy', () => {
    const r = forestReport(bank(2), 100, single, GOAL);
    expect(Math.abs(r.oob - r.mean)).toBeLessThan(0.05);
  });
});

describe('edge cases', () => {
  it('handles an empty forest and an empty seed list', () => {
    const empty = forestBank(sets, { trees: 2, maxFeatures: 2 }, []);
    expect(empty.trees).toEqual([]);
    expect(meanCurve(empty)).toEqual([]);
    expect(forestProbability([], 3, [1, 2])).toBe(0);
    expect(forestReport(empty, 1, single, GOAL)).toMatchObject({ mean: 0, spread: 0, oob: 0 });
  });

  it('scores 0 without a test set, and 0 out of bag when every training row is drawn', () => {
    const lone = forestBank({ train: [{ x: [1, 2], label: 1 }], test: [] }, { trees: 2, maxFeatures: 1 }, [1]);
    expect(lone.accuracy).toEqual([[0, 0]]);
    expect(lone.oob).toEqual([0, 0]);
    expect(forestProbability(lone.trees, 2, [1, 2])).toBe(1);
    expect(forestReport(lone, 5, 0.5, GOAL)).toMatchObject({ mean: 0, oob: 0 });
  });
});
