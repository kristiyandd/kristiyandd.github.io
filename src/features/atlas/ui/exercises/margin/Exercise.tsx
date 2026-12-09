import { useState } from 'react';
import { seeded } from '@shared/lib/random';
import { fill } from '@shared/lib/template';
import {
  KERNELS,
  levelLine,
  marginData,
  marginGrid,
  marginReport,
  type Kernel,
  type Labelled,
  type MarginCell,
  type MarginReport,
  type MarginSpec,
  type SvmSetting,
} from '../../../domain/margin';
import { frameOf, type Frame } from '../../../domain/plot';
import { ClipArea, Legend, Plot } from '../../Plot';
import { Choices, Readings, Slider } from '../../controls';
import type { ExerciseProps } from '../../types';
import type { MarginData } from './schema';
import './style.css';

const percent = (v: number) => `${(v * 100).toFixed(1)}%`;
const power = (v: number) => String(Number((10 ** v).toPrecision(2)));
const classOf = (label: 1 | -1) => (label === 1 ? 'mg-plus' : 'mg-minus');
const keyOf = (x: readonly [number, number]) => `${String(x[0])}-${String(x[1])}`;

interface Fit {
  readonly setting: SvmSetting;
  readonly report: MarginReport;
  readonly cells: readonly MarginCell[];
}

interface Sets {
  readonly train: Labelled[];
  readonly validation: Labelled[];
}

function fitOf(data: MarginData, sets: Sets, setting: SvmSetting): Fit {
  const report = marginReport(sets, setting, { target: data.target, maxLogC: data.maxLogC });
  return { setting, report, cells: marginGrid(report.model, data.box, data.view) };
}

function Regions({ frame, data, cells }: { frame: Frame; data: MarginData; cells: readonly MarginCell[] }) {
  const w = (data.box.x[1] - data.box.x[0]) / data.view.columns;
  const h = (data.box.y[1] - data.box.y[0]) / data.view.rows;
  return (
    <g>
      {cells.map((c) => (
        <rect
          key={keyOf([c.x, c.y])}
          x={frame.x(c.x)}
          y={frame.y(c.y + h)}
          width={frame.x(c.x + w) - frame.x(c.x)}
          height={frame.y(c.y) - frame.y(c.y + h)}
          className={`mg-cell ${classOf(c.label)}`}
        />
      ))}
    </g>
  );
}

function Lines({ frame, data, report }: { frame: Frame; data: MarginData; report: MarginReport }) {
  const levels = [
    { level: 0, cls: 'mg-boundary' },
    { level: 1, cls: 'mg-margin' },
    { level: -1, cls: 'mg-margin' },
  ];
  const lines = levels.flatMap((l) => {
    const line = levelLine(report.model, l.level, data.box);
    return line ? [{ ...l, line }] : [];
  });
  return (
    <ClipArea frame={frame}>
      {lines.map(({ level, cls, line: [a, b] }) => (
        <line key={level} x1={frame.x(a[0])} y1={frame.y(a[1])} x2={frame.x(b[0])} y2={frame.y(b[1])} className={cls} />
      ))}
    </ClipArea>
  );
}

function Dots({ frame, points, held }: { frame: Frame; points: readonly Labelled[]; held: boolean }) {
  const kind = held ? 'mg-held' : 'mg-dot';
  return (
    <g>
      {points.map((p) => (
        <circle
          key={keyOf(p.x)}
          cx={frame.x(p.x[0])}
          cy={frame.y(p.x[1])}
          r={held ? 3.5 : 3}
          className={`${kind} ${classOf(p.label)}`}
        />
      ))}
    </g>
  );
}

function Support({ frame, report }: { frame: Frame; report: MarginReport }) {
  return (
    <g>
      {report.model.support.map((v) => (
        <circle key={keyOf(v.x)} cx={frame.x(v.x[0])} cy={frame.y(v.x[1])} r={6} className="mg-support" />
      ))}
    </g>
  );
}

function Chart({ data, sets, fit }: { data: MarginData; sets: Sets; fit: Fit }) {
  const { text } = data;
  const { report } = fit;
  const frame = frameOf({ x: data.box.x, y: data.box.y });
  const legend = [
    { cls: 'mg-key-boundary', label: text.legend.boundary },
    ...(report.width === null ? [] : [{ cls: 'mg-key-margin', label: text.legend.margin }]),
  ];
  return (
    <figure className="m-0 grid gap-2">
      <Plot frame={frame} label={text.plot} xLabel={text.xLabel} yLabel={text.yLabel}>
        <Regions frame={frame} data={data} cells={fit.cells} />
        <Lines frame={frame} data={data} report={report} />
        <Support frame={frame} report={report} />
        <Dots frame={frame} points={sets.train} held={false} />
        <Dots frame={frame} points={sets.validation} held />
      </Plot>
      <ul className="atlas-legend m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0">
        <li className="flex items-center gap-2">
          <span className="mg-swatch mg-minus" aria-hidden="true" />
          {text.legend.minus}
        </li>
        <li className="flex items-center gap-2">
          <span className="mg-swatch mg-plus" aria-hidden="true" />
          {text.legend.plus}
        </li>
        <li className="flex items-center gap-2">
          <span className="mg-swatch mg-ring" aria-hidden="true" />
          {text.legend.held}
        </li>
        <li className="flex items-center gap-2">
          <span className="mg-swatch mg-ring mg-ring-support" aria-hidden="true" />
          {text.legend.support}
        </li>
      </ul>
      <Legend items={legend} />
    </figure>
  );
}

export default function MarginExercise({ data, onWin }: ExerciseProps<MarginData>) {
  const { text } = data;
  const [sets] = useState(() => {
    const spec: MarginSpec = data;
    return marginData(spec, seeded(data.seed));
  });
  const [fit, setFit] = useState<Fit>(() =>
    fitOf(data, sets, { kernel: data.initialKernel, logC: data.logC.initial, logGamma: data.logGamma.initial }),
  );
  const { setting, report } = fit;

  function choose(next: SvmSetting) {
    const f = fitOf(data, sets, next);
    setFit(f);
    if (f.report.reached) {
      onWin({
        accuracy: percent(f.report.validationAccuracy),
        kernel: text.kernels[next.kernel],
        c: power(next.logC),
        support: String(f.report.supportVectors),
      });
    }
  }
  function setKernel(kernel: Kernel) {
    choose({ ...setting, kernel });
  }
  function setLogC(logC: number) {
    choose({ ...setting, logC });
  }
  function setLogGamma(logGamma: number) {
    choose({ ...setting, logGamma });
  }

  const readings = [
    { label: text.train, value: percent(report.trainAccuracy) },
    { label: text.validation, value: percent(report.validationAccuracy), good: report.reached },
    { label: text.support, value: String(report.supportVectors) },
    { label: text.width, value: report.width === null ? text.none : report.width.toFixed(2) },
  ];
  const gamma =
    setting.kernel === 'rbf' ? (
      <Slider label={text.gamma} range={data.logGamma} value={setting.logGamma} format={power} onChange={setLogGamma} />
    ) : null;
  const note = fill(text.note, {
    train: sets.train.length,
    validation: sets.validation.length,
    noise: `${String(Math.round(data.noise * 100))}%`,
  });

  const choices = KERNELS.map((k) => ({ value: k, name: data.text.kernels[k] }));
  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Chart data={data} sets={sets} fit={fit} />
        <div className="grid min-w-0 gap-3">
          <Choices label={data.text.kernel} options={choices} value={setting.kernel} onPick={setKernel} />
          <Slider label={text.c} range={data.logC} value={setting.logC} format={power} onChange={setLogC} />
          {gamma}
          <Readings items={readings} />
          <p className="caption m-0">{note}</p>
        </div>
      </div>
    </div>
  );
}
