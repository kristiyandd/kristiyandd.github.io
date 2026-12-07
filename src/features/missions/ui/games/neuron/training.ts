import { type RefObject, useEffect, useEffectEvent } from 'react';
import { seeded } from '@shared/lib/random';
import {
  advance,
  createNetwork,
  decisionField,
  makeDataset,
  startSession,
  type DatasetKind,
  type Network,
  type Sample,
  type Session,
} from '../../../domain/neuron';
import type { NeuronData } from './schema';

const REPORT_MS = 200;

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)');

export const FIELD_SIZE = 320;
export const CURVE_WIDTH = 400;
export const CURVE_HEIGHT = 70;

const FIELD_ALPHA = 0.7;
const DOT_RADIUS = 3.2;

export interface Palette {
  readonly surface: string;
  readonly zero: string;
  readonly one: string;
}

/** Canvas colours come from the design tokens, so the field matches the rest of the page. */
export function readPalette(el: Element): Palette {
  const css = getComputedStyle(el);
  const token = (name: string) => css.getPropertyValue(`--color-${name}`).trim();
  return { surface: token('deep'), zero: token('signal'), one: token('flare') };
}

/** The network's confidence as tinted cells, with the training points on top. */
export function paintField(
  ctx: CanvasRenderingContext2D,
  net: Network,
  samples: readonly Sample[],
  view: { readonly grid: number; readonly palette: Palette },
): void {
  const { grid, palette } = view;
  const cell = FIELD_SIZE / grid;
  const field = decisionField(net, grid);
  ctx.globalAlpha = 1;
  ctx.fillStyle = palette.surface;
  ctx.fillRect(0, 0, FIELD_SIZE, FIELD_SIZE);
  field.forEach((p, k) => {
    ctx.globalAlpha = Math.abs(p - 0.5) * FIELD_ALPHA;
    ctx.fillStyle = p > 0.5 ? palette.one : palette.zero;
    ctx.fillRect((k % grid) * cell, Math.floor(k / grid) * cell, cell, cell);
  });
  ctx.globalAlpha = 1;
  ctx.lineWidth = 1;
  ctx.strokeStyle = palette.surface;
  for (const s of samples) {
    ctx.beginPath();
    ctx.arc(((s.x + 1) / 2) * FIELD_SIZE, ((1 - s.y) / 2) * FIELD_SIZE, DOT_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = s.label === 1 ? palette.one : palette.zero;
    ctx.fill();
    ctx.stroke();
  }
}

/** The sampled loss, scaled to its own maximum. */
export function paintCurve(ctx: CanvasRenderingContext2D, history: readonly number[], palette: Palette): void {
  ctx.clearRect(0, 0, CURVE_WIDTH, CURVE_HEIGHT);
  ctx.fillStyle = palette.surface;
  ctx.fillRect(0, 0, CURVE_WIDTH, CURVE_HEIGHT);
  if (history.length < 2) {
    return;
  }
  const max = Math.max(...history) || 1;
  ctx.beginPath();
  history.forEach((v, k) => {
    const x = (k / (history.length - 1)) * (CURVE_WIDTH - 8) + 4;
    const y = CURVE_HEIGHT - 6 - (v / max) * (CURVE_HEIGHT - 14);
    if (k === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.strokeStyle = palette.zero;
  ctx.lineWidth = 2;
  ctx.stroke();
}

export interface World {
  kind: DatasetKind;
  samples: Sample[];
  session: Session;
  rate: number;
}

export interface Canvases {
  readonly fieldRef: RefObject<HTMLCanvasElement | null>;
  readonly curveRef: RefObject<HTMLCanvasElement | null>;
}

export function paintWorld({ fieldRef, curveRef }: Canvases, w: World, grid: number) {
  const field = fieldRef.current;
  const fieldCtx = field?.getContext('2d');
  const curveCtx = curveRef.current?.getContext('2d');
  if (!field || !fieldCtx || !curveCtx) {
    return;
  }
  const palette = readPalette(field);
  paintField(fieldCtx, w.session.net, w.samples, { grid, palette });
  paintCurve(curveCtx, w.session.history, palette);
}

/** Fresh weights for every reset; the points are drawn again only when the dataset changes. */
export function buildWorld(
  data: NeuronData,
  choice: { kind: DatasetKind; hidden: number },
  prev: World | null,
  seed: number,
) {
  const { kind, hidden } = choice;
  const samples = prev?.kind === kind ? prev.samples : makeDataset(kind, data.points, seeded(seed));
  const session = startSession(createNetwork(hidden, seeded(seed + 1)));
  return { kind, samples, session, rate: prev?.rate ?? data.learningRate.initial };
}

export interface LoopRefs {
  readonly data: NeuronData;
  readonly fieldRef: RefObject<HTMLCanvasElement | null>;
  readonly worldRef: RefObject<World | null>;
}

export interface LoopCallbacks {
  readonly frame: (w: World, due: boolean) => void;
  readonly stop: (w: World) => void;
}

/** Trains on every animation frame, but only while the field is on screen and the tab is visible. */
export function useTrainingLoop(running: boolean, refs: LoopRefs, callbacks: LoopCallbacks) {
  const { data, fieldRef, worldRef } = refs;
  const onFrame = useEffectEvent(callbacks.frame);
  const onStop = useEffectEvent(callbacks.stop);
  useEffect(() => {
    const canvas = fieldRef.current;
    if (!running || !canvas) {
      return;
    }
    let frame = 0;
    let onscreen = true;
    let reported = 0;
    const tick = (now: number) => {
      frame = 0;
      const w = worldRef.current;
      if (!w) {
        return;
      }
      w.session = advance(w.session, w.samples, w.rate, data);
      const due = now - reported >= REPORT_MS;
      reported = due ? now : reported;
      onFrame(w, due);
      schedule();
    };
    const schedule = () => {
      if (!frame && onscreen && !document.hidden) {
        frame = requestAnimationFrame(tick);
      }
    };
    const pause = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const observer = new IntersectionObserver((entries) => {
      onscreen = entries.some((e) => e.isIntersecting);
      if (onscreen) {
        schedule();
      } else {
        pause();
      }
    });
    const onVisibility = () => {
      if (document.hidden) {
        pause();
      } else {
        schedule();
      }
    };
    const motion = reducedMotion();
    const onMotion = () => {
      if (motion.matches && worldRef.current) {
        onStop(worldRef.current);
      }
    };
    observer.observe(canvas);
    document.addEventListener('visibilitychange', onVisibility);
    motion.addEventListener('change', onMotion);
    schedule();
    return () => {
      pause();
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      motion.removeEventListener('change', onMotion);
    };
  }, [running, data, fieldRef, worldRef]);
}
