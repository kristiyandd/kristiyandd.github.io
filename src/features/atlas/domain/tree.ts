import type { Random } from '@shared/lib/random';
import { at } from './checked';

/** A sample with its features, of which the first two carry the class, and its class, 0 or 1. */
export interface Sample {
  readonly x: readonly number[];
  readonly label: 0 | 1;
}

export interface FieldSpec {
  readonly train: number;
  readonly validation: number;
  /** Side of the square every feature is drawn from, uniformly. */
  readonly size: number;
  /** Class 1 lies inside a circle of this radius around the centre of the first two features. */
  readonly radius: number;
  /** Share of labels flipped at random: noise that no model can learn. */
  readonly flip: number;
  /** Extra features, drawn the same way, that carry no class information. */
  readonly extra: number;
}

function draw(spec: FieldSpec, count: number, random: Random): Sample[] {
  const centre = spec.size / 2;
  return Array.from({ length: count }, () => {
    const x = Array.from({ length: 2 + spec.extra }, () => spec.size * random());
    const [a = 0, b = 0] = x;
    const inside = (a - centre) ** 2 + (b - centre) ** 2 < spec.radius ** 2;
    const flipped = random() < spec.flip;
    return { x, label: inside !== flipped ? 1 : 0 };
  });
}

/** A training set and a held-out set drawn from the same process. */
export function fieldData(spec: FieldSpec, random: Random): { train: Sample[]; validation: Sample[] } {
  return { train: draw(spec, spec.train, random), validation: draw(spec, spec.validation, random) };
}

/** A leaf holds the share of class 1 among its training samples; a split sends `x[feature] <= at` to the left. */
export type TreeNode =
  | { readonly kind: 'leaf'; readonly p: number }
  | {
      readonly kind: 'split';
      readonly feature: number;
      readonly at: number;
      readonly left: TreeNode;
      readonly right: TreeNode;
    };

export interface Growth {
  readonly maxDepth: number;
  readonly minLeaf: number;
  /** Features drawn at random at each split, as in a random forest; all of them when absent. */
  readonly maxFeatures?: number;
  readonly random?: Random;
}

interface Split {
  readonly feature: number;
  readonly at: number;
  /** Sum over both children of size times Gini impurity: lower is better. */
  readonly score: number;
}

/** Gini impurity of a two-class node, Σ p_k(1 − p_k), with p the share of class 1. */
export function gini(p: number): number {
  return 2 * p * (1 - p);
}

/** The training set as columns, one per feature, and for every feature its rows sorted by that feature. */
interface Prepared {
  readonly columns: readonly Float64Array[];
  readonly labels: Uint8Array;
  readonly sorted: readonly Int32Array[];
}

/** Reads a typed array where the index is known to be in range: a local reader, as the tree's loops are hot. */
function read(values: ArrayLike<number>, i: number): number {
  return values[i] ?? 0;
}

const preparedSets = new WeakMap<readonly Sample[], Prepared>();

function prepare(samples: readonly Sample[]): Prepared {
  const known = preparedSets.get(samples);
  if (known !== undefined) {
    return known;
  }
  const width = samples[0]?.x.length ?? 0;
  const columns = Array.from({ length: width }, (_, f) => new Float64Array(samples.map((s) => at(s.x, f))));
  const labels = new Uint8Array(samples.map((s) => s.label));
  const sorted = columns.map((c) => new Int32Array(samples.map((_, i) => i).sort((a, b) => read(c, a) - read(c, b))));
  const made = { columns, labels, sorted };
  preparedSets.set(samples, made);
  return made;
}

/** One tree's view of the training set: how often each row was drawn, and scratch space for partitioning. */
interface Table extends Prepared {
  readonly weights: Float64Array;
  readonly left: Uint8Array;
  readonly growth: Growth;
}

interface Node {
  /** Total weight, which counts a row drawn twice as two samples. */
  readonly n: number;
  /** Weight of class 1. */
  readonly ones: number;
}

function weigh(table: Table, list: Int32Array): Node {
  let n = 0;
  let ones = 0;
  for (const i of list) {
    const w = read(table.weights, i);
    n += w;
    ones += w * read(table.labels, i);
  }
  return { n, ones };
}

/** Size times Gini impurity, summed over the two children, when `left` of the `nl` samples on the left are class 1. */
function childScore(node: Node, nl: number, left: number): number {
  const nr = node.n - nl;
  return nl * gini(left / nl) + nr * gini((node.ones - left) / nr);
}

function bestOn(table: Table, list: Int32Array, f: number, node: Node): Split | null {
  const column = at(table.columns, f);
  const { minLeaf } = table.growth;
  let nl = 0;
  let left = 0;
  let best: Split | null = null;
  for (let k = 0; k < list.length - 1; k += 1) {
    const i = read(list, k);
    nl += read(table.weights, i);
    left += read(table.weights, i) * read(table.labels, i);
    const v = read(column, i);
    const next = read(column, read(list, k + 1));
    const valid = v !== next && nl >= minLeaf && node.n - nl >= minLeaf;
    const score = valid ? childScore(node, nl, left) : Infinity;
    if (score < (best?.score ?? Infinity)) {
      best = { feature: f, at: (v + next) / 2, score };
    }
  }
  return best;
}

/** The features in the order they are tried: shuffled, as a forest draws them, or in order for a plain tree. */
function order(count: number, growth: Growth): number[] {
  const all = Array.from({ length: count }, (_, i) => i);
  if ((growth.maxFeatures ?? count) >= count || growth.random === undefined) {
    return all;
  }
  for (let i = 0; i < count - 1; i += 1) {
    const j = i + Math.floor(growth.random() * (count - i));
    const swapped = at(all, i);
    all[i] = at(all, j);
    all[j] = swapped;
  }
  return all;
}

/**
 * The best split over the first `maxFeatures` features in the order; like scikit-learn, it looks at further
 * features only while none of those tried allows a valid split.
 */
function bestSplit(table: Table, lists: readonly Int32Array[], node: Node): Split | null {
  const take = table.growth.maxFeatures ?? lists.length;
  let best: Split | null = null;
  let tried = 0;
  for (const f of order(lists.length, table.growth)) {
    if (tried >= take && best !== null) {
      break;
    }
    const split = bestOn(table, at(lists, f), f, node);
    if (split !== null && (best === null || split.score < best.score)) {
      best = split;
    }
    tried += 1;
  }
  return best;
}

/** Keeps the entries of `list` whose `mark` is `keep`, in order. */
function pick(list: Int32Array, mark: Uint8Array, keep: number, count: number): Int32Array {
  const out = new Int32Array(count);
  let a = 0;
  for (const i of list) {
    if (mark[i] === keep) {
      out[a] = i;
      a += 1;
    }
  }
  return out;
}

/** Splits every sorted list into its left and right part, keeping each part sorted. */
function partition(table: Table, lists: readonly Int32Array[], split: Split): [Int32Array[], Int32Array[]] {
  const column = at(table.columns, split.feature);
  let count = 0;
  for (const i of at(lists, 0)) {
    const goes = read(column, i) <= split.at ? 1 : 0;
    table.left[i] = goes;
    count += goes;
  }
  return [
    lists.map((list) => pick(list, table.left, 1, count)),
    lists.map((list) => pick(list, table.left, 0, list.length - count)),
  ];
}

function grow(table: Table, lists: readonly Int32Array[], depth: number): TreeNode {
  const node = weigh(table, lists[0] ?? new Int32Array());
  const p = node.n === 0 ? 0 : node.ones / node.n;
  const { maxDepth, minLeaf } = table.growth;
  if (depth >= maxDepth || p === 0 || p === 1 || node.n < 2 * minLeaf) {
    return { kind: 'leaf', p };
  }
  const split = bestSplit(table, lists, node);
  if (split === null) {
    return { kind: 'leaf', p };
  }
  const [lefts, rights] = partition(table, lists, split);
  return {
    kind: 'split',
    feature: split.feature,
    at: split.at,
    left: grow(table, lefts, depth + 1),
    right: grow(table, rights, depth + 1),
  };
}

/**
 * CART for two classes: each node takes the split with the lowest weighted Gini impurity, as long as both children
 * keep `minLeaf` samples, until it is pure or `maxDepth` deep. `weights` counts how often each row was drawn; a row
 * with weight 0 is left out, as scikit-learn does with a bootstrap sample.
 */
export function growTree(samples: readonly Sample[], growth: Growth, weights?: readonly number[]): TreeNode {
  const prepared = prepare(samples);
  const table: Table = {
    ...prepared,
    weights: new Float64Array(weights ?? samples.map(() => 1)),
    left: new Uint8Array(samples.length),
    growth,
  };
  const drawn = new Uint8Array(samples.length);
  table.weights.forEach((w, i) => {
    drawn[i] = w > 0 ? 1 : 0;
  });
  const kept = drawn.reduce((sum, d) => sum + d, 0);
  const lists = prepared.sorted.map((list) => pick(list, drawn, 1, kept));
  return grow(table, lists, 0);
}

/** The share of class 1 in the leaf the point falls into. */
export function probability(node: TreeNode, x: readonly number[]): number {
  let at = node;
  while (at.kind === 'split') {
    at = (x[at.feature] ?? 0) <= at.at ? at.left : at.right;
  }
  return at.p;
}

/** Class 1 only on a clear majority; a tie goes to class 0, like taking the first class with the highest share. */
export function decide(p: number): 0 | 1 {
  return p > 0.5 ? 1 : 0;
}

export function accuracyOf(predict: (x: readonly number[]) => number, samples: readonly Sample[]): number {
  if (samples.length === 0) {
    return 0;
  }
  return samples.filter((s) => decide(predict(s.x)) === s.label).length / samples.length;
}

export function leaves(node: TreeNode): number {
  return node.kind === 'leaf' ? 1 : leaves(node.left) + leaves(node.right);
}

export function depthOf(node: TreeNode): number {
  return node.kind === 'leaf' ? 0 : 1 + Math.max(depthOf(node.left), depthOf(node.right));
}

export interface Cell {
  readonly x: number;
  readonly y: number;
  readonly label: 0 | 1;
}

export interface Box {
  readonly x: readonly [number, number];
  readonly y: readonly [number, number];
}

/** The predicted class at the centre of each cell of a grid over the first two features; `rest` fills the others. */
export function regionGrid(
  predict: (x: readonly number[]) => number,
  box: Box,
  size: { readonly columns: number; readonly rows: number },
  rest: readonly number[] = [],
): Cell[] {
  const step = [(box.x[1] - box.x[0]) / size.columns, (box.y[1] - box.y[0]) / size.rows] as const;
  return Array.from({ length: size.rows * size.columns }, (_, k) => {
    const x = box.x[0] + step[0] * (k % size.columns);
    const y = box.y[0] + step[1] * Math.floor(k / size.columns);
    return { x, y, label: decide(predict([x + step[0] / 2, y + step[1] / 2, ...rest])) };
  });
}

export interface TreeSetting {
  readonly depth: number;
  readonly minLeaf: number;
}

export interface TreeGoal {
  readonly accuracy: number;
  /** The largest train − validation accuracy gap allowed, as a share. */
  readonly gap: number;
}

export interface TreeReport {
  readonly tree: TreeNode;
  readonly train: number;
  readonly validation: number;
  readonly gap: number;
  readonly leaves: number;
  readonly reached: boolean;
}

export function treeReport(
  sets: { readonly train: readonly Sample[]; readonly validation: readonly Sample[] },
  setting: TreeSetting,
  goal: TreeGoal,
): TreeReport {
  const tree = growTree(sets.train, { maxDepth: setting.depth, minLeaf: setting.minLeaf });
  const predict = (x: readonly number[]) => probability(tree, x);
  const train = accuracyOf(predict, sets.train);
  const validation = accuracyOf(predict, sets.validation);
  const gap = train - validation;
  return {
    tree,
    train,
    validation,
    gap,
    leaves: leaves(tree),
    reached: validation >= goal.accuracy - 1e-9 && gap <= goal.gap + 1e-9,
  };
}
