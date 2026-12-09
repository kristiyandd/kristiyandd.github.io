import { describe, expect, it } from 'vitest';
import { seeded } from '@shared/lib/random';
import {
  accuracy,
  activate,
  cloneNet,
  deadShare,
  emptyTrace,
  forward,
  gain,
  gradients,
  initNet,
  logit,
  logLoss,
  slope,
  train,
  type Example,
  type Net,
} from './mlp';

const examples: Example[] = [
  { x: [0.5, -1], label: 1 },
  { x: [-0.3, 0.8], label: 0 },
  { x: [1.2, 0.4], label: 1 },
];

function summedLoss(net: Net): number {
  return examples.reduce((sum, e) => sum + logLoss(logit(net, e.x), e.label), 0);
}

describe('activations', () => {
  it('has the PyTorch gains', () => {
    expect(gain('relu')).toBeCloseTo(Math.SQRT2);
    expect(gain('tanh')).toBeCloseTo(5 / 3);
    expect(gain('sigmoid')).toBe(1);
    expect(gain('none')).toBe(1);
  });

  it('computes each function and its slope', () => {
    expect(activate('relu', -2)).toBe(0);
    expect(activate('relu', 2)).toBe(2);
    expect(activate('sigmoid', 0)).toBe(0.5);
    expect(slope('sigmoid', 0, 0.5)).toBe(0.25);
    expect(slope('tanh', 0, 0)).toBe(1);
    expect(slope('relu', -1, 0)).toBe(0);
    expect(activate('none', -3)).toBe(-3);
  });
});

describe('logLoss', () => {
  it('is log 2 at a logit of 0 and stays finite for huge logits', () => {
    expect(logLoss(0, 1)).toBeCloseTo(Math.LN2);
    expect(logLoss(1000, 0)).toBeCloseTo(1000);
    expect(logLoss(-1000, 0)).toBeCloseTo(0);
  });
});

describe('gradients', () => {
  it.each(['tanh', 'sigmoid', 'relu', 'none'] as const)('matches a centred finite difference for %s', (act) => {
    const net = initNet([2, 3, 3, 1], act, seeded(5));
    const { grads } = gradients(net, examples);
    const h = 1e-6;
    net.layers.forEach((layer, l) => {
      layer.w.forEach((_, k) => {
        const up = cloneNet(net);
        const down = cloneNet(net);
        const u = up.layers[l];
        const d = down.layers[l];
        if (u && d) {
          u.w[k] = (u.w[k] ?? 0) + h;
          d.w[k] = (d.w[k] ?? 0) - h;
        }
        const numeric = (summedLoss(up) - summedLoss(down)) / (2 * h);
        expect(grads[l]?.w[k]).toBeCloseTo(numeric, 6);
      });
    });
  });
});

describe('initNet and forward', () => {
  it('builds the layer shapes and is the same for the same seed', () => {
    const net = initNet([2, 8, 8, 1], 'relu', seeded(1));
    expect(net.layers.map((l) => [l.inputs, l.outputs])).toEqual([
      [2, 8],
      [8, 8],
      [8, 1],
    ]);
    expect(initNet([2, 8, 8, 1], 'relu', seeded(1))).toEqual(net);
    const trace = forward(net, [0.5, 0.5]);
    expect(trace.a.map((a) => a.length)).toEqual([2, 8, 8, 1]);
  });

  it('gives a net without layers a single empty slot', () => {
    expect(emptyTrace({ activation: 'none', layers: [] })).toEqual({
      z: [new Float64Array(0)],
      a: [new Float64Array(0)],
    });
  });
});

describe('train', () => {
  it('lowers the loss and leaves the start untouched', () => {
    const start = initNet([2, 4, 1], 'tanh', seeded(2));
    const before = gradients(start, examples).loss / examples.length;
    const { net, loss } = train(start, examples, { rate: 0.5, steps: 200 });
    expect(loss).toBeLessThan(before / 4);
    expect(accuracy(net, examples)).toBe(1);
    expect(gradients(start, examples).loss / examples.length).toBe(before);
  });

  it('scores an empty set as 0', () => {
    expect(accuracy(initNet([2, 1], 'none', seeded(2)), [])).toBe(0);
  });
});

describe('deadShare', () => {
  it('counts hidden ReLU units that never fire, and is 0 for other activations', () => {
    const net = initNet([2, 2, 1], 'relu', seeded(3));
    const first = net.layers[0];
    if (first) {
      first.b[0] = -100;
      first.b[1] = 100;
    }
    expect(deadShare(net, examples)).toBe(0.5);
    expect(deadShare(initNet([2, 2, 1], 'tanh', seeded(3)), examples)).toBe(0);
    expect(deadShare(initNet([2, 1], 'relu', seeded(3)), examples)).toBe(0);
  });
});
