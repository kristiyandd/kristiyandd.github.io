import { describe, expect, it } from 'vitest';
import { seeded } from '@shared/lib/random';
import { boundaryGrid, rateOf, rings, runCache, runSetting, type ActivationSetting, type RingSpec } from './activation';

/** The numbers shipped in src/content/lab/atlas/activation.yaml. */
const ring: RingSpec = { train: 150, test: 200, radii: [1, 2], noise: 0.2 };
const spec = { sizes: [2, 8, 8, 1], steps: 800, seed: 3, target: 0.95 };
const sets = rings(ring, seeded(22));
const run = (setting: ActivationSetting) => runSetting(spec, sets, setting);
const RATES = [-3, -2.5, -2, -1.5, -1, -0.5, 0, 0.5, 1];

const SWEEP_TIMEOUT_MS = 60_000;

describe('rings', () => {
  it('is the same for the same seed and puts class 1 on the outer ring', () => {
    expect(rings(ring, seeded(22))).toEqual(sets);
    const radius = (label: 0 | 1) => {
      const r = sets.train.filter((e) => e.label === label).map((e) => Math.hypot(...e.x));
      return r.reduce((s, v) => s + v, 0) / r.length;
    };
    expect(radius(0)).toBeCloseTo(1, 1);
    expect(radius(1)).toBeCloseTo(2, 1);
  });
});

describe('rateOf', () => {
  it('turns a log₁₀ slider position into a rate with three significant digits', () => {
    expect(rateOf(-1)).toBe(0.1);
    expect(rateOf(-2.5)).toBe(0.00316);
  });
});

/** Sweeps the shipped controls by training real models; slow under coverage instrumentation. */
describe('the shipped exercise', { timeout: SWEEP_TIMEOUT_MS }, () => {
  it('does not meet the goal at the initial setting: no activation, η = 0.01', () => {
    const r = run({ activation: 'none', logRate: -2 });
    expect(r.reached).toBe(false);
    expect(r.accuracy).toBeLessThan(0.6);
  });

  it('cannot separate the rings without an activation at any rate', () => {
    for (const logRate of RATES) {
      expect(run({ activation: 'none', logRate }).accuracy).toBeLessThan(0.6);
    }
  });

  it('meets the goal with ReLU at η = 0.1, and with tanh at η = 0.1', () => {
    const relu = run({ activation: 'relu', logRate: -1 });
    expect(relu.reached).toBe(true);
    expect(relu.accuracy).toBeCloseTo(0.975);
    expect(run({ activation: 'tanh', logRate: -1 }).reached).toBe(true);
  });

  it('reaches the goal with ReLU over a band of rates, not one lucky value', () => {
    const band = [-1.5, -1, -0.5, 0].map((logRate) => run({ activation: 'relu', logRate }).reached);
    expect(band).toEqual([true, true, true, true]);
  });

  it('kills half or more of the ReLUs and falls to chance at η = 10', () => {
    const r = run({ activation: 'relu', logRate: 1 });
    expect(r.dead).toBeGreaterThanOrEqual(0.5);
    expect(r.accuracy).toBeLessThan(0.6);
  });

  it('learns too slowly with sigmoid at η = 0.1, whose slope is at most 0.25, and gets there at η = 1', () => {
    expect(run({ activation: 'sigmoid', logRate: -1 }).reached).toBe(false);
    expect(run({ activation: 'sigmoid', logRate: 0 }).reached).toBe(true);
  });
});

describe('boundaryGrid', () => {
  it('has one cell per row and column and predicts the inner class at the centre', () => {
    const { net } = run({ activation: 'relu', logRate: -1 });
    const cells = boundaryGrid(net, 3, 6);
    expect(cells).toHaveLength(36);
    const centre = boundaryGrid(net, 0.1, 1)[0];
    expect(centre?.label).toBe(0);
  });
});

describe('runCache', () => {
  it('computes each setting once', () => {
    let calls = 0;
    const cached = runCache((s) => {
      calls += 1;
      return { net: { activation: s.activation, layers: [] }, accuracy: 0, dead: 0, loss: 0, reached: false };
    });
    cached({ activation: 'relu', logRate: -1 });
    cached({ activation: 'relu', logRate: -1 });
    cached({ activation: 'tanh', logRate: -1 });
    expect(calls).toBe(2);
  });
});
