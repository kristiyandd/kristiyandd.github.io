import type { Random } from '@shared/lib/random';
import { at } from './checked';
import { gaussian } from './regression';

export type Activation = 'none' | 'sigmoid' | 'tanh' | 'relu';

export const ACTIVATIONS: readonly Activation[] = ['none', 'sigmoid', 'tanh', 'relu'];

/** One fully connected layer, `w` row-major: `w[o * inputs + i]` joins input i to output o. */
export interface Layer {
  readonly inputs: number;
  readonly outputs: number;
  readonly w: Float64Array;
  readonly b: Float64Array;
}

/** Hidden layers use `activation`; the last layer gives one raw logit, read through a sigmoid as P(class 1). */
export interface Net {
  readonly activation: Activation;
  readonly layers: readonly Layer[];
}

/** A two-feature example with its class, 0 or 1. */
export interface Example {
  readonly x: readonly [number, number];
  readonly label: 0 | 1;
}

/** PyTorch's `calculate_gain`: ReLU √2, tanh 5/3, sigmoid and linear 1. */
export function gain(activation: Activation): number {
  switch (activation) {
    case 'relu':
      return Math.SQRT2;
    case 'tanh':
      return 5 / 3;
    case 'sigmoid':
    case 'none':
      return 1;
  }
}

export function activate(activation: Activation, z: number): number {
  switch (activation) {
    case 'relu':
      return z > 0 ? z : 0;
    case 'tanh':
      return Math.tanh(z);
    case 'sigmoid':
      return 1 / (1 + Math.exp(-z));
    case 'none':
      return z;
  }
}

/** The derivative of the activation, written in terms of its input z and its output a. */
export function slope(activation: Activation, z: number, a: number): number {
  switch (activation) {
    case 'relu':
      return z > 0 ? 1 : 0;
    case 'tanh':
      return 1 - a * a;
    case 'sigmoid':
      return a * (1 - a);
    case 'none':
      return 1;
  }
}

/** Weights drawn as N(0, (gain / √fan_in)²), the Kaiming-normal rule, and zero biases. */
export function initNet(sizes: readonly number[], activation: Activation, random: Random): Net {
  const std = (fanIn: number) => gain(activation) / Math.sqrt(fanIn);
  const layers: Layer[] = [];
  for (let l = 1; l < sizes.length; l += 1) {
    const inputs = at(sizes, l - 1);
    const outputs = at(sizes, l);
    const w = Float64Array.from({ length: inputs * outputs }, () => std(inputs) * gaussian(random));
    layers.push({ inputs, outputs, w, b: new Float64Array(outputs) });
  }
  return { activation, layers };
}

export function cloneNet(net: Net): Net {
  return { activation: net.activation, layers: net.layers.map((l) => ({ ...l, w: l.w.slice(), b: l.b.slice() })) };
}

/** Every layer's pre-activations `z` and outputs `a`; `a[0]` is the input, the last `a` holds the logit. */
export interface Trace {
  readonly z: Float64Array[];
  readonly a: Float64Array[];
}

export function emptyTrace(net: Net): Trace {
  const first = net.layers[0]?.inputs ?? 0;
  return {
    z: [new Float64Array(first), ...net.layers.map((l) => new Float64Array(l.outputs))],
    a: [new Float64Array(first), ...net.layers.map((l) => new Float64Array(l.outputs))],
  };
}

/**
 * The per-element kernels index directly with a `?? 0` that never fires: a checked `at` call per element makes the
 * training sweeps three times slower under coverage. Everything outside them reads through `at`.
 */
function layerForward(layer: Layer, input: Float64Array, pre: Float64Array): void {
  for (let o = 0; o < layer.outputs; o += 1) {
    let sum = layer.b[o] ?? 0;
    const row = o * layer.inputs;
    for (let i = 0; i < layer.inputs; i += 1) {
      sum += (layer.w[row + i] ?? 0) * (input[i] ?? 0);
    }
    pre[o] = sum;
  }
}

/** Runs the net on `x`, writing into `trace` (reused across calls to spare allocations); returns the logit. */
export function forwardInto(net: Net, x: readonly number[], trace: Trace): number {
  const { z, a } = trace;
  at(a, 0).set(x);
  const last = net.layers.length - 1;
  net.layers.forEach((layer, l) => {
    const pre = at(z, l + 1);
    const out = at(a, l + 1);
    layerForward(layer, at(a, l), pre);
    if (l === last) {
      out.set(pre);
    } else {
      for (let o = 0; o < pre.length; o += 1) {
        out[o] = activate(net.activation, pre[o] ?? 0);
      }
    }
  });
  return at(at(a, last + 1), 0);
}

export function forward(net: Net, x: readonly number[]): Trace {
  const trace = emptyTrace(net);
  forwardInto(net, x, trace);
  return trace;
}

export function logit(net: Net, x: readonly number[]): number {
  return forwardInto(net, x, emptyTrace(net));
}

/** Binary cross-entropy from the logit, in the stable form max(s, 0) − s·y + log(1 + e^−|s|). */
export function logLoss(s: number, label: 0 | 1): number {
  return Math.max(s, 0) - s * label + Math.log1p(Math.exp(-Math.abs(s)));
}

function zeroGrads(net: Net): Layer[] {
  return net.layers.map((l) => ({ ...l, w: new Float64Array(l.w.length), b: new Float64Array(l.b.length) }));
}

/** Adds this layer's weight and bias gradients into `g` and writes ∂L/∂(layer input) into `back`. */
function layerBackward(
  layer: Layer,
  g: Layer,
  signals: { readonly delta: Float64Array; readonly input: Float64Array },
  back: Float64Array,
): void {
  const { delta, input } = signals;
  back.fill(0);
  for (let o = 0; o < layer.outputs; o += 1) {
    const d = delta[o] ?? 0;
    const row = o * layer.inputs;
    g.b[o] = (g.b[o] ?? 0) + d;
    for (let i = 0; i < layer.inputs; i += 1) {
      g.w[row + i] = (g.w[row + i] ?? 0) + d * (input[i] ?? 0);
      back[i] = (back[i] ?? 0) + d * (layer.w[row + i] ?? 0);
    }
  }
}

/** Turns ∂L/∂a into ∂L/∂z in place: multiplies by the activation's slope at each unit. */
function throughActivation(activation: Activation, back: Float64Array, pre: Float64Array, out: Float64Array): void {
  for (let i = 0; i < back.length; i += 1) {
    back[i] = (back[i] ?? 0) * slope(activation, pre[i] ?? 0, out[i] ?? 0);
  }
}

/** Adds one example's gradient into `grads`; `deltas` is scratch space shaped like the trace. */
function backward(net: Net, trace: Trace, label: 0 | 1, buffers: { grads: Layer[]; deltas: Float64Array[] }): void {
  const top = net.layers.length;
  at(buffers.deltas, top)[0] = 1 / (1 + Math.exp(-at(at(trace.a, top), 0))) - label;
  for (let l = top - 1; l >= 0; l -= 1) {
    const back = at(buffers.deltas, l);
    const input = at(trace.a, l);
    layerBackward(at(net.layers, l), at(buffers.grads, l), { delta: at(buffers.deltas, l + 1), input }, back);
    if (l > 0) {
      throughActivation(net.activation, back, at(trace.z, l), input);
    }
  }
}

/** The summed log loss over the examples and the summed gradient for every weight and bias. */
export function gradients(net: Net, examples: readonly Example[]): { loss: number; grads: Layer[] } {
  const grads = zeroGrads(net);
  const trace = emptyTrace(net);
  const deltas = emptyTrace(net).z;
  let loss = 0;
  for (const e of examples) {
    loss += logLoss(forwardInto(net, e.x, trace), e.label);
    backward(net, trace, e.label, { grads, deltas });
  }
  return { loss, grads };
}

function descend(layers: readonly Layer[], grads: readonly Layer[], scale: number): void {
  layers.forEach((layer, l) => {
    const g = at(grads, l);
    for (let k = 0; k < layer.w.length; k += 1) {
      layer.w[k] = at(layer.w, k) - scale * at(g.w, k);
    }
    for (let k = 0; k < layer.b.length; k += 1) {
      layer.b[k] = at(layer.b, k) - scale * at(g.b, k);
    }
  });
}

/** Full-batch gradient descent: `steps` updates w ← w − η·∂L/∂w on the mean loss. Returns the trained copy. */
export function train(
  start: Net,
  examples: readonly Example[],
  setting: { readonly rate: number; readonly steps: number },
): { net: Net; loss: number } {
  const net = cloneNet(start);
  const scale = setting.rate / Math.max(examples.length, 1);
  for (let s = 0; s < setting.steps; s += 1) {
    descend(net.layers, gradients(net, examples).grads, scale);
  }
  return { net, loss: gradients(net, examples).loss / Math.max(examples.length, 1) };
}

export function accuracy(net: Net, examples: readonly Example[]): number {
  const trace = emptyTrace(net);
  const right = examples.filter((e) => (forwardInto(net, e.x, trace) >= 0 ? 1 : 0) === e.label).length;
  return examples.length === 0 ? 0 : right / examples.length;
}

/** The share of hidden ReLU units whose input is ≤ 0 for every example, so they output 0 and pass no gradient. */
export function deadShare(net: Net, examples: readonly Example[]): number {
  if (net.activation !== 'relu') {
    return 0;
  }
  const trace = emptyTrace(net);
  const hidden = trace.z.slice(1, -1);
  const alive = hidden.map((pre) => new Uint8Array(pre.length));
  for (const e of examples) {
    forwardInto(net, e.x, trace);
    hidden.forEach((pre, l) => {
      const flags = at(alive, l);
      pre.forEach((v, u) => {
        if (v > 0) {
          flags[u] = 1;
        }
      });
    });
  }
  const units = alive.reduce((sum, f) => sum + f.length, 0);
  const dead = alive.reduce((sum, f) => sum + f.filter((v) => v === 0).length, 0);
  return units === 0 ? 0 : dead / units;
}
