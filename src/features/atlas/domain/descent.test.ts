import { describe, expect, it } from 'vitest';
import { descend, descentReport, factors, loss, stabilityLimit, step, type Bowl, type DescentSpec } from './descent';

const bowl: Bowl = { curvature: [1, 25] };
/** The same numbers as src/content/lab/atlas/descent.yaml. */
const spec: DescentSpec = { bowl, start: [-4, 1.5], budget: 80, target: 0.001 };

describe('the bowl', () => {
  it('has its loss and gradient at the origin equal to zero and grows with distance', () => {
    expect(loss(bowl, [0, 0])).toBe(0);
    expect(loss(bowl, [2, 0])).toBeCloseTo(2);
    expect(loss(bowl, [0, 1])).toBeCloseTo(12.5);
  });

  it('takes a step against the gradient', () => {
    expect(step(bowl, [-4, 1.5], 0.01)).toEqual([-3.96, 1.125]);
  });

  it('puts the stable limit at 2 over the steepest curvature', () => {
    expect(stabilityLimit(bowl)).toBeCloseTo(0.08);
  });
});

describe('the one-step rate on L = θ²', () => {
  it('lands on the minimum in one step at η = 0.5 and diverges above η = 1', () => {
    const square: Bowl = { curvature: [2, 2] };
    expect(loss(square, [3, 3])).toBeCloseTo(18);
    expect(descend(square, [3, 3], 0.5, 1)[1]).toEqual([0, 0]);
    const far = descend(square, [1, 1], 1.1, 10);
    expect(Math.abs(far[10]?.[0] ?? 0)).toBeGreaterThan(1);
  });
});

describe('factors', () => {
  it('turns negative past 1 / curvature, which is the zig-zag', () => {
    const [f1, f2] = factors(bowl, 0.06);
    expect(f1).toBeCloseTo(0.94);
    expect(f2).toBeCloseTo(-0.5);
  });
});

describe('descentReport', () => {
  it('crawls at the shipped initial rate', () => {
    const r = descentReport(spec, 0.01);
    expect(r.outcome).toBe('crawling');
    expect(r.reachedAt).toBeNull();
    expect(r.losses).toHaveLength(81);
  });

  it('reaches the target within the budget at a rate the slider offers', () => {
    const r = descentReport(spec, 0.065);
    expect(r.outcome).toBe('reached');
    expect(r.reachedAt).toBe(67);
  });

  it('misses with a rate just under the limit, where the steep axis barely shrinks', () => {
    expect(descentReport(spec, 0.079).outcome).toBe('crawling');
  });

  it('diverges above the limit', () => {
    const r = descentReport(spec, 0.09);
    expect(r.outcome).toBe('diverging');
    expect(r.final).toBeGreaterThan(r.losses[0] ?? 0);
  });

  it('wins on every slider value from 0.055 to 0.077 and on none outside', () => {
    const wins: number[] = [];
    for (let k = 5; k <= 100; k += 1) {
      if (descentReport(spec, k / 1000).reachedAt !== null) {
        wins.push(k);
      }
    }
    expect(wins[0]).toBe(55);
    expect(wins[wins.length - 1]).toBe(77);
    expect(wins).toHaveLength(23);
  });
});
