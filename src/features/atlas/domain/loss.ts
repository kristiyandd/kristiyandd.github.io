import { leastAbsolute, leastSquares, mae, mse, predict, residuals, type Line, type Point } from './regression';

export type LossKind = 'mse' | 'mae' | 'huber';

export const LOSSES: readonly LossKind[] = ['mse', 'mae', 'huber'];

/** Huber loss of one residual: squared (halved) within δ, linear beyond it, so far misses pull with a capped force. */
export function huber(r: number, delta: number): number {
  const a = Math.abs(r);
  return a <= delta ? 0.5 * r * r : delta * (a - 0.5 * delta);
}

export function meanHuber(points: readonly Point[], line: Line, delta: number): number {
  const rs = residuals(points, line);
  return rs.length === 0 ? 0 : rs.reduce((s, r) => s + huber(r, delta), 0) / rs.length;
}

const HUBER_ITERATIONS = 60;

/**
 * Minimises the Huber loss by iteratively reweighted least squares: a point within δ of the line weighs 1, a point
 * farther out weighs δ / |residual|.
 */
export function leastHuber(points: readonly Point[], delta: number): Line {
  let line = leastSquares(points);
  for (let i = 0; i < HUBER_ITERATIONS; i += 1) {
    const weights = residuals(points, line).map((r) => (Math.abs(r) <= delta ? 1 : delta / Math.abs(r)));
    line = leastSquares(points, weights);
  }
  return line;
}

export function fitWith(points: readonly Point[], kind: LossKind, delta: number): Line {
  if (kind === 'mae') {
    return leastAbsolute(points);
  }
  return kind === 'huber' ? leastHuber(points, delta) : leastSquares(points);
}

export function lossOf(points: readonly Point[], line: Line, kind: LossKind, delta: number): number {
  if (kind === 'mae') {
    return mae(points, line);
  }
  return kind === 'huber' ? meanHuber(points, line, delta) : mse(points, line);
}

export interface LossSetting {
  readonly kind: LossKind;
  readonly delta: number;
  /** How far the outlier sits above (+) or below (−) the true line. */
  readonly offset: number;
}

export interface LossGoal {
  /** The outlier must be at least this far off the true line. */
  readonly minOffset: number;
  /** Largest allowed |fitted slope − true slope| / |true slope|. */
  readonly tolerance: number;
}

export interface LossReport {
  readonly points: readonly Point[];
  readonly outlier: Point;
  readonly line: Line;
  readonly loss: number;
  /** (fitted slope − true slope) / true slope. */
  readonly slopeError: number;
  readonly far: boolean;
  readonly reached: boolean;
}

/** The clean points, the line they were drawn round, and the x where the outlier sits. */
export interface LossScene {
  readonly clean: readonly Point[];
  readonly truth: Line;
  readonly outlierX: number;
}

/** Refits the line under the chosen loss with the outlier placed `offset` off the true line. */
export function lossReport({ clean, truth, outlierX }: LossScene, setting: LossSetting, goal: LossGoal): LossReport {
  const outlier: Point = [outlierX, predict(truth, outlierX) + setting.offset];
  const points = [...clean, outlier];
  const line = fitWith(points, setting.kind, setting.delta);
  const slopeError = truth.slope === 0 ? 0 : (line.slope - truth.slope) / Math.abs(truth.slope);
  const far = Math.abs(setting.offset) >= goal.minOffset;
  return {
    points,
    outlier,
    line,
    loss: lossOf(points, line, setting.kind, setting.delta),
    slopeError,
    far,
    reached: far && Math.abs(slopeError) <= goal.tolerance,
  };
}
