import { describe, expect, it } from 'vitest';
import {
  allSolved,
  decisionLine,
  everySetting,
  logLoss,
  neuronReport,
  record,
  stops,
  target,
  INPUTS,
  type Weights,
} from './neuron';

/** The numbers shipped in src/content/lab/atlas/neuron.yaml. */
const RANGE = { min: -10, max: 10, step: 0.5 };
const INITIAL: Weights = { w1: 1, w2: 1, b: 0 };
const MAX_LOSS = 0.2;

describe('the truth tables', () => {
  it('match AND, OR and XOR', () => {
    expect(INPUTS.map((x) => target('and', x))).toEqual([0, 0, 0, 1]);
    expect(INPUTS.map((x) => target('or', x))).toEqual([0, 1, 1, 1]);
    expect(INPUTS.map((x) => target('xor', x))).toEqual([0, 1, 1, 0]);
  });
});

describe('neuronReport', () => {
  it('computes z = w₁x₁ + w₂x₂ + b and σ(z) per point', () => {
    const r = neuronReport('and', { w1: 2, w2: -1, b: 0.5 }, MAX_LOSS);
    expect(r.points.map((p) => p.z)).toEqual([0.5, -0.5, 2.5, 1.5]);
    expect(r.points[0]?.output).toBeCloseTo(0.6225, 4);
  });

  it('gives log loss ln 2 when every output is 0.5', () => {
    expect(neuronReport('xor', { w1: 0, w2: 0, b: 0 }, MAX_LOSS).loss).toBeCloseTo(Math.LN2);
    expect(logLoss(1, 0)).toBeCloseTo(-Math.log(1e-15));
  });

  it('does not meet the goal at the initial setting: w₁ = w₂ = 1, b = 0', () => {
    const and = neuronReport('and', INITIAL, MAX_LOSS);
    expect(and.solved).toBe(false);
    expect(and.correct).toBe(1);
    expect(neuronReport('or', INITIAL, MAX_LOSS).solved).toBe(false);
  });

  it('solves AND with w₁ = w₂ = 6, b = −9 and OR with w₁ = w₂ = 6, b = −3', () => {
    const and = neuronReport('and', { w1: 6, w2: 6, b: -9 }, MAX_LOSS);
    const or = neuronReport('or', { w1: 6, w2: 6, b: -3 }, MAX_LOSS);
    expect(and.solved && or.solved).toBe(true);
    expect(and.loss).toBeCloseTo(0.0364, 3);
    expect(or.loss).toBeCloseTo(0.0364, 3);
  });

  it('cannot solve AND or OR without the bias: the line must pass through the origin', () => {
    for (const gate of ['and', 'or'] as const) {
      const all = everySetting(gate, RANGE, [0]);
      expect(all.every((r) => r.points[0]?.output === 0.5 && !r.points[0].right)).toBe(true);
      expect(Math.max(...all.map((r) => r.correct))).toBeLessThan(4);
    }
  });

  it('never gets XOR 4/4, and its loss never drops below ln 2 for any slider setting', () => {
    const all = everySetting('xor', RANGE);
    expect(Math.max(...all.map((r) => r.correct))).toBe(3);
    expect(Math.min(...all.map((r) => r.loss))).toBeGreaterThan(0.69);
  });
});

describe('record and allSolved', () => {
  const solved = neuronReport('and', { w1: 6, w2: 6, b: -9 }, MAX_LOSS);

  it('needs both AND and OR', () => {
    const one = record({}, 'and', solved);
    expect(allSolved(one)).toBe(false);
    const both = record(one, 'or', neuronReport('or', { w1: 6, w2: 6, b: -3 }, MAX_LOSS));
    expect(allSolved(both)).toBe(true);
  });

  it('ignores unsolved gates and XOR', () => {
    expect(record({}, 'or', neuronReport('or', INITIAL, MAX_LOSS))).toEqual({});
    expect(record({}, 'xor', { ...solved, solved: true })).toEqual({});
  });
});

describe('stops and decisionLine', () => {
  it('lists every slider value', () => {
    expect(stops({ min: -1, max: 1, step: 0.5 })).toEqual([-1, -0.5, 0, 0.5, 1]);
  });

  it('runs the line through the points where z = 0', () => {
    const box = { x: [-0.5, 1.5], y: [-0.5, 1.5] } as const;
    const line = decisionLine({ w1: 1, w2: 2, b: -1 }, box);
    expect(line?.[0]).toEqual([-0.5, 0.75]);
    expect(decisionLine({ w1: 4, w2: 0, b: -2 }, box)?.[0]).toEqual([0.5, -0.5]);
    expect(decisionLine({ w1: 0, w2: 0, b: 1 }, box)).toBeNull();
  });
});
