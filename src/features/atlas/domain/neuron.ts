import { sigmoid } from './scored';

export type Gate = 'and' | 'or' | 'xor';
export type Bit = 0 | 1;

export const GATES: readonly Gate[] = ['and', 'or', 'xor'];

/** The gates the goal asks for; XOR is there to show what one neuron cannot do. */
export const GOAL_GATES: readonly Gate[] = ['and', 'or'];

/** The four inputs of a two-input truth table, in reading order. */
export const INPUTS: readonly (readonly [Bit, Bit])[] = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
];

const TABLES: Readonly<Record<Gate, (a: Bit, b: Bit) => Bit>> = {
  and: (a, b) => (a === 1 && b === 1 ? 1 : 0),
  or: (a, b) => (a === 1 || b === 1 ? 1 : 0),
  xor: (a, b) => (a === b ? 0 : 1),
};

export function target(gate: Gate, x: readonly [Bit, Bit]): Bit {
  return TABLES[gate](x[0], x[1]);
}

export interface Weights {
  readonly w1: number;
  readonly w2: number;
  readonly b: number;
}

export interface PointResult {
  readonly x: readonly [Bit, Bit];
  readonly target: Bit;
  /** The weighted sum w₁x₁ + w₂x₂ + b. */
  readonly z: number;
  /** σ(z), read as the neuron's confidence that the output is 1. */
  readonly output: number;
  readonly right: boolean;
}

const CLIP = 1e-15;

/** Binary cross-entropy of one prediction, with the output clipped away from 0 and 1. */
export function logLoss(y: Bit, p: number): number {
  const q = Math.min(Math.max(p, CLIP), 1 - CLIP);
  return y === 1 ? -Math.log(q) : -Math.log(1 - q);
}

export interface NeuronReport {
  readonly points: readonly PointResult[];
  readonly correct: number;
  /** The mean log loss over the four points. */
  readonly loss: number;
  /** All four right and the mean log loss below the limit. */
  readonly solved: boolean;
}

/** One sigmoid neuron on the gate's truth table; an output of 0.5 or more counts as 1. */
export function neuronReport(gate: Gate, w: Weights, maxLoss: number): NeuronReport {
  const points = INPUTS.map((x) => {
    const z = w.w1 * x[0] + w.w2 * x[1] + w.b;
    const output = sigmoid(z);
    const t = target(gate, x);
    return { x, target: t, z, output, right: (output >= 0.5 ? 1 : 0) === t };
  });
  const correct = points.filter((p) => p.right).length;
  const loss = points.reduce((s, p) => s + logLoss(p.target, p.output), 0) / points.length;
  return { points, correct, loss, solved: correct === points.length && loss < maxLoss };
}

/** The gates solved so far, each with the log loss it was solved at. */
export type Solved = Readonly<Partial<Record<Gate, number>>>;

/** Records the current gate when it is solved and counts toward the goal; otherwise returns the record unchanged. */
export function record(solved: Solved, gate: Gate, report: NeuronReport): Solved {
  if (!report.solved || !GOAL_GATES.includes(gate)) {
    return solved;
  }
  return { ...solved, [gate]: report.loss };
}

export function allSolved(solved: Solved): boolean {
  return GOAL_GATES.every((g) => solved[g] !== undefined);
}

export interface WeightRange {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

/** Every value a slider can take, from min to max in steps. */
export function stops(range: WeightRange): number[] {
  const count = Math.round((range.max - range.min) / range.step);
  return Array.from({ length: count + 1 }, (_, i) => Number((range.min + i * range.step).toFixed(10)));
}

/** The report of every setting the sliders can reach on a gate; `bias` narrows the bias values tried. */
export function everySetting(gate: Gate, range: WeightRange, bias: readonly number[] = stops(range)): NeuronReport[] {
  const values = stops(range);
  const out: NeuronReport[] = [];
  for (const w1 of values) {
    for (const w2 of values) {
      for (const b of bias) {
        out.push(neuronReport(gate, { w1, w2, b }, Infinity));
      }
    }
  }
  return out;
}

export type Segment = readonly [readonly [number, number], readonly [number, number]];

/** Two points on the decision line w₁x₁ + w₂x₂ + b = 0 spanning the box, or null when both weights are 0. */
export function decisionLine(
  w: Weights,
  box: { readonly x: readonly [number, number]; readonly y: readonly [number, number] },
): Segment | null {
  if (w.w1 === 0 && w.w2 === 0) {
    return null;
  }
  if (Math.abs(w.w2) >= Math.abs(w.w1)) {
    const at = (x: number) => [x, -(w.w1 * x + w.b) / w.w2] as const;
    return [at(box.x[0]), at(box.x[1])];
  }
  const at = (y: number) => [-(w.w2 * y + w.b) / w.w1, y] as const;
  return [at(box.y[0]), at(box.y[1])];
}
