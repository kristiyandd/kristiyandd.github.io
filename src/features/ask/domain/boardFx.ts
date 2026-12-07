import { CORE_HALF, SIZE, type Point } from './agentMap';
import type { FitLevel } from './match';
import { MEMORY_RADIUS, SHIELD_RADIUS, type Intruder } from './organism';

const C = SIZE / 2;
const TAU = Math.PI * 2;

const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const clamp01 = (t: number) => Math.min(Math.max(t, 0), 1);

/** The unit vector from the core towards a point on the board; nothing when the point is the core itself. */
export function directionTo([x, y]: Point): Point {
  const d = Math.hypot(x - C, y - C);
  return d > 0 ? [(x - C) / d, (y - C) / d] : [0, 0];
}

/** Seconds the board keeps listening after the last key the visitor typed. */
export const LISTEN_SECONDS = 1.4;

/** How hard the board leans towards the console: full on a keystroke, easing off to nothing. */
export function listenStrength(sinceKey: number): number {
  return sinceKey < 0 || sinceKey >= LISTEN_SECONDS ? 0 : easeOut(1 - sinceKey / LISTEN_SECONDS);
}

const LEAN = 22;

/** How far the mote cloud shifts towards the console while the board listens. */
export function leanOffset(direction: Point, strength: number): Point {
  return [direction[0] * LEAN * strength, direction[1] * LEAN * strength];
}

/** A keystroke's ripple: an arc that leaves the core on the console's side and fades as it goes. */
export interface Ripple {
  readonly r: number;
  readonly alpha: number;
}

export const RIPPLE_SECONDS = 0.7;

export function rippleAt(age: number): Ripple | null {
  if (age < 0 || age >= RIPPLE_SECONDS) {
    return null;
  }
  const k = age / RIPPLE_SECONDS;
  return { r: CORE_HALF * 1.25 + easeOut(k) * CORE_HALF * 1.6, alpha: (1 - k) * 0.8 };
}

/** Seconds the retriever's radar takes to sweep the memory ring once. */
export const SWEEP_SECONDS = 1.4;
const SWEEP_TAIL = 1.1;

/** The radar's heading `elapsed` seconds into a search, starting at twelve o'clock, clockwise. */
export function sweepAngle(elapsed: number): number {
  return -Math.PI / 2 + (elapsed / SWEEP_SECONDS) * TAU;
}

/** How brightly a memory dot at `angle` glows as the radar passes: full under the beam, fading behind it. */
export function sweepGlow(angle: number, sweep: number): number {
  const behind = (((sweep - angle) % TAU) + TAU) % TAU;
  return behind > SWEEP_TAIL ? 0 : 1 - behind / SWEEP_TAIL;
}

/** The angle of a point on the board, seen from the core. */
export function angleOf([x, y]: Point): number {
  return Math.atan2(y - C, x - C);
}

/** Seconds the answer takes to travel from the passage, through the agents and the core, out to the console. */
export const PACKET_SECONDS = 1.8;

/** The route an answer takes: from the passage it came from, through the agents that handled it, out of the core. */
export function packetRoute(passage: Point, via: readonly Point[], towards: Point): readonly Point[] {
  return [passage, ...via, [C, C], [C + towards[0] * MEMORY_RADIUS * 1.6, C + towards[1] * MEMORY_RADIUS * 1.6]];
}

/** How far along its route the answer is, eased in and out; null once it has left the board. */
export function packetProgress(age: number): number | null {
  return age < 0 || age >= PACKET_SECONDS ? null : easeInOut(age / PACKET_SECONDS);
}

export const SHIELD_TILES = 18;
const SHIELD_IN = 0.25;
const SHIELD_OUT = 0.6;

/** The angle of each hexagonal tile of the shield, evenly round the core. */
export function tileAngles(): readonly number[] {
  return Array.from({ length: SHIELD_TILES }, (_, i) => (i / SHIELD_TILES) * TAU - Math.PI / 2);
}

/** How visible the shield's tiles are `elapsed` seconds into an attack that lasts `span` seconds. */
export function shieldPresence(elapsed: number, span: number): number {
  if (elapsed < 0 || elapsed >= span + SHIELD_OUT) {
    return 0;
  }
  return elapsed < SHIELD_IN ? elapsed / SHIELD_IN : elapsed <= span ? 1 : 1 - (elapsed - span) / SHIELD_OUT;
}

/** How hard a tile flashes: as bright as the strongest hit landing on it. */
export function tileFlash(tile: number, intruders: readonly Intruder[]): number {
  const half = Math.PI / SHIELD_TILES;
  return intruders.reduce((top, hit) => {
    const gap = Math.abs(((((hit.angle - tile) % TAU) + TAU + Math.PI) % TAU) - Math.PI);
    return hit.hit && gap <= half ? Math.max(top, hit.alpha) : top;
  }, 0);
}

/** One requirement of a job match, circling the core in the colour of its fit. */
export interface Orbit {
  readonly at: Point;
  readonly alpha: number;
  readonly level: FitLevel;
}

const ORBIT_RADIUS = 128;
const ORBIT_STAGGER = 0.12;
const ORBIT_GATHER = 3;
const ORBIT_MERGED = 3.8;
const GAP_FADE = 2.4;
/** Seconds from the match until the fit arc has faded again. */
export const MATCH_SECONDS = 7;

/**
 * The requirements `elapsed` seconds after a match: they appear one by one on an orbit round the core, the gaps
 * blink and fade, and then the rest spiral into the core to become the fit arc.
 */
export function orbitsAt(levels: readonly FitLevel[], elapsed: number): readonly Orbit[] {
  const merge = clamp01((elapsed - ORBIT_GATHER) / (ORBIT_MERGED - ORBIT_GATHER));
  if (merge >= 1) {
    return [];
  }
  return levels.flatMap((level, i): Orbit[] => {
    const local = elapsed - i * ORBIT_STAGGER;
    if (local < 0) {
      return [];
    }
    const angle = (i / levels.length) * TAU - Math.PI / 2 + elapsed * 0.6;
    const r = (ORBIT_RADIUS + (level === 'strong' ? 0 : level === 'partial' ? 14 : 28)) * (1 - easeInOut(merge) * 0.55);
    const shown = clamp01(local / 0.3) * (1 - merge);
    const alpha =
      level === 'gap' ? shown * (0.55 + 0.45 * Math.sin(local * 14)) * (1 - clamp01(local / GAP_FADE)) : shown;
    return [{ at: [C + Math.cos(angle) * r, C + Math.sin(angle) * r], alpha, level }];
  });
}

/** The fit arc round the core after a match: how much of the circle it covers, and how visible it is. */
export function fitArcAt(pct: number, elapsed: number): { readonly share: number; readonly alpha: number } | null {
  const grow = clamp01((elapsed - ORBIT_GATHER) / 1.1);
  if (grow <= 0 || elapsed >= MATCH_SECONDS) {
    return null;
  }
  const alpha = elapsed < MATCH_SECONDS - 1 ? 1 : MATCH_SECONDS - elapsed;
  return { share: (pct / 100) * easeOut(grow), alpha };
}

/** The radius of the fit arc: just outside the core, inside the answer rings. */
export const FIT_ARC_RADIUS = SHIELD_RADIUS * 1.12;

export type Daypart = 'morning' | 'day' | 'evening' | 'night';

/** The part of the visitor's day, from their local hour: the board runs cooler by day and warmer at night. */
export function daypartOf(hour: number): Daypart {
  return hour >= 6 && hour < 11
    ? 'morning'
    : hour >= 11 && hour < 18
      ? 'day'
      : hour >= 18 && hour < 22
        ? 'evening'
        : 'night';
}

/** How fast the board's signals run in each part of the day: calmer late on. */
export const DAYPART_PACE: Readonly<Record<Daypart, number>> = { morning: 1, day: 1, evening: 0.85, night: 0.6 };
