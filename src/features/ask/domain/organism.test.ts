import { describe, expect, it } from 'vitest';
import { SIZE, nodeOf, type Point } from './agentMap';
import {
  MEMORY_RADIUS,
  INTRUDERS_SECONDS,
  SHIELD_RADIUS,
  SPREAD,
  advanceMote,
  easeToward,
  handoffPoint,
  intrudersAt,
  advanceSpark,
  motePosition,
  passageDots,
  pointAlong,
  polylineLength,
  seedMotes,
  seedSparks,
  wavesAt,
  wavesDone,
} from './organism';

const C = SIZE / 2;

function seeded(): () => number {
  let s = 7;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

describe('living map', () => {
  it('draws one memory dot per CV passage, all near the memory ring', () => {
    const dots = passageDots(72);
    expect(dots).toHaveLength(72);
    for (const [x, y] of dots) {
      expect(Math.abs(Math.hypot(x - C, y - C) - MEMORY_RADIUS)).toBeLessThanOrEqual(7);
    }
  });

  it('keeps the memory ring inside every agent, so dots never cover a label', () => {
    for (const id of ['planner', 'guard', 'retriever', 'evaluator', 'vision'] as const) {
      const [x, y] = nodeOf(id).at;
      expect(Math.hypot(x - C, y - C), id).toBeGreaterThan(MEMORY_RADIUS + 20);
    }
  });

  it('walks a polyline end to end', () => {
    const line: readonly Point[] = [
      [0, 0],
      [10, 0],
      [10, 10],
    ];
    expect(polylineLength(line)).toBe(20);
    expect(pointAlong(line, 0).at).toEqual([0, 0]);
    expect(pointAlong(line, 0.25).at).toEqual([5, 0]);
    expect(pointAlong(line, 0.75).at).toEqual([10, 5]);
    expect(pointAlong(line, 1).at).toEqual([10, 10]);
    expect(pointAlong(line, 0.25).normal).toEqual([-0, 1]);
  });

  it('spreads sparks over every trace and wraps them at the end', () => {
    const sparks = seedSparks(5, 4, seeded());
    expect(new Set(sparks.map((s) => s.trace)).size).toBe(5);
    const moved = advanceSpark({ trace: 0, t: 0.9, speed: 0.2, phase: 0, back: false }, 1, 1);
    expect(moved.t).toBeCloseTo(0.1);
    const fast = advanceSpark({ trace: 0, t: 0, speed: 0.1, phase: 0, back: false }, 1, 3);
    expect(fast.t).toBeCloseTo(0.3);
  });

  it('keeps every mote on the board', () => {
    const rand = seeded();
    for (const mote of seedMotes(50, rand)) {
      const [x, y] = motePosition(advanceMote(mote, 5, 2), 3);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(SIZE);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(SIZE);
    }
  });
});

describe('moods', () => {
  const dist = ([x, y]: Point) => Math.hypot(x - C, y - C);
  const mote = { angle: 0.3, radius: 250, spin: 0.05, phase: Math.PI / 2 };

  it('gathers the cloud round the core to think and scatters it to answer', () => {
    const at = (spread: number) => dist(motePosition(mote, 0, spread));
    expect(at(SPREAD.think)).toBeLessThan(at(SPREAD.idle));
    expect(at(SPREAD.speak)).toBeGreaterThan(at(SPREAD.idle));
    expect(at(0)).toBeGreaterThan(50);
  });

  it('eases towards a new spread instead of jumping, and never overshoots', () => {
    const step = easeToward(1, 0.4, 0.016);
    expect(step).toBeLessThan(1);
    expect(step).toBeGreaterThan(0.4);
    expect(easeToward(1, 0.4, 10)).toBe(0.4);
  });

  it('rolls rings out from the core while answering, each fainter as it grows', () => {
    expect(wavesAt(0)).toHaveLength(1);
    const waves = wavesAt(1.7);
    expect(waves.length).toBeGreaterThan(1);
    expect(waves[0]?.r).toBeLessThan(waves[1]?.r ?? 0);
    expect(waves[0]?.alpha).toBeGreaterThan(waves[1]?.alpha ?? 1);
    expect(waves.every((w) => w.r <= 290 && w.alpha > 0)).toBe(true);
  });

  it('starts no ring after the answer ends and lets the last ones fade out', () => {
    const late = wavesAt(2.5, 1);
    expect(late.every((w) => w.r > (wavesAt(1.2)[0]?.r ?? 0))).toBe(true);
    expect(wavesDone(2.5, 1)).toBe(false);
    expect(wavesDone(4, 1)).toBe(true);
    expect(wavesAt(4, 1)).toEqual([]);
  });
});

describe('handoffPoint', () => {
  const planner = nodeOf('planner').at;
  const retriever = nodeOf('retriever').at;
  const dist = ([x, y]: Point) => Math.hypot(x - C, y - C);

  it('starts at the first agent and ends at the next', () => {
    const [x0, y0] = handoffPoint(planner, retriever, 0);
    const [x1, y1] = handoffPoint(planner, retriever, 1);
    expect([x0, y0].map(Math.round)).toEqual([...planner]);
    expect([x1, y1].map(Math.round)).toEqual([...retriever]);
  });

  it('bows outwards round the core instead of cutting through it', () => {
    const inner = Math.min(dist(planner), dist(retriever));
    for (const t of [0.25, 0.5, 0.75]) {
      expect(dist(handoffPoint(planner, retriever, t))).toBeGreaterThan(inner);
    }
  });

  it('takes the short way round, even across the left edge where the angle wraps', () => {
    const mid = handoffPoint(planner, retriever, 0.5);
    expect(mid[0]).toBeLessThan(C);
  });
});

describe('intrudersAt', () => {
  it('flies each streak in from the edge and never past the shield', () => {
    const flying = [0.1, 0.2, 0.3].map((t) => intrudersAt(t)[0]);
    expect(flying.map((x) => x?.r)).toEqual([...flying.map((x) => x?.r)].sort((a, b) => (b ?? 0) - (a ?? 0)));
    for (let t = 0; t < INTRUDERS_SECONDS; t += 0.05) {
      expect(intrudersAt(t).every((x) => x.r >= SHIELD_RADIUS - 1e-9)).toBe(true);
    }
  });

  it('flashes on the shield where a streak hits, then fades', () => {
    const hits = intrudersAt(0.5).filter((x) => x.hit);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((x) => x.r === SHIELD_RADIUS && x.alpha > 0 && x.alpha <= 1)).toBe(true);
  });

  it('sends them one after another and is over once the last flash fades', () => {
    expect(intrudersAt(0.01)).toHaveLength(1);
    expect(intrudersAt(0.3).length).toBeGreaterThan(1);
    expect(intrudersAt(INTRUDERS_SECONDS)).toEqual([]);
  });
});
