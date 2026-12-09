import { describe, expect, it } from 'vitest';
import { seeded } from '@shared/lib/random';
import {
  accuracyOf,
  decide,
  depthOf,
  fieldData,
  gini,
  growTree,
  leaves,
  probability,
  regionGrid,
  treeReport,
  type FieldSpec,
  type Sample,
} from './tree';

/** The numbers shipped in src/content/lab/atlas/tree.yaml. */
const shipped: FieldSpec = { train: 280, validation: 120, size: 10, radius: 3.2, flip: 0.06, extra: 0 };
const sets = fieldData(shipped, seeded(4));
const GOAL = { accuracy: 0.88, gap: 0.05 };
const DEPTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const LEAVES = Array.from({ length: 30 }, (_, i) => i + 1);

const line: Sample[] = [
  { x: [1, 0], label: 0 },
  { x: [2, 0], label: 0 },
  { x: [3, 0], label: 1 },
  { x: [4, 0], label: 1 },
];

describe('gini', () => {
  it('is 0 for a pure node and 0.5 for an even one', () => {
    expect(gini(0)).toBe(0);
    expect(gini(1)).toBe(0);
    expect(gini(0.5)).toBe(0.5);
  });
});

describe('growTree', () => {
  it('splits halfway between the two values that separate the classes', () => {
    const tree = growTree(line, { maxDepth: 5, minLeaf: 1 });
    expect(tree).toEqual({
      kind: 'split',
      feature: 0,
      at: 2.5,
      left: { kind: 'leaf', p: 0 },
      right: { kind: 'leaf', p: 1 },
    });
  });

  it('stays a leaf when no split leaves min_samples_leaf on both sides', () => {
    expect(growTree(line, { maxDepth: 5, minLeaf: 3 })).toEqual({ kind: 'leaf', p: 0.5 });
  });

  it('stays a leaf when the classes share the same features, so no threshold tells them apart', () => {
    const same: Sample[] = [
      { x: [1, 0], label: 0 },
      { x: [1, 0], label: 1 },
    ];
    expect(growTree(same, { maxDepth: 5, minLeaf: 1 })).toEqual({ kind: 'leaf', p: 0.5 });
  });

  it('gives an empty training set a single leaf with share 0', () => {
    expect(growTree([], { maxDepth: 5, minLeaf: 1 })).toEqual({ kind: 'leaf', p: 0 });
  });

  it('stops at max_depth', () => {
    expect(depthOf(growTree(sets.train, { maxDepth: 2, minLeaf: 1 }))).toBe(2);
  });

  it('counts repeated rows and leaves out rows drawn 0 times', () => {
    const tree = growTree(line, { maxDepth: 0, minLeaf: 1 }, [0, 3, 1, 0]);
    expect(tree).toEqual({ kind: 'leaf', p: 0.25 });
  });

  it('draws the features it tries from the random source when max_features is below their number', () => {
    const wide: Sample[] = line.map((s) => ({ x: [s.x[0] ?? 0, s.x[0] ?? 0, 0], label: s.label }));
    const a = growTree(wide, { maxDepth: 1, minLeaf: 1, maxFeatures: 1, random: seeded(1) });
    const b = growTree(wide, { maxDepth: 1, minLeaf: 1, maxFeatures: 1, random: seeded(1) });
    expect(a).toEqual(b);
    expect(a.kind).toBe('split');
  });
});

describe('predictions', () => {
  it('reads the leaf share and calls class 1 only on a clear majority', () => {
    const tree = growTree(line, { maxDepth: 5, minLeaf: 1 });
    expect(probability(tree, [3.5, 0])).toBe(1);
    expect(decide(0.5)).toBe(0);
    expect(decide(0.51)).toBe(1);
    expect(accuracyOf((x) => probability(tree, x), line)).toBe(1);
    expect(accuracyOf(() => 0, [])).toBe(0);
  });

  it('reads a feature the point lacks as 0, as regionGrid does when rest is left out', () => {
    const tree = growTree(
      [
        { x: [0, -1], label: 0 },
        { x: [0, 1], label: 1 },
      ],
      { maxDepth: 1, minLeaf: 1 },
    );
    expect(tree).toMatchObject({ kind: 'split', feature: 1, at: 0 });
    expect(probability(tree, [5])).toBe(0);
  });
});

describe('the shipped dataset', () => {
  it('is the same for the same seed', () => {
    expect(fieldData(shipped, seeded(4))).toEqual(sets);
    expect(sets.train.length + sets.validation.length).toBe(400);
  });

  it('does not meet the goal at the initial settings, the fully grown tree: depth 12, leaf 1', () => {
    const r = treeReport(sets, { depth: 12, minLeaf: 1 }, GOAL);
    expect(r.train).toBe(1);
    expect(r.validation).toBeCloseTo(0.825);
    expect(r.gap).toBeGreaterThan(0.15);
    expect(r.reached).toBe(false);
  });

  it('meets the goal with depth 5 and at least 10 samples per leaf', () => {
    const r = treeReport(sets, { depth: 5, minLeaf: 10 }, GOAL);
    expect(r.validation).toBeCloseTo(0.9);
    expect(r.train).toBeCloseTo(0.932, 3);
    expect(r.leaves).toBe(13);
    expect(r.reached).toBe(true);
  });

  it('never meets it with one sample per leaf, whatever the depth, nor at depth 3 or less', () => {
    for (const depth of DEPTHS) {
      expect(treeReport(sets, { depth, minLeaf: 1 }, GOAL).reached).toBe(false);
    }
    for (const minLeaf of LEAVES) {
      for (const depth of [1, 2, 3]) {
        expect(treeReport(sets, { depth, minLeaf }, GOAL).reached).toBe(false);
      }
    }
  });

  it('meets it on a wide band of settings, not one lucky value', () => {
    let wins = 0;
    for (const depth of DEPTHS) {
      for (const minLeaf of LEAVES) {
        wins += treeReport(sets, { depth, minLeaf }, GOAL).reached ? 1 : 0;
      }
    }
    expect(wins).toBeGreaterThan(100);
    for (const depth of [4, 5, 6, 8, 12]) {
      for (const minLeaf of [8, 10, 12, 15]) {
        expect(treeReport(sets, { depth, minLeaf }, GOAL).reached).toBe(true);
      }
    }
  });

  it('grows a deeper tree with more leaves as min_samples_leaf falls', () => {
    const full = treeReport(sets, { depth: 12, minLeaf: 1 }, GOAL);
    expect(leaves(full.tree)).toBe(full.leaves);
    expect(full.leaves).toBeGreaterThan(treeReport(sets, { depth: 12, minLeaf: 10 }, GOAL).leaves);
  });
});

describe('regionGrid', () => {
  it('has one cell per column and row, with class 1 in the middle of the circle', () => {
    const tree = growTree(sets.train, { maxDepth: 5, minLeaf: 10 });
    const cells = regionGrid((x) => probability(tree, x), { x: [0, 10], y: [0, 10] }, { columns: 5, rows: 5 });
    expect(cells).toHaveLength(25);
    expect(cells[12]?.label).toBe(1);
    expect(cells[0]?.label).toBe(0);
  });
});
