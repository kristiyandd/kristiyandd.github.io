import { seeded } from '@shared/lib/random';
import { gaussian } from './regression';

/** Steps kept for the chart and the goal; older ones are dropped. */
export const HISTORY = 200;

export type Mode = 'train' | 'eval';

export const MODES: readonly Mode[] = ['train', 'eval'];

export interface StreamSpec {
  readonly seed: number;
  readonly mean: number;
  readonly sd: number;
}

/** Batch number `index` of the stream: the same index and size always give the same values. */
export function batchAt(spec: StreamSpec, index: number, size: number): number[] {
  const random = seeded(spec.seed * 100003 + index);
  return Array.from({ length: size }, () => spec.mean + spec.sd * gaussian(random));
}

export interface BatchStats {
  readonly mean: number;
  /** Biased variance (divide by n): what training normalises with. */
  readonly biased: number;
  /** Unbiased variance (divide by n − 1): what the running variance stores. */
  readonly unbiased: number;
}

export function batchStats(values: readonly number[]): BatchStats {
  const n = values.length;
  const mean = values.reduce((sum, v) => sum + v, 0) / n;
  const squares = values.reduce((sum, v) => sum + (v - mean) ** 2, 0);
  return { mean, biased: squares / n, unbiased: n > 1 ? squares / (n - 1) : squares };
}

/** (x − mean) / √(variance + eps), with no affine scale or shift. */
export function normalise(x: number, mean: number, variance: number, eps: number): number {
  return (x - mean) / Math.sqrt(variance + eps);
}

export interface Settings {
  readonly batch: number;
  readonly momentum: number;
  readonly mode: Mode;
}

export interface Stepped {
  readonly mode: Mode;
  readonly stats: BatchStats;
  /** The fixed test input's output, normalised with this batch's statistics (train mode). */
  readonly trainOut: number;
  /** The same input normalised with the running statistics (eval mode). */
  readonly evalOut: number;
  /** The running mean after this step. */
  readonly runningMean: number;
}

export interface State {
  /** Batches drawn so far, in either mode. */
  readonly steps: number;
  readonly runningMean: number;
  readonly runningVar: number;
  readonly history: readonly Stepped[];
}

/** PyTorch's starting point: running mean 0 and running variance 1. */
export const START: State = { steps: 0, runningMean: 0, runningVar: 1, history: [] };

export interface Layer {
  readonly stream: StreamSpec;
  readonly input: number;
  readonly eps: number;
}

/**
 * Draws the next batch. In train mode the running statistics move as an exponential average,
 * new = (1 − momentum)·old + momentum·batch value, with the unbiased batch variance; in eval mode they stay put.
 */
export function step(layer: Layer, state: State, settings: Settings): State {
  const stats = batchStats(batchAt(layer.stream, state.steps, settings.batch));
  const m = settings.momentum;
  const train = settings.mode === 'train';
  const runningMean = train ? (1 - m) * state.runningMean + m * stats.mean : state.runningMean;
  const runningVar = train ? (1 - m) * state.runningVar + m * stats.unbiased : state.runningVar;
  const stepped: Stepped = {
    mode: settings.mode,
    stats,
    trainOut: normalise(layer.input, stats.mean, stats.biased, layer.eps),
    evalOut: normalise(layer.input, runningMean, runningVar, layer.eps),
    runningMean,
  };
  return { steps: state.steps + 1, runningMean, runningVar, history: [...state.history, stepped].slice(-HISTORY) };
}

export function steps(layer: Layer, state: State, settings: Settings, count: number): State {
  let next = state;
  for (let k = 0; k < count; k += 1) {
    next = step(layer, next, settings);
  }
  return next;
}

/** The eval-mode steps at the end of the history, newest last. */
export function evalRun(state: State): readonly Stepped[] {
  const lastTrain = state.history.map((s) => s.mode).lastIndexOf('train');
  return state.history.slice(lastTrain + 1);
}

export interface Goal {
  /** Allowed relative gap between the running mean and the stream's mean, e.g. 0.01. */
  readonly tolerance: number;
  /** Eval-mode batches in a row whose test outputs must all be identical. */
  readonly evalBatches: number;
}

export interface BatchnormReport {
  /** |running mean − μ| / μ. */
  readonly gap: number;
  readonly converged: boolean;
  readonly evalCount: number;
  /** Largest minus smallest eval output over the trailing eval run; 0 means identical. */
  readonly evalSpread: number;
  readonly steady: boolean;
  readonly reached: boolean;
}

export function batchnormReport(layer: Layer, state: State, goal: Goal): BatchnormReport {
  const gap = Math.abs(state.runningMean - layer.stream.mean) / Math.abs(layer.stream.mean);
  const converged = gap <= goal.tolerance;
  const run = evalRun(state).map((s) => s.evalOut);
  const evalSpread = run.length === 0 ? 0 : Math.max(...run) - Math.min(...run);
  const steady = run.length >= goal.evalBatches && evalSpread === 0;
  return { gap, converged, evalCount: run.length, evalSpread, steady, reached: converged && steady };
}

/** Eval outputs needed before calling them steady: one alone is compared with nothing. */
const COMPARED = 2;

export type Status = 'warming' | 'converged' | 'steady' | 'reached';

/** Which hint fits: still warming up, warm but not yet checked in eval, steady in eval but never warmed, or done. */
export function statusOf(report: BatchnormReport): Status {
  if (report.reached) {
    return 'reached';
  }
  if (report.converged) {
    return 'converged';
  }
  return report.evalCount >= COMPARED ? 'steady' : 'warming';
}
