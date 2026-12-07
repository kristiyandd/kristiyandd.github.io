import { SIZE, type Point } from '../domain/agentMap';
import {
  handoffPoint,
  motePosition,
  pointAlong,
  type Intruder,
  type Mote,
  type Spark,
  type Wave,
} from '../domain/organism';
import { drawEffects, type Effects } from './drawEffects';

const C = SIZE / 2;
/** Seconds a hand-off takes to travel from one agent to the next. */
export const HANDOFF_SECONDS = 0.8;
const HANDOFF_TAIL = 0.18;
/** How faint the traces outside the gate get while the guard holds a question. */
const GATED = 0.15;

/** Work passing from one agent's node to the next. */
export interface Handoff {
  readonly from: Point;
  readonly to: Point;
  /** Seconds since it set off. */
  readonly age: number;
}

export interface Frame {
  readonly sparks: readonly Spark[];
  readonly motes: readonly Mote[];
  readonly traces: readonly (readonly Point[])[];
  readonly time: number;
  readonly color: string;
  readonly hot: number;
  /** The trace that holds the gate (the guard's) while it screens or blocks; every other trace dims. -1 if open. */
  readonly gate: number;
  readonly spread: number;
  /** How far the mote cloud has shifted towards the console while the board listens. */
  readonly lean: Point;
  readonly waves: readonly Wave[];
  readonly handoffs: readonly Handoff[];
  readonly intruders: readonly Intruder[];
  readonly fx: Effects;
}

export function drawFrame(ctx: CanvasRenderingContext2D, frame: Frame): void {
  ctx.clearRect(0, 0, SIZE, SIZE);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = frame.color;
  for (const mote of frame.motes) {
    const [mx, my] = motePosition(mote, frame.time, frame.spread);
    const x = mx + frame.lean[0];
    const y = my + frame.lean[1];
    ctx.globalAlpha = 0.25 + 0.4 * (0.5 + 0.5 * Math.sin(frame.time * 1.7 + mote.phase));
    ctx.fillRect(x, y, 2.2, 2.2);
  }
  ctx.strokeStyle = frame.color;
  ctx.lineCap = 'round';
  for (const spark of frame.sparks) {
    const trace = frame.traces[spark.trace];
    if (trace) {
      const dim = frame.gate >= 0 && spark.trace !== frame.gate ? GATED : 1;
      drawSpark(ctx, { trace, spark, time: frame.time, hot: spark.trace === frame.hot, dim });
    }
  }
  drawWaves(ctx, frame.waves);
  for (const handoff of frame.handoffs) {
    drawHandoff(ctx, handoff);
  }
  drawIntruders(ctx, frame.intruders);
  drawEffects(ctx, frame.fx, frame.color);
  ctx.globalAlpha = 1;
}

interface SparkDraw {
  readonly trace: readonly Point[];
  readonly spark: Spark;
  readonly time: number;
  readonly hot: boolean;
  readonly dim: number;
}

function drawSpark(ctx: CanvasRenderingContext2D, { trace, spark, time, hot, dim }: SparkDraw) {
  const along = (t: number) => {
    const { at, normal } = pointAlong(trace, spark.back ? 1 - t : t);
    const wobble = Math.sin(time * 3 + spark.phase + t * 9) * 2.2;
    return [at[0] + normal[0] * wobble, at[1] + normal[1] * wobble] as const;
  };
  const [x1, y1] = along(Math.max(spark.t - 0.035, 0));
  const [x2, y2] = along(spark.t);
  const fade = Math.sin(spark.t * Math.PI);
  ctx.globalAlpha = (hot ? 0.95 : 0.4) * fade * dim;
  ctx.lineWidth = hot ? 2.2 : 1.4;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawWaves(ctx: CanvasRenderingContext2D, waves: readonly Wave[]) {
  ctx.lineWidth = 1.5;
  for (const wave of waves) {
    ctx.globalAlpha = wave.alpha;
    ctx.beginPath();
    ctx.arc(C, C, wave.r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** A comet along the hand-off arc: a bright head with a tail that fades behind it. */
function drawHandoff(ctx: CanvasRenderingContext2D, { from, to, age }: Handoff) {
  const head = Math.min(Math.max(age, 0) / HANDOFF_SECONDS, 1);
  const steps = 8;
  ctx.lineWidth = 2.4;
  for (let i = 0; i < steps; i += 1) {
    const t0 = head - HANDOFF_TAIL * ((i + 1) / steps);
    const t1 = head - HANDOFF_TAIL * (i / steps);
    if (t1 <= 0) {
      break;
    }
    const [x0, y0] = handoffPoint(from, to, Math.max(t0, 0));
    const [x1, y1] = handoffPoint(from, to, t1);
    ctx.globalAlpha = (1 - i / steps) * 0.95;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  const [hx, hy] = handoffPoint(from, to, head);
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(hx, hy, 3.2, 0, Math.PI * 2);
  ctx.fill();
}

const STREAK = 22;
const SPLASH = 0.2;

/** The injected prompt breaking on the shield: streaks flying in, and a short arc of light where each one hits. */
function drawIntruders(ctx: CanvasRenderingContext2D, intruders: readonly Intruder[]) {
  for (const { angle, r, alpha, hit } of intruders) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    if (hit) {
      ctx.lineWidth = 3;
      ctx.arc(C, C, r, angle - SPLASH * alpha, angle + SPLASH * alpha);
    } else {
      ctx.lineWidth = 1.8;
      ctx.moveTo(C + cos * (r + STREAK), C + sin * (r + STREAK));
      ctx.lineTo(C + cos * r, C + sin * r);
    }
    ctx.stroke();
  }
}
