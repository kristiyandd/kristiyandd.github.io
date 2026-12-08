/** A point in the two-parameter space of the bowl. */
export type Theta = readonly [number, number];

/** The bowl L = ½(a·θ₁² + b·θ₂²): `curvature` holds a and b, the steepness along each axis. */
export interface Bowl {
  readonly curvature: readonly [number, number];
}

export function loss(bowl: Bowl, [t1, t2]: Theta): number {
  const [a, b] = bowl.curvature;
  return 0.5 * (a * t1 * t1 + b * t2 * t2);
}

export function gradient(bowl: Bowl, [t1, t2]: Theta): Theta {
  const [a, b] = bowl.curvature;
  return [a * t1, b * t2];
}

/** One plain gradient-descent step: θ ← θ − η∇L. */
export function step(bowl: Bowl, theta: Theta, rate: number): Theta {
  const [g1, g2] = gradient(bowl, theta);
  return [theta[0] - rate * g1, theta[1] - rate * g2];
}

/** The path from `start` over `steps` steps at a constant rate, start included. */
export function descend(bowl: Bowl, start: Theta, rate: number, steps: number): Theta[] {
  const path: Theta[] = [start];
  let theta = start;
  for (let i = 0; i < steps; i += 1) {
    theta = step(bowl, theta, rate);
    path.push(theta);
  }
  return path;
}

/** Each step multiplies the coordinate along an axis of curvature c by (1 − ηc); it shrinks only while |1 − ηc| < 1. */
export function factors(bowl: Bowl, rate: number): Theta {
  const [a, b] = bowl.curvature;
  return [1 - rate * a, 1 - rate * b];
}

/** The largest stable constant rate, 2 / (steepest curvature): above it the steep axis grows every step. */
export function stabilityLimit(bowl: Bowl): number {
  return 2 / Math.max(...bowl.curvature);
}

export type Outcome = 'reached' | 'crawling' | 'diverging';

export interface DescentReport {
  readonly path: readonly Theta[];
  readonly losses: readonly number[];
  /** The first step at which the loss is below the target, or null within the budget. */
  readonly reachedAt: number | null;
  readonly final: number;
  readonly factors: Theta;
  readonly limit: number;
  readonly outcome: Outcome;
}

export interface DescentSpec {
  readonly bowl: Bowl;
  readonly start: Theta;
  readonly budget: number;
  readonly target: number;
}

/** Everything the exercise shows for one learning rate: the path, the loss per step, and whether the goal is met. */
export function descentReport(spec: DescentSpec, rate: number): DescentReport {
  const path = descend(spec.bowl, spec.start, rate, spec.budget);
  const losses = path.map((theta) => loss(spec.bowl, theta));
  const hit = losses.findIndex((l) => l < spec.target);
  const final = losses[losses.length - 1] ?? 0;
  const reachedAt = hit === -1 ? null : hit;
  let outcome: Outcome = 'crawling';
  if (reachedAt !== null) {
    outcome = 'reached';
  } else if (final > (losses[0] ?? 0)) {
    outcome = 'diverging';
  }
  return {
    path,
    losses,
    reachedAt,
    final,
    factors: factors(spec.bowl, rate),
    limit: stabilityLimit(spec.bowl),
    outcome,
  };
}
