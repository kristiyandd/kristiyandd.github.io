import { useEffect, useRef, type RefObject } from 'react';
import { SIZE, type Point } from '../domain/agentMap';
import { DAYPART_PACE, daypartOf, leanOffset } from '../domain/boardFx';
import { SPREAD, advanceMote, advanceSpark, easeToward, seedMotes, seedSparks, type Mote } from '../domain/organism';
import { HANDOFF_SECONDS, drawFrame } from './drawOrganism';
import {
  attackOf,
  consoleSide,
  effectsOf,
  freshLive,
  listening,
  noteChanges,
  noteHandoff,
  noteWaves,
  noteWords,
  ringsOf,
  type Live,
  type OrganismState,
} from './organismLive';

export type { BoardResult, OrganismState } from './organismLive';

const SPARKS_PER_TRACE = 9;
const MOTES = 150;
const ACTIVE_BOOST = 3.5;

/** Reads the page's colours for the canvas: the mood's trace colour and one per fit level. */
function paint(l: Live, root: HTMLElement): void {
  const style = getComputedStyle(root);
  const css = (name: string) => style.getPropertyValue(name).trim();
  l.color = css('--trace');
  l.palette = {
    strong: css('--color-signal'),
    partial: css('--color-ice'),
    gap: css('--color-flare'),
    alert: css('--color-flare'),
  };
}

/** Sizes the canvas to its box at the screen's pixel density. */
function fitCanvas(canvas: HTMLCanvasElement): void {
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(canvas.clientWidth * scale);
  canvas.height = Math.round(canvas.clientHeight * scale);
}

/** Carries the props into the frame loop's state; re-running with the same props changes nothing. */
function useLive(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  traces: readonly (readonly Point[])[],
  state: OrganismState,
): RefObject<Live> {
  const live = useRef<Live>(freshLive());
  const { active, hot, gate, mood, searching, typed, result } = state;
  useEffect(() => {
    const l = live.current;
    const now = performance.now();
    const canvas = canvasRef.current;
    const side = (): Point => (canvas ? consoleSide(canvas) : [0, 0]);
    noteHandoff(l, traces, active, now);
    noteWaves(l, mood, now);
    const repaint = l.color === '' || mood !== l.mood;
    noteChanges(l, { active, hot, gate, mood, searching, typed, result }, now, side);
    Object.assign(l, { active, hot, gate, mood, searching, typed, result });
    const root = canvas?.parentElement;
    if (root && repaint) {
      paint(l, root);
    }
  }, [canvasRef, traces, active, hot, gate, mood, searching, typed, result]);
  return live;
}

/**
 * The living layer under the circuit: signals stream along every trace, both ways, and a cloud of motes drifts
 * round the core. Each mood transforms it: the cloud gathers in to think, rings roll out to answer, and the gate
 * dims every trace but the guard's. It leans towards the console as the visitor types, sweeps the memory with a
 * radar while the retriever searches, sends the answer out along its route, circles a job match round the core,
 * and raises a tiled shield against an attack. It runs calmer late in the visitor's day. Skipped under reduced
 * motion, and idle while the map is off screen.
 */
export function useOrganism(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  traces: readonly (readonly Point[])[],
  dots: readonly Point[],
  state: OrganismState & { readonly beats: RefObject<number> },
): void {
  const live = useLive(canvasRef, traces, state);
  const { beats } = state;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const root = canvas?.parentElement;
    if (!canvas || !ctx || !root) {
      return;
    }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const pace = DAYPART_PACE[daypartOf(new Date().getHours())];
    let sparks = seedSparks(traces.length, SPARKS_PER_TRACE, Math.random);
    let motes: readonly Mote[] = seedMotes(MOTES, Math.random);
    let frame = 0;
    let last = 0;

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.05) * pace;
      last = now;
      const l = live.current;
      const busy = l.mood !== 'idle';
      const ear = listening(l, now);
      noteWords(l, beats.current, now);
      sparks = sparks.map((s) => advanceSpark(s, dt, s.trace === l.hot ? ACTIVE_BOOST : busy ? 1.6 : 1 + ear));
      motes = motes.map((m) => advanceMote(m, dt, busy ? 2.5 : 1 + ear));
      l.spread = easeToward(l.spread, SPREAD[l.mood] - ear * 0.2, dt);
      l.handoffs = l.handoffs.filter((h) => now - h.start < HANDOFF_SECONDS * 1000);
      ctx.setTransform(canvas.width / SIZE, 0, 0, canvas.height / SIZE, 0, 0);
      drawFrame(ctx, {
        sparks,
        motes,
        traces,
        time: now / 1000,
        color: l.color,
        hot: l.hot,
        gate: l.gate,
        spread: l.spread,
        lean: leanOffset(l.towards, ear),
        waves: ringsOf(l, now),
        handoffs: l.handoffs.map((h) => ({ from: h.from, to: h.to, age: (now - h.start) / 1000 })),
        intruders: attackOf(l, now),
        fx: effectsOf(l, now, dots),
      });
    };
    /** Runs only while the map is on screen and motion is allowed; otherwise no frame is requested at all. */
    const sync = () => {
      const run = !reduced.matches && root.dataset['paused'] !== 'true';
      if (run && frame === 0) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      } else if (!run && frame !== 0) {
        cancelAnimationFrame(frame);
        frame = 0;
        if (reduced.matches) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      }
    };

    const sized = new ResizeObserver(() => {
      fitCanvas(canvas);
    });
    sized.observe(canvas);
    fitCanvas(canvas);
    const paused = new MutationObserver(sync);
    paused.observe(root, { attributes: true, attributeFilter: ['data-paused'] });
    reduced.addEventListener('change', sync);
    sync();
    return () => {
      cancelAnimationFrame(frame);
      sized.disconnect();
      paused.disconnect();
      reduced.removeEventListener('change', sync);
    };
  }, [canvasRef, traces, dots, beats]);
}
