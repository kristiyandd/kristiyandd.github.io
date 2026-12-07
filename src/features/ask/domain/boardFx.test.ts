import { describe, expect, it } from 'vitest';
import { SIZE } from './agentMap';
import {
  DAYPART_PACE,
  LISTEN_SECONDS,
  MATCH_SECONDS,
  PACKET_SECONDS,
  RIPPLE_SECONDS,
  SHIELD_TILES,
  angleOf,
  daypartOf,
  directionTo,
  fitArcAt,
  leanOffset,
  listenStrength,
  orbitsAt,
  packetProgress,
  packetRoute,
  rippleAt,
  shieldPresence,
  sweepAngle,
  sweepGlow,
  tileAngles,
  tileFlash,
} from './boardFx';

const C = SIZE / 2;

describe('listening', () => {
  it('points from the core towards the console', () => {
    expect(directionTo([C - 30, C + 40])).toEqual([-0.6, 0.8]);
    expect(directionTo([C, C])).toEqual([0, 0]);
  });

  it('leans hardest right after a keystroke and lets go after a pause', () => {
    expect(listenStrength(0)).toBe(1);
    expect(listenStrength(LISTEN_SECONDS / 2)).toBeGreaterThan(0);
    expect(listenStrength(LISTEN_SECONDS / 2)).toBeLessThan(1);
    expect(listenStrength(LISTEN_SECONDS)).toBe(0);
    expect(leanOffset([1, 0], 0.5)).toEqual([11, 0]);
  });

  it('sends a ripple out from the core that fades and ends', () => {
    const early = rippleAt(0.1);
    const late = rippleAt(RIPPLE_SECONDS - 0.05);
    expect(late?.r).toBeGreaterThan(early?.r ?? Infinity);
    expect(late?.alpha).toBeLessThan(early?.alpha ?? 0);
    expect(rippleAt(RIPPLE_SECONDS)).toBeNull();
  });
});

describe('radar', () => {
  it('starts at twelve o’clock and turns clockwise', () => {
    expect(sweepAngle(0)).toBeCloseTo(-Math.PI / 2);
    expect(sweepAngle(0.35)).toBeCloseTo(0);
  });

  it('lights a dot under the beam and lets it fade behind, never ahead', () => {
    expect(sweepGlow(0, 0)).toBe(1);
    expect(sweepGlow(0, 0.5)).toBeGreaterThan(0);
    expect(sweepGlow(0, 0.5)).toBeLessThan(1);
    expect(sweepGlow(0.5, 0)).toBe(0);
    expect(sweepGlow(0, 2 * Math.PI)).toBe(1);
  });

  it('measures a point’s angle from the core', () => {
    expect(angleOf([C + 10, C])).toBeCloseTo(0);
  });
});

describe('answer packet', () => {
  it('runs from the passage through the agents and the core out towards the console', () => {
    const route = packetRoute([10, 20], [[30, 40]], [1, 0]);
    expect(route.slice(0, 3)).toEqual([
      [10, 20],
      [30, 40],
      [C, C],
    ]);
    expect(route[3]?.[0]).toBeGreaterThan(C);
  });

  it('eases along its route and leaves the board', () => {
    expect(packetProgress(0)).toBe(0);
    expect(packetProgress(PACKET_SECONDS / 2)).toBeCloseTo(0.5);
    expect(packetProgress(PACKET_SECONDS)).toBeNull();
  });
});

describe('shield', () => {
  it('has evenly spaced tiles', () => {
    expect(tileAngles()).toHaveLength(SHIELD_TILES);
  });

  it('rises, holds through the attack and fades after it', () => {
    expect(shieldPresence(0.1, 1)).toBeCloseTo(0.4);
    expect(shieldPresence(0.8, 1)).toBe(1);
    expect(shieldPresence(1.3, 1)).toBeCloseTo(0.5);
    expect(shieldPresence(2, 1)).toBe(0);
  });

  it('flashes only the tile a hit lands on', () => {
    const [tile = 0, next = 0] = tileAngles();
    const hit = { angle: tile + 0.05, r: 100, alpha: 0.7, hit: true };
    expect(tileFlash(tile, [hit])).toBe(0.7);
    expect(tileFlash(next + Math.PI / 2, [hit])).toBe(0);
    expect(tileFlash(tile, [{ ...hit, hit: false }])).toBe(0);
  });
});

describe('match orbits', () => {
  const levels = ['strong', 'partial', 'gap'] as const;

  it('brings the requirements in one after another', () => {
    expect(orbitsAt(levels, 0.05)).toHaveLength(1);
    expect(orbitsAt(levels, 1)).toHaveLength(3);
  });

  it('lets the gaps fade before the rest merge into the core', () => {
    const at = orbitsAt(levels, 2.8);
    expect(at.find((o) => o.level === 'gap')?.alpha).toBeCloseTo(0, 1);
    expect(at.find((o) => o.level === 'strong')?.alpha).toBe(1);
    expect(orbitsAt(levels, 4)).toEqual([]);
  });

  it('draws the fit arc out to the percentage, then lets it go', () => {
    expect(fitArcAt(80, 1)).toBeNull();
    expect(fitArcAt(80, 5)).toEqual({ share: 0.8, alpha: 1 });
    expect(fitArcAt(80, MATCH_SECONDS)).toBeNull();
  });
});

describe('daypart', () => {
  it('reads the part of the day from the hour', () => {
    expect([7, 13, 19, 23, 3].map(daypartOf)).toEqual(['morning', 'day', 'evening', 'night', 'night']);
  });

  it('runs calmer at night', () => {
    expect(DAYPART_PACE.night).toBeLessThan(DAYPART_PACE.day);
  });
});
