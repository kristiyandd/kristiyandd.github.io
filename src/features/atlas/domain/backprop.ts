/**
 * A 2-2-1 net: h_j = tanh(w_j1·x1 + w_j2·x2 + b_j), y = v1·h1 + v2·h2 + c, loss L = ½(y − t)².
 * The nine parameters are kept in this order so a weight is one index into a flat vector.
 */
export const PARAMS = ['w11', 'w12', 'w21', 'w22', 'b1', 'b2', 'v1', 'v2', 'c'] as const;

export type Param = (typeof PARAMS)[number];

export type Weights = Readonly<Record<Param, number>>;

export interface Sample {
  readonly x: readonly [number, number];
  readonly target: number;
}

export interface Pass {
  /** Pre-activations of the two hidden units. */
  readonly z: readonly [number, number];
  readonly h: readonly [number, number];
  readonly y: number;
  readonly loss: number;
}

export function forwardPass(w: Weights, s: Sample): Pass {
  const [x1, x2] = s.x;
  const z: [number, number] = [w.w11 * x1 + w.w12 * x2 + w.b1, w.w21 * x1 + w.w22 * x2 + w.b2];
  const h: [number, number] = [Math.tanh(z[0]), Math.tanh(z[1])];
  const y = w.v1 * h[0] + w.v2 * h[1] + w.c;
  return { z, h, y, loss: 0.5 * (y - s.target) ** 2 };
}

export interface Backward {
  /** ∂L/∂y, ∂L/∂h_j and ∂L/∂z_j: the error signal at each node, from the output back. */
  readonly dy: number;
  readonly dh: readonly [number, number];
  readonly dz: readonly [number, number];
  /** ∂L/∂θ for every parameter. */
  readonly grads: Weights;
}

/** The chain rule, one node at a time: ∂L/∂y = y − t, ∂L/∂h_j = ∂L/∂y·v_j, ∂L/∂z_j = ∂L/∂h_j·(1 − h_j²). */
export function backwardPass(w: Weights, s: Sample, pass: Pass = forwardPass(w, s)): Backward {
  const [x1, x2] = s.x;
  const dy = pass.y - s.target;
  const dh: [number, number] = [dy * w.v1, dy * w.v2];
  const dz: [number, number] = [dh[0] * (1 - pass.h[0] ** 2), dh[1] * (1 - pass.h[1] ** 2)];
  return {
    dy,
    dh,
    dz,
    grads: {
      w11: dz[0] * x1,
      w12: dz[0] * x2,
      w21: dz[1] * x1,
      w22: dz[1] * x2,
      b1: dz[0],
      b2: dz[1],
      v1: dy * pass.h[0],
      v2: dy * pass.h[1],
      c: dy,
    },
  };
}

/** The centred difference (L(θ + h) − L(θ − h)) / 2h for one parameter. */
export function numericGradient(w: Weights, s: Sample, param: Param, h: number): number {
  const up = forwardPass({ ...w, [param]: w[param] + h }, s).loss;
  const down = forwardPass({ ...w, [param]: w[param] - h }, s).loss;
  return (up - down) / (2 * h);
}

/** |a − n| / max(|a|, |n|), and 0 when both are exactly 0. */
export function relativeError(analytic: number, numeric: number): number {
  const scale = Math.max(Math.abs(analytic), Math.abs(numeric));
  return scale === 0 ? 0 : Math.abs(analytic - numeric) / scale;
}

export interface Check {
  readonly param: Param;
  readonly analytic: number;
  readonly numeric: number;
  readonly error: number;
}

export interface GradientReport {
  readonly checks: readonly Check[];
  readonly worst: number;
  readonly reached: boolean;
}

export function gradientReport(w: Weights, s: Sample, h: number, target: number): GradientReport {
  const { grads } = backwardPass(w, s);
  const checks = PARAMS.map((param) => {
    const numeric = numericGradient(w, s, param, h);
    return { param, analytic: grads[param], numeric, error: relativeError(grads[param], numeric) };
  });
  const worst = Math.max(...checks.map((c) => c.error));
  return { checks, worst, reached: worst <= target };
}

/** The worst relative error at each log₁₀ h from `from` to `to` in `step`s, for the sweep chart. */
export function errorSweep(
  w: Weights,
  s: Sample,
  range: { readonly from: number; readonly to: number; readonly step: number },
): (readonly [number, number])[] {
  const out: (readonly [number, number])[] = [];
  const count = Math.round((range.to - range.from) / range.step);
  for (let k = 0; k <= count; k += 1) {
    const logH = range.from + k * range.step;
    out.push([logH, gradientReport(w, s, 10 ** logH, 0).worst] as const);
  }
  return out;
}

export type Zone = 'pass' | 'truncation' | 'roundoff';

/** Why the check passes or fails at log₁₀ h: above the sweep's best h truncation dominates, below it round-off. */
export function zoneOf(sweep: readonly (readonly [number, number])[], logH: number, reached: boolean): Zone {
  if (reached) {
    return 'pass';
  }
  const best = sweep.reduce((b, p) => (p[1] < b[1] ? p : b), sweep[0] ?? [logH, 0]);
  return logH >= best[0] ? 'truncation' : 'roundoff';
}
