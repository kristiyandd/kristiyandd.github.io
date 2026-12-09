import { seeded, type Random } from '@shared/lib/random';
import { accuracy, deadShare, initNet, logit, train, type Activation, type Example, type Net } from './mlp';
import { gaussian } from './regression';

export interface RingSpec {
  readonly train: number;
  readonly test: number;
  /** Mean radius of the inner ring (class 0) and of the outer ring (class 1). */
  readonly radii: readonly [number, number];
  /** Standard deviation of each point's radius around its ring's mean. */
  readonly noise: number;
}

function ring(spec: RingSpec, count: number, random: Random): Example[] {
  return Array.from({ length: count }, (_, i) => {
    const label = (i % 2) as 0 | 1;
    const angle = 2 * Math.PI * random();
    const r = (label === 1 ? spec.radii[1] : spec.radii[0]) + spec.noise * gaussian(random);
    return { x: [r * Math.cos(angle), r * Math.sin(angle)] as const, label };
  });
}

/** Two concentric rings, half of each class, as a training set and a held-out test set. */
export function rings(spec: RingSpec, random: Random): { train: Example[]; test: Example[] } {
  return { train: ring(spec, spec.train, random), test: ring(spec, spec.test, random) };
}

export interface ActivationSetting {
  readonly activation: Activation;
  /** log₁₀ of the learning rate, so a slider can step evenly across orders of magnitude. */
  readonly logRate: number;
}

export interface ActivationRun {
  readonly net: Net;
  readonly accuracy: number;
  readonly dead: number;
  readonly loss: number;
  readonly reached: boolean;
}

export interface ActivationSpec {
  readonly sizes: readonly number[];
  readonly steps: number;
  readonly seed: number;
  readonly target: number;
}

/** The learning rate a slider position stands for, rounded to three significant digits. */
export function rateOf(logRate: number): number {
  return Number((10 ** logRate).toPrecision(3));
}

/** Trains the net from the same seeded start for every setting, so only the activation and the rate differ. */
export function runSetting(
  spec: ActivationSpec,
  sets: { readonly train: readonly Example[]; readonly test: readonly Example[] },
  setting: ActivationSetting,
): ActivationRun {
  const first = initNet(spec.sizes, setting.activation, seeded(spec.seed));
  const { net, loss } = train(first, sets.train, { rate: rateOf(setting.logRate), steps: spec.steps });
  const acc = accuracy(net, sets.test);
  return {
    net,
    accuracy: acc,
    dead: deadShare(net, sets.train),
    loss,
    reached: acc >= spec.target,
  };
}

export interface Cell {
  readonly x: number;
  readonly y: number;
  readonly label: 0 | 1;
}

/** The predicted class at the centre of each cell of a `size` by `size` grid over the square [−half, half]². */
export function boundaryGrid(net: Net, half: number, size: number): Cell[] {
  const w = (2 * half) / size;
  const cells: Cell[] = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const x = -half + w * c;
      const y = -half + w * r;
      cells.push({ x, y, label: logit(net, [x + w / 2, y + w / 2]) >= 0 ? 1 : 0 });
    }
  }
  return cells;
}

/** Caches one run per setting: each costs a full training, and visitors flip back and forth. */
export function runCache(
  compute: (setting: ActivationSetting) => ActivationRun,
): (setting: ActivationSetting) => ActivationRun {
  const runs = new Map<string, ActivationRun>();
  return (setting) => {
    const key = `${setting.activation}:${String(setting.logRate)}`;
    const hit = runs.get(key);
    if (hit) {
      return hit;
    }
    const run = compute(setting);
    runs.set(key, run);
    return run;
  };
}
