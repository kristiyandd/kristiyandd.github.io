import { SIZE, type Point } from '../domain/agentMap';
import { FIT_ARC_RADIUS, angleOf, sweepGlow, tileAngles, tileFlash, type Orbit, type Ripple } from '../domain/boardFx';
import type { FitLevel } from '../domain/match';
import { MEMORY_RADIUS, SHIELD_RADIUS, pointAlong, type Intruder } from '../domain/organism';

const C = SIZE / 2;
const TAU = Math.PI * 2;
const RIPPLE_SPAN = 0.75;
const RADAR_SPAN = 1.1;
const PACKET_TAIL = 0.07;
const TILE = 11;
const TILES = tileAngles();

/** The colours the effects borrow from the page: one per fit level, and the alert colour. */
export type Palette = Readonly<Record<FitLevel | 'alert', string>>;

/** What the board shows on top of its everyday life: each entry is null or empty when it is not happening. */
export interface Effects {
  /** The side of the board the console is on, as a unit vector; [0, 0] when unknown. */
  readonly towards: Point;
  readonly ripples: readonly Ripple[];
  /** One ring all round the core per word read aloud. */
  readonly beats: readonly Ripple[];
  /** The retriever's radar heading while it searches. */
  readonly radar: number | null;
  /** The memory dots, for the radar to light up. */
  readonly dots: readonly Point[];
  readonly packet: { readonly route: readonly Point[]; readonly t: number } | null;
  readonly shield: { readonly presence: number; readonly intruders: readonly Intruder[] } | null;
  readonly orbits: readonly Orbit[];
  readonly arc: { readonly share: number; readonly alpha: number; readonly level: FitLevel } | null;
  readonly palette: Palette;
}

export function drawEffects(ctx: CanvasRenderingContext2D, fx: Effects, color: string): void {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  drawRipples(ctx, fx.ripples, fx.towards);
  drawRipples(ctx, fx.beats, [0, 0]);
  if (fx.radar !== null) {
    drawRadar(ctx, fx.radar, fx.dots, color);
  }
  if (fx.packet) {
    drawPacket(ctx, fx.packet.route, fx.packet.t);
  }
  if (fx.shield) {
    drawShield(ctx, fx.shield.presence, fx.shield.intruders, fx.palette.alert);
  }
  drawOrbits(ctx, fx.orbits, fx.palette);
  if (fx.arc) {
    ctx.globalAlpha = fx.arc.alpha;
    ctx.strokeStyle = fx.palette[fx.arc.level];
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(C, C, FIT_ARC_RADIUS, -Math.PI / 2, -Math.PI / 2 + fx.arc.share * TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Each keystroke's ripple: an arc on the console's side, or a full ring when the side is unknown. */
function drawRipples(ctx: CanvasRenderingContext2D, ripples: readonly Ripple[], towards: Point) {
  const facing = towards[0] === 0 && towards[1] === 0 ? null : Math.atan2(towards[1], towards[0]);
  ctx.lineWidth = 2;
  for (const { r, alpha } of ripples) {
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    if (facing === null) {
      ctx.arc(C, C, r, 0, TAU);
    } else {
      ctx.arc(C, C, r, facing - RIPPLE_SPAN, facing + RIPPLE_SPAN);
    }
    ctx.stroke();
  }
}

/** The retriever's radar: a beam sweeping the memory ring, lighting each passage as it passes. */
function drawRadar(ctx: CanvasRenderingContext2D, sweep: number, dots: readonly Point[], color: string) {
  const beam = ctx.createConicGradient(sweep - RADAR_SPAN, C, C);
  beam.addColorStop(0, 'transparent');
  beam.addColorStop(RADAR_SPAN / TAU, color);
  beam.addColorStop(RADAR_SPAN / TAU + 0.001, 'transparent');
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.arc(C, C, MEMORY_RADIUS + 18, 0, TAU);
  ctx.arc(C, C, MEMORY_RADIUS - 30, 0, TAU, true);
  ctx.fill();
  ctx.fillStyle = color;
  for (const dot of dots) {
    const glow = sweepGlow(angleOf(dot), sweep);
    if (glow > 0) {
      ctx.globalAlpha = glow;
      ctx.beginPath();
      ctx.arc(dot[0], dot[1], 2 + glow * 5, 0, TAU);
      ctx.fill();
    }
  }
}

/** The answer on its way: a bright packet with a short tail, along the route from the passage to the console. */
function drawPacket(ctx: CanvasRenderingContext2D, route: readonly Point[], t: number) {
  const steps = 6;
  ctx.lineWidth = 3;
  for (let i = 0; i < steps; i += 1) {
    const a = pointAlong(route, t - PACKET_TAIL * ((i + 1) / steps)).at;
    const b = pointAlong(route, t - PACKET_TAIL * (i / steps)).at;
    ctx.globalAlpha = (1 - i / steps) * 0.9;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }
  const [x, y] = pointAlong(route, t).at;
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, TAU);
  ctx.fill();
}

function hexagon(ctx: CanvasRenderingContext2D, [x, y]: Point, size: number) {
  ctx.beginPath();
  for (let k = 0; k < 6; k += 1) {
    const a = (k / 6) * TAU;
    ctx.lineTo(x + Math.cos(a) * size, y + Math.sin(a) * size);
  }
  ctx.closePath();
}

/** The shield as a ring of hexagonal tiles; a tile struck by the injected prompt flares. */
function drawShield(ctx: CanvasRenderingContext2D, presence: number, intruders: readonly Intruder[], alert: string) {
  ctx.strokeStyle = alert;
  ctx.fillStyle = alert;
  ctx.lineWidth = 1.2;
  for (const angle of TILES) {
    const at: Point = [C + Math.cos(angle) * SHIELD_RADIUS, C + Math.sin(angle) * SHIELD_RADIUS];
    const flash = tileFlash(angle, intruders);
    hexagon(ctx, at, TILE * (1 + flash * 0.25));
    ctx.globalAlpha = presence * (0.35 + flash * 0.65);
    ctx.stroke();
    if (flash > 0) {
      ctx.globalAlpha = presence * flash * 0.55;
      ctx.fill();
    }
  }
}

/** The requirements of a job match circling the core, each in the colour of its fit. */
function drawOrbits(ctx: CanvasRenderingContext2D, orbits: readonly Orbit[], palette: Palette) {
  for (const { at, alpha, level } of orbits) {
    ctx.fillStyle = palette[level];
    ctx.globalAlpha = alpha * 0.25;
    ctx.beginPath();
    ctx.arc(at[0], at[1], 9, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(at[0], at[1], 4, 0, TAU);
    ctx.fill();
  }
}
