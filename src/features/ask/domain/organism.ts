import { CORE_HALF, SIZE, type Mood, type Point } from './agentMap';

const C = SIZE / 2;
/** The CV passages sit on a ring between the core and the agents: the memory the agents work over. */
export const MEMORY_RADIUS = 190;

/** One dot per CV passage, evenly round the memory ring, nudged in and out so the ring reads as tissue, not a dial. */
export function passageDots(count: number): readonly Point[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    const r = MEMORY_RADIUS + ((i * 7) % 5) * 3 - 6;
    return [round(C + Math.cos(angle) * r), round(C + Math.sin(angle) * r)];
  });
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

export function polylineLength(points: readonly Point[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    const [ax, ay] = points[i - 1] ?? [0, 0];
    const [bx, by] = points[i] ?? [0, 0];
    total += Math.hypot(bx - ax, by - ay);
  }
  return total;
}

/** The point a fraction t (0 to 1) of the way along the polyline, with the unit normal there. */
export function pointAlong(points: readonly Point[], t: number): { readonly at: Point; readonly normal: Point } {
  const target = Math.min(Math.max(t, 0), 1) * polylineLength(points);
  let walked = 0;
  for (let i = 1; i < points.length; i += 1) {
    const [ax, ay] = points[i - 1] ?? [0, 0];
    const [bx, by] = points[i] ?? [0, 0];
    const step = Math.hypot(bx - ax, by - ay);
    if (step > 0 && walked + step >= target) {
      const k = (target - walked) / step;
      return { at: [ax + (bx - ax) * k, ay + (by - ay) * k], normal: [-(by - ay) / step, (bx - ax) / step] };
    }
    walked += step;
  }
  return { at: points.at(-1) ?? [C, C], normal: [0, 0] };
}

/** A signal on its way along one agent's trace, out to the agent or back to the core. */
export interface Spark {
  readonly trace: number;
  readonly t: number;
  readonly speed: number;
  readonly phase: number;
  readonly back: boolean;
}

/** A mote of the cloud round the core, drifting on its own orbit. */
export interface Mote {
  readonly angle: number;
  readonly radius: number;
  readonly spin: number;
  readonly phase: number;
}

export function seedSparks(traces: number, perTrace: number, rand: () => number): readonly Spark[] {
  return Array.from({ length: traces * perTrace }, (_, i) => ({
    trace: i % traces,
    t: rand(),
    speed: 0.12 + rand() * 0.16,
    phase: rand() * Math.PI * 2,
    back: rand() < 0.35,
  }));
}

export function seedMotes(count: number, rand: () => number): readonly Mote[] {
  return Array.from({ length: count }, () => ({
    angle: rand() * Math.PI * 2,
    radius: 70 + rand() * 230,
    spin: (rand() < 0.5 ? -1 : 1) * (0.02 + rand() * 0.06),
    phase: rand() * Math.PI * 2,
  }));
}

/** Moves a spark on by dt seconds; a working agent's trace runs `boost` times faster. Wraps at the end. */
export function advanceSpark(spark: Spark, dt: number, boost: number): Spark {
  const t = spark.t + spark.speed * boost * dt;
  return { ...spark, t: t - Math.floor(t) };
}

export function advanceMote(mote: Mote, dt: number, boost: number): Mote {
  return { ...mote, angle: mote.angle + mote.spin * boost * dt };
}

/** The mote cloud keeps clear of this radius round the core, however tightly it gathers. */
const CLOUD_FLOOR = 60;

/** How far the mote cloud spreads in each mood: it gathers round the core to think and scatters to answer. */
export const SPREAD: Readonly<Record<Mood, number>> = { idle: 1, think: 0.4, speak: 1.3, alert: 0.7 };

/** Moves `value` a step towards `target`, so a change of mood reads as a transformation, not a jump. */
export function easeToward(value: number, target: number, dt: number, rate = 2.5): number {
  return value + (target - value) * Math.min(1, dt * rate);
}

/** Where a mote is at time `time`: its orbit breathes in and out a little, scaled by the cloud's spread. */
export function motePosition(mote: Mote, time: number, spread = 1): Point {
  const r = CLOUD_FLOOR + (mote.radius - CLOUD_FLOOR) * spread + Math.sin(time * 0.8 + mote.phase) * 6;
  return [C + Math.cos(mote.angle) * r, C + Math.sin(mote.angle) * r];
}

/** A ring rolling out from the core while it answers. */
export interface Wave {
  readonly r: number;
  readonly alpha: number;
}

const WAVE_PERIOD = 0.8;
const WAVE_LIFE = 2;
const WAVE_FROM = CORE_HALF * 1.3;
const WAVE_TO = 290;

/**
 * The rings `elapsed` seconds after the core began to answer: a new one every period until `stopAt`, each
 * growing out to the board ring and fading as it goes. Rings already out finish their run after `stopAt`.
 */
export function wavesAt(elapsed: number, stopAt = Number.POSITIVE_INFINITY): readonly Wave[] {
  const waves: Wave[] = [];
  const newest = Math.floor(Math.min(elapsed, stopAt) / WAVE_PERIOD);
  for (let k = newest; k >= 0; k -= 1) {
    const age = (elapsed - k * WAVE_PERIOD) / WAVE_LIFE;
    if (age >= 1) {
      break;
    }
    waves.push({ r: WAVE_FROM + age * (WAVE_TO - WAVE_FROM), alpha: (1 - age) * 0.55 });
  }
  return waves;
}

/** True once the last ring of an answer has faded. */
export function wavesDone(elapsed: number, stopAt: number): boolean {
  return elapsed - Math.floor(stopAt / WAVE_PERIOD) * WAVE_PERIOD >= WAVE_LIFE;
}

const HANDOFF_BOW = 26;

/**
 * A point on the arc that carries work from one agent to the next. The arc goes round the core the short way,
 * bowed outwards, so the hand-off reads as agents passing work along, not as a call through the core.
 */
export function handoffPoint(from: Point, to: Point, t: number): Point {
  const a0 = Math.atan2(from[1] - C, from[0] - C);
  const a1 = Math.atan2(to[1] - C, to[0] - C);
  const turn = ((((a1 - a0 + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
  const r0 = Math.hypot(from[0] - C, from[1] - C);
  const r1 = Math.hypot(to[0] - C, to[1] - C);
  const angle = a0 + turn * t;
  const r = r0 + (r1 - r0) * t + Math.sin(Math.PI * t) * HANDOFF_BOW;
  return [C + Math.cos(angle) * r, C + Math.sin(angle) * r];
}

/** The shield that closes round the core on an attack. */
export const SHIELD_RADIUS = CORE_HALF * 1.9;

const INTRUDERS = 10;
const INTRUDER_FROM = 300;
const INTRUDER_FLIGHT = 0.45;
const INTRUDER_STAGGER = 0.07;
const INTRUDER_FLASH = 0.35;
const GOLDEN_ANGLE = 2.399963;
/** How long after the attack lands the last intruder has flashed out on the shield. */
export const INTRUDERS_SECONDS = (INTRUDERS - 1) * INTRUDER_STAGGER + INTRUDER_FLIGHT + INTRUDER_FLASH;

/** One piece of the injected prompt: a streak flying in at the core, then a flash where it hits the shield. */
export interface Intruder {
  readonly angle: number;
  readonly r: number;
  readonly alpha: number;
  readonly hit: boolean;
}

/** The attack `elapsed` seconds after it landed: streaks fly in one after another and break on the shield. */
export function intrudersAt(elapsed: number): readonly Intruder[] {
  const out: Intruder[] = [];
  for (let i = 0; i < INTRUDERS; i += 1) {
    const local = elapsed - i * INTRUDER_STAGGER;
    const angle = i * GOLDEN_ANGLE - Math.PI / 2;
    if (local < 0) {
      continue;
    }
    if (local < INTRUDER_FLIGHT) {
      const k = local / INTRUDER_FLIGHT;
      out.push({ angle, r: INTRUDER_FROM - (INTRUDER_FROM - SHIELD_RADIUS) * k * k, alpha: 0.9, hit: false });
    } else if (local < INTRUDER_FLIGHT + INTRUDER_FLASH) {
      out.push({ angle, r: SHIELD_RADIUS, alpha: 1 - (local - INTRUDER_FLIGHT) / INTRUDER_FLASH, hit: true });
    }
  }
  return out;
}
