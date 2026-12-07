import { describe, expect, it } from 'vitest';
import { seeded } from '@shared/lib/random';
import {
  advance,
  advanceFrames,
  createNetwork,
  DATASET_KINDS,
  decisionField,
  evaluate,
  forward,
  makeDataset,
  reachedGoal,
  startSession,
  trainEpoch,
  type Network,
} from './neuron';

const SCHEDULE = { epochsPerFrame: 12, historyEvery: 24, historyLength: 160 };
const RATE = 0.8;

function trainRings(hidden: number, seed: number, frames: number) {
  const random = seeded(seed);
  const samples = makeDataset('rings', 240, random);
  const session = advanceFrames(startSession(createNetwork(hidden, random)), samples, RATE, { ...SCHEDULE, frames });
  return { session, samples };
}

describe('makeDataset', () => {
  it('is deterministic for a seed', () => {
    for (const kind of DATASET_KINDS) {
      expect(makeDataset(kind, 50, seeded(7))).toEqual(makeDataset(kind, 50, seeded(7)));
    }
  });

  it('keeps every point inside the unit square', () => {
    for (const kind of DATASET_KINDS) {
      const pts = makeDataset(kind, 240, seeded(3));
      expect(pts).toHaveLength(240);
      expect(pts.every((p) => Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1)).toBe(true);
    }
  });

  it('puts the inner class inside radius 0.5 and the outer class beyond 0.62 for rings', () => {
    const pts = makeDataset('rings', 240, seeded(5));
    for (const p of pts) {
      const r = Math.hypot(p.x, p.y);
      expect(p.label === 1 ? r <= 0.5 + 1e-9 : r >= 0.62 - 1e-9).toBe(true);
    }
    expect(pts.filter((p) => p.label === 1)).toHaveLength(120);
  });

  it('labels xor by quadrant and line by the sloped boundary', () => {
    for (const p of makeDataset('xor', 100, seeded(9))) {
      expect(p.label).toBe(p.x * p.y > 0 ? 1 : 0);
    }
    for (const p of makeDataset('line', 100, seeded(9))) {
      expect(p.label).toBe(p.y > 0.4 * p.x + 0.1 ? 1 : 0);
    }
  });

  it('returns nothing for a zero or negative count', () => {
    expect(makeDataset('xor', 0, seeded(1))).toEqual([]);
    expect(makeDataset('xor', -4, seeded(1))).toEqual([]);
  });
});

describe('createNetwork and forward', () => {
  it('has one weight pair, bias and output weight per hidden unit', () => {
    const net = createNetwork(5, seeded(1));
    expect(net.units).toHaveLength(5);
    expect(net.bias).toBe(0);
    expect(net.units.every((u) => Math.abs(u.wx) <= 0.9 && Math.abs(u.wy) <= 0.9 && Math.abs(u.bias) <= 0.27)).toBe(
      true,
    );
  });

  it('keeps at least one hidden unit', () => {
    expect(createNetwork(0, seeded(1)).units).toHaveLength(1);
  });

  it('returns a probability and the tanh activations', () => {
    const net: Network = { units: [{ wx: 1, wy: 0, bias: 0, out: 2 }], bias: -1 };
    const { hidden, p } = forward(net, 0.5, 0.3);
    expect(hidden[0]).toBeCloseTo(Math.tanh(0.5));
    expect(p).toBeCloseTo(1 / (1 + Math.exp(-(2 * Math.tanh(0.5) - 1))));
  });
});

describe('trainEpoch', () => {
  it.each(['wx', 'wy', 'bias', 'out'] as const)('matches a numerical gradient for %s', (field) => {
    const random = seeded(11);
    const samples = makeDataset('xor', 30, random);
    const net = createNetwork(3, random);
    const h = 1e-5;
    const shifted = (delta: number): Network => ({
      ...net,
      units: net.units.map((u, j) => (j === 1 ? { ...u, [field]: u[field] + delta } : u)),
    });
    const numeric = (evaluate(shifted(h), samples).loss - evaluate(shifted(-h), samples).loss) / (2 * h);
    const before = net.units[1]?.[field] ?? Number.NaN;
    const after = trainEpoch(net, samples, 1).net.units[1]?.[field] ?? Number.NaN;
    expect(before - after).toBeCloseTo(numeric, 5);
  });

  it('reports the stats of the network before the step', () => {
    const random = seeded(2);
    const samples = makeDataset('line', 60, random);
    const net = createNetwork(4, random);
    const r = trainEpoch(net, samples, RATE);
    expect({ loss: r.loss, accuracy: r.accuracy }).toEqual(evaluate(net, samples));
  });

  it('reduces the loss over training', () => {
    const { session, samples } = trainRings(6, 4, 1);
    const later = advanceFrames(session, samples, RATE, { ...SCHEDULE, frames: 30 });
    expect(later.last.loss).toBeLessThan(session.last.loss);
  });

  it('leaves a network unchanged without samples', () => {
    const net = createNetwork(2, seeded(1));
    expect(trainEpoch(net, [], RATE)).toEqual({ net, loss: 0, accuracy: 0 });
    expect(evaluate(net, [])).toEqual({ loss: 0, accuracy: 0 });
  });
});

describe('the rings challenge', () => {
  it('cannot be solved with 2 hidden units', () => {
    for (const seed of [1, 2, 3]) {
      const { session } = trainRings(2, seed, 250);
      expect(session.last.accuracy).toBeLessThan(0.95);
    }
  });

  it('reaches 95% with 8 hidden units', () => {
    for (const seed of [1, 2, 3]) {
      const { session } = trainRings(8, seed, 60);
      expect(session.last.accuracy).toBeGreaterThanOrEqual(0.95);
    }
  });
});

describe('advance', () => {
  it('counts epochs and samples the loss every historyEvery epochs', () => {
    const { session, samples } = trainRings(3, 1, 0);
    const one = advance(session, samples, RATE, SCHEDULE);
    expect(one.epoch).toBe(12);
    expect(one.history).toEqual([]);
    const two = advance(one, samples, RATE, SCHEDULE);
    expect(two.history).toEqual([two.last.loss]);
  });

  it('caps the loss history', () => {
    const { session } = trainRings(2, 1, 40);
    expect(session.history).toHaveLength(20);
    const { session: capped } = trainRings(2, 1, 400);
    expect(capped.history).toHaveLength(160);
  });

  it('is deterministic', () => {
    expect(trainRings(4, 9, 10).session).toEqual(trainRings(4, 9, 10).session);
  });
});

describe('reachedGoal', () => {
  const stats = { loss: 0.1, accuracy: 0.95 };
  it('needs the goal dataset and the target accuracy', () => {
    expect(reachedGoal('rings', 'rings', stats, 0.95)).toBe(true);
    expect(reachedGoal('xor', 'rings', stats, 0.95)).toBe(false);
    expect(reachedGoal('rings', 'rings', { ...stats, accuracy: 0.94 }, 0.95)).toBe(false);
  });
});

describe('decisionField', () => {
  it('samples cell centres row by row from the top-left', () => {
    const net: Network = { units: [{ wx: 0, wy: 10, bias: 0, out: 10 }], bias: 0 };
    const field = decisionField(net, 4);
    expect(field).toHaveLength(16);
    expect(field[0]).toBeGreaterThan(0.99);
    expect(field[15]).toBeLessThan(0.01);
  });

  it('is empty for a zero grid', () => {
    expect(decisionField(createNetwork(2, seeded(1)), 0)).toHaveLength(0);
  });
});
