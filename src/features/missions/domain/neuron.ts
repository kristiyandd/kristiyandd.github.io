import type { Random } from '@shared/lib/random';
/** A seeded source of numbers in [0, 1); domain code never reaches for a global random. */

export const DATASET_KINDS = ['line', 'xor', 'rings'] as const;
export type DatasetKind = (typeof DATASET_KINDS)[number];

export interface Sample {
  readonly x: number;
  readonly y: number;
  readonly label: 0 | 1;
}

export interface Unit {
  readonly wx: number;
  readonly wy: number;
  readonly bias: number;
  readonly out: number;
}

/** A 2-input, one-hidden-layer (tanh) network with a sigmoid output. */
export interface Network {
  readonly units: readonly Unit[];
  readonly bias: number;
}

export interface Stats {
  readonly loss: number;
  readonly accuracy: number;
}

export interface Session {
  readonly net: Network;
  readonly epoch: number;
  readonly last: Stats;
  readonly history: readonly number[];
}

export interface Schedule {
  readonly epochsPerFrame: number;
  readonly historyEvery: number;
  readonly historyLength: number;
}

const INIT_SCALE = 0.9;
const BIAS_SCALE = 0.3;
const EPSILON = 1e-9;

function sample(kind: DatasetKind, index: number, random: Random): Sample {
  const angle = random() * Math.PI * 2;
  switch (kind) {
    case 'rings': {
      const label = (index % 2) as 0 | 1;
      const radius = label === 1 ? 0.25 + random() * 0.25 : 0.62 + random() * 0.3;
      return { x: radius * Math.cos(angle), y: radius * Math.sin(angle), label };
    }
    case 'xor': {
      const x = random() * 2 - 1;
      const y = random() * 2 - 1;
      return { x, y, label: x * y > 0 ? 1 : 0 };
    }
    case 'line': {
      const x = random() * 2 - 1;
      const y = random() * 2 - 1;
      return { x, y, label: y > 0.4 * x + 0.1 ? 1 : 0 };
    }
  }
}

/** Points in the square [-1, 1]²: two concentric rings, the four XOR quadrants, or a sloped line. */
export function makeDataset(kind: DatasetKind, count: number, random: Random): Sample[] {
  return Array.from({ length: Math.max(0, Math.floor(count)) }, (_, i) => sample(kind, i, random));
}

export function createNetwork(hidden: number, random: Random): Network {
  const weight = () => (random() * 2 - 1) * INIT_SCALE;
  const units = Array.from({ length: Math.max(1, Math.floor(hidden)) }, () => {
    const wx = weight();
    const wy = weight();
    const bias = weight() * BIAS_SCALE;
    return { wx, wy, bias, out: weight() };
  });
  return { units, bias: 0 };
}

export function forward(net: Network, x: number, y: number): { hidden: number[]; p: number } {
  let z = net.bias;
  const hidden = net.units.map((u) => {
    const v = Math.tanh(u.wx * x + u.wy * y + u.bias);
    z += u.out * v;
    return v;
  });
  return { hidden, p: 1 / (1 + Math.exp(-z)) };
}

function crossEntropy(p: number, label: 0 | 1): number {
  return -(label * Math.log(p + EPSILON) + (1 - label) * Math.log(1 - p + EPSILON));
}

/** Mean cross-entropy and the share of points on the right side of p = 0.5. */
export function evaluate(net: Network, samples: readonly Sample[]): Stats {
  if (samples.length === 0) {
    return { loss: 0, accuracy: 0 };
  }
  let loss = 0;
  let ok = 0;
  for (const s of samples) {
    const { p } = forward(net, s.x, s.y);
    loss += crossEntropy(p, s.label);
    ok += (p > 0.5 ? 1 : 0) === s.label ? 1 : 0;
  }
  return { loss: loss / samples.length, accuracy: ok / samples.length };
}

/**
 * One full-batch gradient step with backpropagation. The stats describe the network before the step,
 * exactly as they were measured during the forward passes.
 */
export function trainEpoch(net: Network, samples: readonly Sample[], rate: number): { net: Network } & Stats {
  const m = samples.length;
  if (m === 0) {
    return { net, loss: 0, accuracy: 0 };
  }
  const acc = net.units.map((u) => ({ u, h: 0, wx: 0, wy: 0, bias: 0, out: 0 }));
  let gBias = 0;
  let loss = 0;
  let ok = 0;
  for (const s of samples) {
    let z = net.bias;
    for (const a of acc) {
      a.h = Math.tanh(a.u.wx * s.x + a.u.wy * s.y + a.u.bias);
      z += a.u.out * a.h;
    }
    const p = 1 / (1 + Math.exp(-z));
    const d = p - s.label;
    loss += crossEntropy(p, s.label);
    ok += (p > 0.5 ? 1 : 0) === s.label ? 1 : 0;
    gBias += d;
    for (const a of acc) {
      const dh = d * a.u.out * (1 - a.h * a.h);
      a.out += d * a.h;
      a.wx += dh * s.x;
      a.wy += dh * s.y;
      a.bias += dh;
    }
  }
  const step = rate / m;
  const units = acc.map(({ u, wx, wy, bias, out }) => ({
    wx: u.wx - step * wx,
    wy: u.wy - step * wy,
    bias: u.bias - step * bias,
    out: u.out - step * out,
  }));
  return { net: { units, bias: net.bias - step * gBias }, loss: loss / m, accuracy: ok / m };
}

export function startSession(net: Network): Session {
  return { net, epoch: 0, last: { loss: 0, accuracy: 0 }, history: [] };
}

/** One animation frame of training: a few epochs, then a loss sample for the curve on a fixed cadence. */
export function advance(session: Session, samples: readonly Sample[], rate: number, schedule: Schedule): Session {
  let { net, epoch, last } = session;
  for (let k = 0; k < schedule.epochsPerFrame; k++) {
    const r = trainEpoch(net, samples, rate);
    net = r.net;
    last = { loss: r.loss, accuracy: r.accuracy };
    epoch++;
  }
  const sampled = schedule.historyEvery > 0 && epoch % schedule.historyEvery === 0;
  const history = sampled ? [...session.history, last.loss].slice(-schedule.historyLength) : session.history;
  return { net, epoch, last, history };
}

/** Runs several frames at once, for visitors who asked for reduced motion. */
export function advanceFrames(
  session: Session,
  samples: readonly Sample[],
  rate: number,
  schedule: Schedule & { readonly frames: number },
): Session {
  let current = session;
  for (let f = 0; f < schedule.frames; f++) {
    current = advance(current, samples, rate, schedule);
  }
  return current;
}

export function reachedGoal(kind: DatasetKind, goal: DatasetKind, stats: Stats, target: number): boolean {
  return kind === goal && stats.accuracy >= target;
}

/**
 * The network's output over a grid × grid lattice of cell centres, row by row from the top (y = 1)
 * and left to right (x = -1), so it maps straight onto a canvas.
 */
export function decisionField(net: Network, grid: number): Float64Array {
  const size = Math.max(0, Math.floor(grid));
  const field = new Float64Array(size * size);
  for (let j = 0; j < size; j++) {
    const y = 1 - ((j + 0.5) / size) * 2;
    for (let i = 0; i < size; i++) {
      field[j * size + i] = forward(net, ((i + 0.5) / size) * 2 - 1, y).p;
    }
  }
  return field;
}
