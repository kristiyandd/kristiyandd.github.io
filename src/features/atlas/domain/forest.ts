import { seeded, type Random } from '@shared/lib/random';
import { at } from './checked';
import { accuracyOf, decide, growTree, probability, type Sample, type TreeNode } from './tree';

/** How often each row is drawn when drawing as many rows as there are, with replacement; 0 means out of bag. */
export function bootstrap(count: number, random: Random): number[] {
  const drawn = Array.from({ length: count }, () => 0);
  for (let k = 0; k < count; k += 1) {
    const i = Math.floor(random() * count);
    drawn[i] = at(drawn, i) + 1;
  }
  return drawn;
}

/** One fully grown tree on all rows and all features: the single model the forest has to beat. */
export function fullTree(train: readonly Sample[]): TreeNode {
  return growTree(train, { maxDepth: Infinity, minLeaf: 1 });
}

/** The forest's probability: the mean of its first `count` trees' probabilities, as scikit-learn averages them. */
export function forestProbability(trees: readonly TreeNode[], count: number, x: readonly number[]): number {
  const used = trees.slice(0, Math.max(count, 0));
  const sum = used.reduce((total, tree) => total + probability(tree, x), 0);
  return used.length === 0 ? 0 : sum / used.length;
}

export interface ForestSets {
  readonly train: readonly Sample[];
  readonly test: readonly Sample[];
}

interface Grown {
  readonly trees: TreeNode[];
  /** accuracy[n − 1]: test accuracy of the forest made of the first n trees. */
  readonly accuracy: number[];
  /** oob[n − 1]: out-of-bag accuracy of the first n trees, over the samples left out by at least one of them. */
  readonly oob: number[];
}

function accuracyOfSums(sums: readonly number[], count: number, samples: readonly Sample[]): number {
  let right = 0;
  samples.forEach((s, i) => {
    right += decide(at(sums, i) / count) === s.label ? 1 : 0;
  });
  return samples.length === 0 ? 0 : right / samples.length;
}

function oobAccuracy(sums: readonly number[], counts: readonly number[], train: readonly Sample[]): number {
  let right = 0;
  let seen = 0;
  train.forEach((s, i) => {
    const c = at(counts, i);
    if (c > 0) {
      seen += 1;
      right += decide(at(sums, i) / c) === s.label ? 1 : 0;
    }
  });
  return seen === 0 ? 0 : right / seen;
}

/** Grows `trees` trees one after another from one seed, scoring the forest of the first n after each. */
function growForest(sets: ForestSets, setting: { trees: number; maxFeatures: number }, seed: number): Grown {
  const random = seeded(seed);
  const { train, test } = sets;
  const testSums = test.map(() => 0);
  const oobSums = train.map(() => 0);
  const oobCounts = train.map(() => 0);
  const grown: Grown = { trees: [], accuracy: [], oob: [] };
  for (let n = 1; n <= setting.trees; n += 1) {
    const drawn = bootstrap(train.length, random);
    const tree = growTree(train, { maxDepth: Infinity, minLeaf: 1, maxFeatures: setting.maxFeatures, random }, drawn);
    grown.trees.push(tree);
    test.forEach((s, i) => {
      testSums[i] = at(testSums, i) + probability(tree, s.x);
    });
    train.forEach((s, i) => {
      if (drawn[i] === 0) {
        oobSums[i] = at(oobSums, i) + probability(tree, s.x);
        oobCounts[i] = at(oobCounts, i) + 1;
      }
    });
    grown.accuracy.push(accuracyOfSums(testSums, n, test));
    grown.oob.push(oobAccuracy(oobSums, oobCounts, train));
  }
  return grown;
}

/** Every forest size for one max_features, grown from each seed: its numbers are read off, never regrown. */
export interface ForestBank {
  readonly maxFeatures: number;
  /** The first seed's trees, to draw its boundary. */
  readonly trees: readonly TreeNode[];
  /** accuracy[seed][n − 1]: test accuracy of the first n trees grown from that seed. */
  readonly accuracy: readonly (readonly number[])[];
  /** The first seed's out-of-bag accuracy by forest size. */
  readonly oob: readonly number[];
}

export function forestBank(
  sets: ForestSets,
  setting: { readonly trees: number; readonly maxFeatures: number },
  seeds: readonly number[],
): ForestBank {
  const grown = seeds.map((seed) => growForest(sets, setting, seed));
  return {
    maxFeatures: setting.maxFeatures,
    trees: grown[0]?.trees ?? [],
    accuracy: grown.map((g) => g.accuracy),
    oob: grown[0]?.oob ?? [],
  };
}

export function meanOf(values: readonly number[]): number {
  return values.length === 0 ? 0 : values.reduce((sum, v) => sum + v, 0) / values.length;
}

/** The population standard deviation: how far the reseeded results sit from their mean. */
export function spreadOf(values: readonly number[]): number {
  const mean = meanOf(values);
  return Math.sqrt(meanOf(values.map((v) => (v - mean) ** 2)));
}

export interface ForestGoal {
  /** How far the mean test accuracy must beat the single full-depth tree, as a share. */
  readonly margin: number;
  /** The largest standard deviation of test accuracy over the reseeds, as a share. */
  readonly spread: number;
}

export interface ForestReport {
  readonly mean: number;
  readonly spread: number;
  readonly oob: number;
  readonly single: number;
  readonly reached: boolean;
}

/** The forest of the first `trees` trees, measured over every seed against one full-depth tree. */
export function forestReport(bank: ForestBank, trees: number, single: number, goal: ForestGoal): ForestReport {
  const size = Math.max(0, trees - 1);
  const scores = bank.accuracy.map((a) => a[size] ?? 0);
  const mean = meanOf(scores);
  const spread = spreadOf(scores);
  return {
    mean,
    spread,
    oob: bank.oob[size] ?? 0,
    single,
    reached: mean >= single + goal.margin - 1e-9 && spread <= goal.spread + 1e-9,
  };
}

/** Test accuracy of one full-depth tree grown on all training rows. */
export function singleAccuracy(sets: ForestSets): number {
  const tree = fullTree(sets.train);
  return accuracyOf((x) => probability(tree, x), sets.test);
}

/** Mean test accuracy over the seeds for every forest size: the curve that flattens as trees are added. */
export function meanCurve(bank: ForestBank): number[] {
  const sizes = bank.accuracy[0]?.length ?? 0;
  return Array.from({ length: sizes }, (_, n) => meanOf(bank.accuracy.map((a) => at(a, n))));
}
