import type { Random } from '@shared/lib/random';

export type Point = readonly [number, number];

export interface Line {
  readonly slope: number;
  readonly intercept: number;
}

export function predict(line: Line, x: number): number {
  return line.slope * x + line.intercept;
}

function mean(values: readonly number[]): number {
  return values.length === 0 ? 0 : values.reduce((sum, v) => sum + v, 0) / values.length;
}

/** Ordinary least squares: the line with the smallest sum of squared vertical distances to the points. */
export function leastSquares(points: readonly Point[], weights?: readonly number[]): Line {
  const w = weights ?? points.map(() => 1);
  const total = w.reduce((sum, v) => sum + v, 0);
  const mx = points.reduce((sum, [x], i) => sum + (w[i] ?? 0) * x, 0) / total;
  const my = points.reduce((sum, [, y], i) => sum + (w[i] ?? 0) * y, 0) / total;
  let sxx = 0;
  let sxy = 0;
  points.forEach(([x, y], i) => {
    sxx += (w[i] ?? 0) * (x - mx) ** 2;
    sxy += (w[i] ?? 0) * (x - mx) * (y - my);
  });
  const slope = sxx === 0 ? 0 : sxy / sxx;
  return { slope, intercept: my - slope * mx };
}

export function residuals(points: readonly Point[], line: Line): number[] {
  return points.map(([x, y]) => y - predict(line, x));
}

/** Mean squared error: large misses count far more than small ones. */
export function mse(points: readonly Point[], line: Line): number {
  return mean(residuals(points, line).map((r) => r * r));
}

/** Mean absolute error: every unit of miss counts the same, so one far point pulls less. */
export function mae(points: readonly Point[], line: Line): number {
  return mean(residuals(points, line).map(Math.abs));
}

/** Share of the variance in y the line explains: 1 is perfect, 0 is no better than the mean, below 0 is worse. */
export function rSquared(points: readonly Point[], line: Line): number {
  const my = mean(points.map(([, y]) => y));
  const total = points.reduce((sum, [, y]) => sum + (y - my) ** 2, 0);
  const left = residuals(points, line).reduce((sum, r) => sum + r * r, 0);
  return total === 0 ? 0 : 1 - left / total;
}

const LAD_ITERATIONS = 60;
const LAD_FLOOR = 1e-6;

/** Least absolute deviations, by iteratively reweighted least squares: each point weighs 1 / |its residual|. */
export function leastAbsolute(points: readonly Point[]): Line {
  let line = leastSquares(points);
  for (let i = 0; i < LAD_ITERATIONS; i += 1) {
    const weights = residuals(points, line).map((r) => 1 / Math.max(Math.abs(r), LAD_FLOOR));
    line = leastSquares(points, weights);
  }
  return line;
}

/** A standard normal draw from two uniform ones (Box-Muller). */
export function gaussian(random: Random): number {
  const u = Math.max(random(), Number.EPSILON);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * random());
}

export interface ScatterSpec {
  readonly count: number;
  readonly truth: Line;
  readonly noise: number;
  readonly xMin: number;
  readonly xMax: number;
}

/** Points scattered round a true line with normal noise, spread evenly along x so no stretch is empty. */
export function scatter(spec: ScatterSpec, random: Random): Point[] {
  const step = (spec.xMax - spec.xMin) / spec.count;
  return Array.from({ length: spec.count }, (_, i) => {
    const x = spec.xMin + step * (i + random());
    return [x, predict(spec.truth, x) + spec.noise * gaussian(random)] as const;
  });
}

/** A hand-placed line is close enough when its MSE is within `tolerance` (a share) of the least-squares MSE. */
export function closeToBest(points: readonly Point[], hand: Line, tolerance: number): boolean {
  return mse(points, hand) <= mse(points, leastSquares(points)) * (1 + tolerance);
}

export interface RegressionReport {
  readonly points: readonly Point[];
  readonly best: Line;
  /** The least-absolute fit, only while the outlier is in. */
  readonly robust: Line | null;
  /** The least-squares fit without the outlier, to show how far the outlier moved it. */
  readonly clean: Line;
  readonly yours: number;
  readonly bestMse: number;
  readonly r2: number;
  readonly close: boolean;
}

/** Everything the exercise shows for a hand-placed line, with or without the outlier. */
export function regressionReport(
  clean: readonly Point[],
  outlier: Point | null,
  hand: Line,
  tolerance: number,
): RegressionReport {
  const points = outlier ? [...clean, outlier] : clean;
  const best = leastSquares(points);
  return {
    points,
    best,
    robust: outlier ? leastAbsolute(points) : null,
    clean: leastSquares(clean),
    yours: mse(points, hand),
    bestMse: mse(points, best),
    r2: rSquared(points, hand),
    close: closeToBest(points, hand, tolerance),
  };
}
