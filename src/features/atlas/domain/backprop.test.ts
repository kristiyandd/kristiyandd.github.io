import { describe, expect, it } from 'vitest';
import {
  backwardPass,
  errorSweep,
  forwardPass,
  gradientReport,
  numericGradient,
  PARAMS,
  relativeError,
  zoneOf,
  type Sample,
  type Weights,
} from './backprop';

/** The numbers shipped in src/content/lab/atlas/backprop.yaml. */
const weights: Weights = { w11: 0.5, w12: -0.3, w21: -0.8, w22: 0.4, b1: 0.1, b2: -0.2, v1: 1.2, v2: -0.7, c: 0.3 };
const sample: Sample = { x: [1, -2], target: 1 };
const TARGET = 1e-7;
const report = (logH: number) => gradientReport(weights, sample, 10 ** logH, TARGET);

describe('forwardPass and backwardPass', () => {
  it('computes tanh units, a linear output and half the squared error', () => {
    const p = forwardPass(weights, sample);
    expect(p.z[0]).toBeCloseTo(1.2);
    expect(p.h[0]).toBeCloseTo(Math.tanh(1.2));
    expect(p.loss).toBeCloseTo(0.5 * (p.y - 1) ** 2);
  });

  it('chains the error back node by node', () => {
    const p = forwardPass(weights, sample);
    const b = backwardPass(weights, sample, p);
    expect(b.dy).toBeCloseTo(p.y - 1);
    expect(b.dh[1]).toBeCloseTo(b.dy * weights.v2);
    expect(b.dz[0]).toBeCloseTo(b.dh[0] * (1 - p.h[0] ** 2));
    expect(b.grads.w12).toBeCloseTo(b.dz[0] * -2);
    expect(b.grads.c).toBe(b.dy);
  });

  it('agrees with the centred difference at h = 1e-5 for all nine parameters', () => {
    const { grads } = backwardPass(weights, sample);
    for (const p of PARAMS) {
      expect(numericGradient(weights, sample, p, 1e-5)).toBeCloseTo(grads[p], 8);
    }
  });
});

describe('relativeError', () => {
  it('divides by the larger magnitude and is 0 when both are 0', () => {
    expect(relativeError(1, 0.99)).toBeCloseTo(0.01);
    expect(relativeError(0, 0)).toBe(0);
  });
});

describe('the shipped exercise', () => {
  it('gives every weight a sizeable gradient, so relative error is meaningful', () => {
    const { grads } = backwardPass(weights, sample);
    for (const p of PARAMS) {
      expect(Math.abs(grads[p])).toBeGreaterThan(0.05);
    }
  });

  it('fails the goal at the initial h = 1e-1: truncation error', () => {
    const r = report(-1);
    expect(r.reached).toBe(false);
    expect(r.worst).toBeGreaterThan(1e-2);
  });

  it('meets the goal for h from 1e-4 to 1e-8, best near 1e-5', () => {
    for (const logH of [-4, -5, -6, -7, -8]) {
      expect(report(logH).reached).toBe(true);
    }
    expect(report(-5).worst).toBeLessThan(1e-9);
  });

  it('fails again for tiny h: round-off error', () => {
    for (const logH of [-10, -11, -12]) {
      expect(report(logH).reached).toBe(false);
    }
    expect(report(-12).worst).toBeGreaterThan(1e-4);
  });

  it('fails at h = 1e-3 and 1e-9, the edges of the band', () => {
    expect(report(-3).reached).toBe(false);
    expect(report(-9).reached).toBe(false);
  });
});

describe('errorSweep', () => {
  it('falls and then rises: a V on log axes', () => {
    const sweep = errorSweep(weights, sample, { from: -12, to: -1, step: 0.5 });
    expect(sweep).toHaveLength(23);
    const errors = sweep.map(([, e]) => e);
    const best = errors.indexOf(Math.min(...errors));
    expect(best).toBeGreaterThan(2);
    expect(best).toBeLessThan(errors.length - 3);
    expect(errors[0]).toBeGreaterThan(1e-4);
    expect(errors.at(-1)).toBeGreaterThan(1e-2);
  });
});

describe('zoneOf', () => {
  const sweep = errorSweep(weights, sample, { from: -12, to: -1, step: 0.5 });

  it('names truncation for large h, round-off for tiny h, and pass in between', () => {
    expect(zoneOf(sweep, -1, report(-1).reached)).toBe('truncation');
    expect(zoneOf(sweep, -12, report(-12).reached)).toBe('roundoff');
    expect(zoneOf(sweep, -5, report(-5).reached)).toBe('pass');
  });

  it('names truncation when a failing check has no sweep to compare with', () => {
    expect(zoneOf([], -3, false)).toBe('truncation');
  });
});
