import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { load } from 'js-yaml';
import { describe, expect, it } from 'vitest';
import { seeded } from '@shared/lib/random';
import {
  generateScene,
  modelCounts,
  modelWins,
  reported,
  scores,
  toggleMark,
  visitorCounts,
  type LineConfig,
  type Scene,
} from './defect';

const FILE = join(import.meta.dirname, '..', '..', '..', 'content', 'lab', 'missions', 'defect.yaml');
const { data } = load(readFileSync(FILE, 'utf8')) as {
  data: LineConfig & { seed: number; threshold: { min: number; max: number; step: number; start: number } };
};
const scene = generateScene(data, data.seed);

function stepsOf(t: LineConfig & typeof data): number[] {
  const n = Math.round((t.threshold.max - t.threshold.min) / t.threshold.step);
  return Array.from({ length: n + 1 }, (_, i) => Math.round((t.threshold.min + i * t.threshold.step) * 100) / 100);
}

describe('seeded', () => {
  it('repeats the same sequence for the same seed and stays in [0, 1)', () => {
    const a = seeded(42);
    const b = seeded(42);
    const values = Array.from({ length: 50 }, () => a());
    expect(values).toEqual(Array.from({ length: 50 }, () => b()));
    expect(values.every((v) => v >= 0 && v < 1)).toBe(true);
  });
});

describe('generateScene on the shipped data', () => {
  it('lays out 6 strings of 7 discs on the prototype grid', () => {
    expect(scene.discs).toHaveLength(42);
    expect(scene.discs[0]).toEqual({ x: 100, y: 128, string: 1, disc: 1 });
    expect(scene.discs[41]).toEqual({ x: 660, y: 284, string: 6, disc: 7 });
  });

  it('places 3 defects and 2 false alarms on distinct discs within their confidence ranges', () => {
    expect(scene.defects).toHaveLength(3);
    expect(scene.falseAlarms).toHaveLength(2);
    const used = [...scene.defects, ...scene.falseAlarms].map((d) => d.index);
    expect(new Set(used).size).toBe(5);
    expect(scene.defects.every((d) => d.conf >= 0.6 && d.conf <= 0.94 && d.kind !== null)).toBe(true);
    expect(scene.falseAlarms.every((d) => d.conf >= 0.3 && d.conf <= 0.52 && d.label === 'defect')).toBe(true);
    expect(scene.clouds).toHaveLength(4);
  });

  it('is deterministic per seed and varies across seeds', () => {
    expect(generateScene(data, data.seed)).toEqual(scene);
    const others = [1, 2, 3, 4, 5].map((s) =>
      generateScene(data, s)
        .defects.map((d) => d.index)
        .join(),
    );
    expect(new Set(others).size).toBeGreaterThan(1);
  });

  it('leaves damage undrawn when no defect kind is configured', () => {
    const bare = generateScene({ ...data, defects: { ...data.defects, kinds: [] } }, 1);
    expect(bare.defects.every((d) => d.kind === null && d.label === '')).toBe(true);
  });

  it('can always be won with a slider step, for many seeds', () => {
    const steps = stepsOf(data);
    for (let seed = 0; seed < 200; seed += 1) {
      const line = generateScene(data, seed);
      expect(steps.some((t) => modelWins(line, t))).toBe(true);
    }
  });
});

describe('model at a threshold', () => {
  const fixed: Scene = {
    discs: [],
    clouds: [],
    defects: [
      { index: 3, conf: 0.6, label: 'crack', kind: 'crack' },
      { index: 9, conf: 0.9, label: 'burn mark', kind: 'burn' },
    ],
    falseAlarms: [{ index: 12, conf: 0.52, label: 'defect', kind: null }],
  };

  it('counts every box at the start threshold of 0.25', () => {
    expect(modelCounts(fixed, data.threshold.start)).toEqual({ tp: 2, fp: 1, fn: 0 });
    expect(reported(fixed, 0.25)).toHaveLength(3);
    expect(modelWins(fixed, 0.25)).toBe(false);
  });

  it('wins between the highest false alarm and the lowest defect, inclusive of the defect', () => {
    expect(modelWins(fixed, 0.52)).toBe(false);
    expect(modelWins(fixed, 0.53)).toBe(true);
    expect(modelWins(fixed, 0.6)).toBe(true);
    expect(modelWins(fixed, 0.61)).toBe(false);
  });

  it('reports nothing above every confidence and scores zero without dividing by zero', () => {
    expect(reported(fixed, 0.95)).toEqual([]);
    expect(modelCounts(fixed, 0.95)).toEqual({ tp: 0, fp: 0, fn: 2 });
    expect(scores(modelCounts(fixed, 0.95))).toEqual({ precision: 0, recall: 0, f1: 0 });
  });
});

describe('scores', () => {
  it('is all zero for an empty problem', () => {
    expect(scores({ tp: 0, fp: 0, fn: 0 })).toEqual({ precision: 0, recall: 0, f1: 0 });
  });

  it('computes precision, recall and their harmonic mean', () => {
    const s = scores({ tp: 2, fp: 1, fn: 1 });
    expect(s.precision).toBeCloseTo(2 / 3);
    expect(s.recall).toBeCloseTo(2 / 3);
    expect(s.f1).toBeCloseTo(2 / 3);
  });

  it('keeps recall 0 when only false alarms are reported', () => {
    expect(scores({ tp: 0, fp: 2, fn: 3 })).toEqual({ precision: 0, recall: 0, f1: 0 });
  });
});

describe('the visitor marks', () => {
  const real = scene.defects.map((d) => d.index);
  const healthy = scene.discs.map((_, i) => i).find((i) => !real.includes(i)) ?? -1;

  it('scores an empty selection as all misses', () => {
    expect(visitorCounts(scene, new Set())).toEqual({ tp: 0, fp: 0, fn: 3 });
    expect(scores(visitorCounts(scene, new Set()))).toEqual({ precision: 0, recall: 0, f1: 0 });
  });

  it('scores every defect marked as perfect', () => {
    expect(scores(visitorCounts(scene, new Set(real)))).toEqual({ precision: 1, recall: 1, f1: 1 });
  });

  it('counts a healthy disc as a false alarm', () => {
    expect(visitorCounts(scene, new Set([...real, healthy]))).toEqual({ tp: 3, fp: 1, fn: 0 });
  });

  it('toggles a mark on and off without mutating the old set', () => {
    const start: ReadonlySet<number> = new Set([1]);
    const on = toggleMark(start, 4);
    expect([...on]).toEqual([1, 4]);
    expect([...toggleMark(on, 4)]).toEqual([1]);
    expect([...start]).toEqual([1]);
  });
});
