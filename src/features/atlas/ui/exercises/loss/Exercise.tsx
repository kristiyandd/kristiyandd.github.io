import { useState } from 'react';
import { seeded } from '@shared/lib/random';
import { fill } from '@shared/lib/template';
import { LOSSES, lossReport, type LossKind, type LossReport, type LossSetting } from '../../../domain/loss';
import { frameOf } from '../../../domain/plot';
import { scatter } from '../../../domain/regression';
import { ClipArea, FitLine, Legend, Plot } from '../../Plot';
import { Choices, Readings, Slider } from '../../controls';
import type { ExerciseProps } from '../../types';
import type { LossData } from './schema';
import './style.css';

const two = (v: number) => v.toFixed(2);
const whole = (v: number) => (v > 0 ? `+${String(v)}` : String(v));
const signedPercent = (v: number) => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(1)}%`;

function Chart({ data, report }: { data: LossData; report: LossReport }) {
  const { text } = data;
  const frame = frameOf({ x: [data.xMin, data.xMax], y: data.view.y });
  const span = { frame, x0: data.xMin, x1: data.xMax };
  const [ox, oy] = report.outlier;
  const legend = [
    { cls: 'atlas-line-yours', label: text.legend.fit },
    { cls: 'ls-truth', label: text.legend.truth },
  ];
  return (
    <figure className="m-0 grid gap-2">
      <Plot frame={frame} label={text.plot} xLabel="x" yLabel="y">
        <ClipArea frame={frame}>
          <FitLine {...span} line={data.truth} kind="ls-truth" />
          <FitLine {...span} line={report.line} kind="atlas-line-yours" />
        </ClipArea>
        {report.points.slice(0, -1).map(([x, y]) => (
          <circle key={`${String(x)}-${String(y)}`} cx={frame.x(x)} cy={frame.y(y)} r={4} className="atlas-dot" />
        ))}
        <circle cx={frame.x(ox)} cy={frame.y(oy)} r={5} className="atlas-dot atlas-dot-alert" />
      </Plot>
      <Legend items={legend} />
    </figure>
  );
}

export default function LossExercise({ data, onWin }: ExerciseProps<LossData>) {
  const { text } = data;
  const [scene] = useState(() => ({
    clean: scatter(data, seeded(data.seed)),
    truth: data.truth,
    outlierX: data.outlierX,
  }));
  const [setting, setSetting] = useState<LossSetting>({
    kind: data.initialLoss,
    delta: data.delta.initial,
    offset: data.offset.initial,
  });
  const report = lossReport(scene, setting, data.goal);

  function choose(next: LossSetting) {
    setSetting(next);
    const r = lossReport(scene, next, data.goal);
    if (r.reached) {
      onWin({
        loss: text.losses[next.kind],
        offset: String(Math.abs(next.offset)),
        slope: two(r.line.slope),
        error: signedPercent(r.slopeError),
      });
    }
  }
  function setKind(kind: LossKind) {
    choose({ ...setting, kind });
  }
  function setOffset(offset: number) {
    choose({ ...setting, offset });
  }
  function setDelta(delta: number) {
    choose({ ...setting, delta });
  }

  const readings = [
    { label: text.slope, value: two(report.line.slope) },
    { label: text.slopeError, value: signedPercent(report.slopeError), good: report.reached },
    { label: text.intercept, value: two(report.line.intercept) },
    { label: fill(text.value, { loss: text.losses[setting.kind] }), value: two(report.loss) },
  ];
  const note = fill(text.note, {
    count: data.count,
    slope: two(data.truth.slope),
    intercept: two(data.truth.intercept),
    noise: data.noise,
  });

  const choices = LOSSES.map((k) => ({ value: k, name: text.losses[k] }));
  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Chart data={data} report={report} />
        <div className="grid min-w-0 gap-3">
          <Choices label={text.loss} options={choices} value={setting.kind} onPick={setKind} columns="grid-cols-3" />
          <Slider label={text.offset} range={data.offset} value={setting.offset} format={whole} onChange={setOffset} />
          <Slider label={text.delta} range={data.delta} value={setting.delta} format={two} onChange={setDelta} />
          <Readings items={readings} />
          <p className="caption m-0">{note}</p>
        </div>
      </div>
    </div>
  );
}
