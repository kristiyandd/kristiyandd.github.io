import { useId, useState, type MouseEvent } from 'react';
import { seeded } from '@shared/lib/random';
import { fill } from '@shared/lib/template';
import {
  bestInertia,
  blobs,
  hits,
  inertia,
  initialCentres,
  reachedBest,
  runToEnd,
  startRun,
  step,
  tolerance,
  type Init,
  type Limits,
  type RunState,
  type Vec,
} from '../../../domain/clusters';
import { frameOf, type Frame } from '../../../domain/plot';
import { Plot } from '../../Plot';
import { Readings } from '../../controls';
import type { ExerciseProps } from '../../types';
import type { ClustersData } from './schema';
import './style.css';

const one = (v: number) => v.toFixed(1);
const INITS: readonly Init[] = ['random', 'kmeans++'];

interface Ground {
  readonly points: readonly Vec[];
  readonly limits: Limits;
  readonly best: number;
  readonly random: number;
  readonly plusPlus: number;
}

function ground(data: ClustersData): Ground {
  const points = blobs(data.blobs, seeded(data.seed));
  const limits = { tol: tolerance(points, data.tol), maxIter: data.maxIter };
  const ref = { k: data.k, starts: data.starts, seed: data.seed };
  const best = bestInertia(points, { ...ref, init: 'kmeans++' }, limits);
  const target = best * (1 + data.within);
  return {
    points,
    limits,
    best,
    random: hits(points, { ...ref, init: 'random' }, limits, target),
    plusPlus: hits(points, { ...ref, init: 'kmeans++' }, limits, target),
  };
}

function Scatter({
  frame,
  points,
  run,
  label,
}: {
  frame: Frame;
  points: readonly Vec[];
  run: RunState;
  label: string;
}) {
  function pointClass(i: number) {
    const own = run.labels?.[i];
    return own === undefined ? 'km-point' : `km-point km-c${String(own)}`;
  }
  return (
    <Plot frame={frame} label={label}>
      {points.map((p, i) => (
        <circle
          key={`${String(p[0])}-${String(p[1])}`}
          cx={frame.x(p[0])}
          cy={frame.y(p[1])}
          r={3}
          className={pointClass(i)}
        />
      ))}
      {run.centres.map((c, j) => (
        <rect
          key={`c${String(j)}`}
          x={frame.x(c[0]) - 6}
          y={frame.y(c[1]) - 6}
          width={12}
          height={12}
          transform={`rotate(45 ${String(frame.x(c[0]))} ${String(frame.y(c[1]))})`}
          className={`km-centre km-c${String(j)}`}
        />
      ))}
    </Plot>
  );
}

function History({ history, best, text }: { history: readonly number[]; best: number; text: ClustersData['text'] }) {
  const top = Math.max(history[0] ?? best * 2, best) * 1.1;
  const frame = frameOf({ x: [0, Math.max(5, history.length)], y: [0, top], height: 170 });
  const trace = history.map((v, i) => `${String(frame.x(i + 1))},${String(frame.y(v))}`).join(' ');
  return (
    <Plot frame={frame} label={text.history} xLabel={text.historyX} yLabel={text.inertia}>
      <line
        x1={frame.left}
        x2={frame.right}
        y1={frame.y(best)}
        y2={frame.y(best)}
        className="atlas-line atlas-line-squares"
      />
      <polyline points={trace} className="atlas-line atlas-line-yours km-trace" />
      {history.map((v, i) => (
        <circle key={`h${String(i)}`} cx={frame.x(i + 1)} cy={frame.y(v)} r={3} className="atlas-dot" />
      ))}
    </Plot>
  );
}

function InitChoice({ text, value, onPick }: { text: ClustersData['text']; value: Init; onPick: (i: Init) => void }) {
  const id = useId();
  function picked(e: MouseEvent<HTMLButtonElement>) {
    const next = INITS.find((i) => i === e.currentTarget.value);
    if (next) {
      onPick(next);
    }
  }
  const names: Record<Init, string> = { random: text.inits.random, 'kmeans++': text.inits.plusPlus };
  return (
    <div className="g-panel" role="group" aria-labelledby={id}>
      <span id={id} className="g-label">
        {text.init}
      </span>
      <div className="grid grid-cols-2 gap-2">
        {INITS.map((i) => (
          <button key={i} type="button" className="g-choice" value={i} aria-pressed={i === value} onClick={picked}>
            {names[i]}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function ClustersExercise({ data, onWin }: ExerciseProps<ClustersData>) {
  const { text } = data;
  const [g] = useState(() => ground(data));
  const [init, setInit] = useState<Init>(data.initialInit);
  const [start, setStart] = useState(1);
  const [run, setRun] = useState<RunState>(() =>
    startRun(initialCentres(g.points, { k: data.k, init: data.initialInit, start: 1, seed: data.seed })),
  );
  const names: Record<Init, string> = { random: text.inits.random, 'kmeans++': text.inits.plusPlus };

  function begin(nextInit: Init, nextStart: number) {
    setInit(nextInit);
    setStart(nextStart);
    setRun(startRun(initialCentres(g.points, { k: data.k, init: nextInit, start: nextStart, seed: data.seed })));
  }
  function settle(next: RunState) {
    setRun(next);
    if (reachedBest(next, g.best, data.within)) {
      onWin({ start: String(start), init: names[init], inertia: one(next.history.at(-1) ?? 0), best: one(g.best) });
    }
  }
  function advance() {
    settle(step(g.points, run, g.limits));
  }
  function finish() {
    settle(runToEnd(g.points, run, g.limits));
  }
  function restart() {
    begin(init, start + 1);
  }
  function pickInit(next: Init) {
    begin(next, 1);
  }

  const now = run.labels ? inertia(g.points, run.labels, run.centres) : null;
  const reached = reachedBest(run, g.best, data.within);
  const phase = run.done ? text.phase.done : text.phase[run.next];
  const stepLabel = run.next === 'assign' ? text.assign : text.update;
  const frame = frameOf({ x: data.view.x, y: data.view.y });
  const readings = [
    { label: text.start, value: String(start) },
    { label: text.iteration, value: String(run.history.length) },
    { label: text.inertia, value: now === null ? '–' : one(now), good: reached },
    { label: fill(text.best, { starts: data.starts }), value: one(g.best) },
  ];
  const tally = fill(text.tally, { random: g.random, plusPlus: g.plusPlus, starts: data.starts });

  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="grid gap-3">
          <Scatter frame={frame} points={g.points} run={run} label={text.plot} />
          <History history={run.history} best={g.best} text={text} />
        </div>
        <div className="grid min-w-0 gap-3">
          <InitChoice text={text} value={init} onPick={pickInit} />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="g-choice" onClick={advance} disabled={run.done}>
              {stepLabel}
            </button>
            <button type="button" className="g-choice" onClick={finish} disabled={run.done}>
              {text.finish}
            </button>
            <button type="button" className="g-choice col-span-2" onClick={restart}>
              {text.restart}
            </button>
          </div>
          <p className="caption m-0" aria-live="polite">
            {phase}
          </p>
          <Readings items={readings} />
          <p className="caption m-0">{tally}</p>
        </div>
      </div>
    </div>
  );
}
