import { useState } from 'react';
import { fill } from '@shared/lib/template';
import {
  epochOrders,
  logLoss,
  minibatchData as makeMinibatchData,
  minibatchReport,
  optimum,
  type MinibatchReport,
  type MinibatchSpec,
} from '../../../domain/minibatch';
import { clamp, frameOf, pathOf } from '../../../domain/plot';
import { ClipArea, Legend, Plot } from '../../Plot';
import { Choices, Readings, Slider } from '../../controls';
import type { ExerciseProps } from '../../types';
import type { MinibatchData } from './schema';
import './style.css';

const rateText = (v: number) => (10 ** v).toPrecision(2);
const lossText = (v: number) => v.toFixed(3);

interface Setting {
  readonly batch: number;
  readonly log: number;
}

function Chart({ data, report }: { data: MinibatchData; report: MinibatchReport }) {
  const { text } = data;
  const [lo, hi] = data.view.y;
  const frame = frameOf({ x: [0, data.train * data.epochs], y: data.view.y });
  const points = report.curve.map(([x, y]) => [x, clamp(y, lo - 1, hi + 1)] as const);
  const legend = [
    { cls: 'mb-run', label: text.legend.run },
    { cls: 'mb-target', label: text.legend.target },
  ];
  return (
    <figure className="m-0 grid gap-2">
      <Plot frame={frame} label={text.plot} xLabel={text.xLabel} yLabel={text.yLabel}>
        <ClipArea frame={frame}>
          <line
            x1={frame.left}
            x2={frame.right}
            y1={frame.y(report.target)}
            y2={frame.y(report.target)}
            className="mb-target"
          />
          <path d={pathOf(frame, points)} className="mb-run" />
        </ClipArea>
      </Plot>
      <Legend items={legend} />
    </figure>
  );
}

function specOf(data: MinibatchData): MinibatchSpec {
  return {
    train: data.train,
    validation: data.validation,
    centres: data.centres,
    spread: data.spread,
    epochs: data.epochs,
    checks: data.checks,
  };
}

export default function MinibatchExercise({ data, onWin }: ExerciseProps<MinibatchData>) {
  const { text } = data;
  const [world] = useState(() => {
    const sets = makeMinibatchData(specOf(data), data.seed);
    const orders = epochOrders(data.train, data.epochs, data.seed);
    const goal = { best: logLoss(optimum(sets.train), sets.validation), factor: data.factor, checks: data.checks };
    return { sets, orders, goal };
  });
  function measure(s: Setting): MinibatchReport {
    return minibatchReport(world.sets, world.orders, { batch: s.batch, rate: 10 ** s.log }, world.goal);
  }
  const [state, setState] = useState(() => {
    const setting: Setting = { batch: data.initialBatch, log: data.rate.initial };
    return { setting, report: measure(setting) };
  });
  const { setting, report } = state;

  function choose(next: Setting) {
    const r = measure(next);
    setState({ setting: next, report: r });
    if (r.reached) {
      onWin({
        batch: String(next.batch),
        rate: rateText(next.log),
        loss: lossText(r.final),
        updates: String(r.updates),
      });
    }
  }
  function setBatch(batch: number) {
    choose({ ...setting, batch });
  }
  function setLog(log: number) {
    choose({ ...setting, log });
  }

  const readings = [
    { label: text.perEpoch, value: String(report.perEpoch) },
    { label: text.updates, value: String(report.updates) },
    { label: text.final, value: lossText(report.final), good: report.reached },
    { label: text.target, value: lossText(report.target) },
  ];
  const note = fill(text.note, {
    train: data.train,
    validation: data.validation,
    epochs: data.epochs,
    best: lossText(world.goal.best),
  });

  const choices = data.batches.map((b) => ({ value: b, name: String(b) }));
  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Chart data={data} report={report} />
        <div className="grid min-w-0 gap-3">
          <Choices
            label={data.text.batch}
            options={choices}
            value={setting.batch}
            onPick={setBatch}
            columns="grid-cols-5"
          />
          <Slider label={text.rate} range={data.rate} value={setting.log} format={rateText} onChange={setLog} />
          <Readings items={readings} />
          <p className="caption m-0">{note}</p>
        </div>
      </div>
    </div>
  );
}
