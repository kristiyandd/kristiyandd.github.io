import { describe, expect, it } from 'vitest';
import { seeded, shuffled } from './random';

describe('seeded', () => {
  it('repeats the same sequence for the same seed', () => {
    const a = seeded(42);
    const b = seeded(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('gives different sequences for different seeds', () => {
    expect(seeded(1)()).not.toBe(seeded(2)());
  });

  it('stays inside [0, 1)', () => {
    const r = seeded(7);
    for (let i = 0; i < 1000; i += 1) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('shuffled', () => {
  it('keeps every item and leaves the input untouched', () => {
    const input = ['a', 'b', 'c', 'd'];
    expect([...shuffled(input, 3)].sort()).toEqual(input);
    expect(input).toEqual(['a', 'b', 'c', 'd']);
  });

  it('orders the same way for the same seed and differently across seeds', () => {
    expect(shuffled([1, 2, 3, 4, 5], 9)).toEqual(shuffled([1, 2, 3, 4, 5], 9));
    const firsts = new Set(Array.from({ length: 20 }, (_, s) => shuffled([1, 2, 3], s)[0]));
    expect(firsts.size).toBeGreaterThan(1);
  });
});
