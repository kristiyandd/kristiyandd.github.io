import { useState } from 'react';
import { fill } from '@shared/lib/template';
import {
  batchnormReport,
  MODES,
  START,
  statusOf,
  steps,
  type BatchnormReport,
  type Layer,
  type Mode,
  type Settings,
  type State,
} from '../../../domain/batchnorm';
import { clamp, frameOf, pathOf } from '../../../domain/plot';
import { ClipArea, Legend, Plot } from '../../Plot';
import { Choices, Readings, Slider, type Reading } from '../../controls';
import type { ExerciseProps } from '../../types';
import type { BatchnormData } from './schema';
import './style.css';

const three = (v: number) => v.toFixed(3);
const two = (v: number) => v.toFixed(2);
const whole = (v: number) => String(v);
const WINDOW = 60;

/** The step numbers on the x axis: the last WINDOW steps, or the first WINDOW before there are that many. */
function span(state: State): [number, number] {
  const last = Math.max(state.steps, WINDOW);
  return [last - WINDOW, last];
}

function series(state: State, pick: (i: number) => number): (readonly [number, number])[] {
  const first = state.steps - state.history.length + 1;
  return state.history.map((_, i) => [first + i, pick(i)] as const).filter(([x]) => x >= span(state)[0]);
}

function MeanChart({ data, state }: { data: BatchnormData; state: State }) {
  const { text, view } = data;
  const frame = frameOf({ x: span(state), y: view.mean, height: 200 });
  const running = series(state, (i) => clamp(state.history[i]?.runningMean ?? 0, view.mean[0], view.mean[1]));
  const lo = data.mean * (1 - data.tolerance);
  const hi = data.mean * (1 + data.tolerance);
  return (
    <figure className="m-0 grid gap-2">
      <Plot frame={frame} label={text.meanChart} xLabel={text.stepAxis} yLabel={text.meanAxis}>
        <rect
          x={frame.left}
          y={frame.y(hi)}
          width={frame.right - frame.left}
          height={frame.y(lo) - frame.y(hi)}
          className="bn-band"
        />
        <ClipArea frame={frame}>
          <path d={pathOf(frame, running)} className="bn-running" />
        </ClipArea>
      </Plot>
      <Legend
        items={[
          { cls: 'bn-swatch-running', label: text.legend.running },
          { cls: 'bn-swatch-band', label: fill(text.legend.band, { pct: data.tolerance * 100 }) },
        ]}
      />
    </figure>
  );
}

function OutputChart({ data, state }: { data: BatchnormData; state: State }) {
  const { text, view } = data;
  const frame = frameOf({ x: span(state), y: view.output, height: 200 });
  const bound = (v: number) => clamp(v, view.output[0], view.output[1]);
  const train = series(state, (i) => bound(state.history[i]?.trainOut ?? 0));
  const evals = series(state, (i) => bound(state.history[i]?.evalOut ?? 0));
  return (
    <figure className="m-0 grid gap-2">
      <Plot frame={frame} label={text.outputChart} xLabel={text.stepAxis} yLabel={text.outputAxis}>
        <ClipArea frame={frame}>
          <path d={pathOf(frame, train)} className="bn-train" />
          <path d={pathOf(frame, evals)} className="bn-eval" />
        </ClipArea>
      </Plot>
      <Legend
        items={[
          { cls: 'bn-swatch-train', label: text.legend.train },
          { cls: 'bn-swatch-eval', label: text.legend.eval },
        ]}
      />
    </figure>
  );
}

function readingsOf(text: BatchnormData['text'], state: State, report: BatchnormReport): Reading[] {
  const last = state.history.at(-1);
  const show = (v: number | undefined) => (v === undefined ? text.none : three(v));
  return [
    { label: text.batchMean, value: show(last?.stats.mean) },
    { label: text.batchVar, value: show(last?.stats.biased) },
    { label: text.runningMean, value: three(state.runningMean), good: report.converged },
    { label: text.runningVar, value: three(state.runningVar) },
    { label: text.trainOut, value: show(last?.trainOut) },
    { label: text.evalOut, value: show(last?.evalOut), good: report.steady },
  ];
}

function Stepper({
  text,
  burst,
  actions,
}: {
  text: BatchnormData['text'];
  burst: number;
  actions: { stepOnce: () => void; stepBurst: () => void; reset: () => void };
}) {
  return (
    <div className="g-panel">
      <div className="grid grid-cols-3 gap-2">
        <button type="button" className="g-choice" onClick={actions.stepOnce}>
          {text.step}
        </button>
        <button type="button" className="g-choice" onClick={actions.stepBurst}>
          {fill(text.burst, { n: burst })}
        </button>
        <button type="button" className="g-choice" onClick={actions.reset}>
          {text.reset}
        </button>
      </div>
    </div>
  );
}

export default function BatchnormExercise({ data, onWin }: ExerciseProps<BatchnormData>) {
  const { text } = data;
  const layer: Layer = { stream: { seed: data.seed, mean: data.mean, sd: data.sd }, input: data.input, eps: data.eps };
  const goal = { tolerance: data.tolerance, evalBatches: data.evalBatches };
  const [settings, setSettings] = useState<Settings>({
    batch: data.batch.initial,
    momentum: data.momentum.initial,
    mode: 'train',
  });
  const [state, setState] = useState<State>(START);
  const report = batchnormReport(layer, state, goal);

  function advance(count: number) {
    const next = steps(layer, state, settings, count);
    setState(next);
    const r = batchnormReport(layer, next, goal);
    if (r.reached) {
      onWin({ steps: String(next.steps), mean: three(next.runningMean), batches: String(r.evalCount) });
    }
  }
  function stepOnce() {
    advance(1);
  }
  function stepBurst() {
    advance(data.burst);
  }
  function reset() {
    setState(START);
  }
  function setBatch(batch: number) {
    setSettings({ ...settings, batch });
  }
  function setMomentum(momentum: number) {
    setSettings({ ...settings, momentum });
  }
  function setMode(mode: Mode) {
    setSettings({ ...settings, mode });
  }

  const status = fill(text.status[statusOf(report)], {
    gap: `${two(report.gap * 100)}%`,
    left: Math.max(goal.evalBatches - report.evalCount, 0),
    n: goal.evalBatches,
  });
  const note = fill(text.note, { mean: data.mean, sd: data.sd, input: data.input });

  const choices = MODES.map((m) => ({ value: m, name: text.modes[m] }));
  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-2">
        <MeanChart data={data} state={state} />
        <OutputChart data={data} state={state} />
      </div>
      <div className="mt-4 grid min-w-0 gap-3 @2xl:grid-cols-2">
        <Slider label={text.batch} range={data.batch} value={settings.batch} format={whole} onChange={setBatch} />
        <Slider
          label={text.momentum}
          range={data.momentum}
          value={settings.momentum}
          format={two}
          onChange={setMomentum}
        />
        <Choices label={text.mode} options={choices} value={settings.mode} onPick={setMode} />
        <Stepper text={text} burst={data.burst} actions={{ stepOnce, stepBurst, reset }} />
      </div>
      <div className="mt-3 grid min-w-0 gap-3">
        <Readings items={readingsOf(text, state, report)} />
        <p className="m-0" role="status">
          {status}
        </p>
        <p className="caption m-0">{note}</p>
      </div>
    </div>
  );
}
