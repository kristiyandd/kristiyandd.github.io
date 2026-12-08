import { useState } from 'react';
import { seeded } from '@shared/lib/random';
import { fill } from '@shared/lib/template';
import { draws, driftReport, scaled, type DriftReport } from '../../../domain/drift';
import { clamp, frameOf, type Frame } from '../../../domain/plot';
import { Plot } from '../../Plot';
import { Readings, Slider } from '../../controls';
import type { ExerciseProps } from '../../types';
import type { DriftData } from './schema';
import './style.css';

const three = (v: number) => v.toFixed(3);
const one = (v: number) => v.toFixed(1);
const INSET = 0.2;

interface Samples {
  readonly reference: readonly number[];
  readonly z: readonly number[];
}

function samplesOf(data: DriftData): Samples {
  const reference = scaled(draws(data.count, seeded(data.seeds.reference)), data.reference.mean, data.reference.spread);
  return { reference, z: draws(data.count, seeded(data.seeds.live)) };
}

function reportAt(data: DriftData, samples: Samples, mean: number, spread: number): DriftReport {
  return driftReport(samples.reference, scaled(samples.z, mean, spread), data);
}

function Bar({ frame, x0, x1, value, kind }: { frame: Frame; x0: number; x1: number; value: number; kind: string }) {
  const top = frame.y(value);
  return <rect x={frame.x(x0)} y={top} width={frame.x(x1) - frame.x(x0)} height={frame.y(0) - top} className={kind} />;
}

function binEdges(data: DriftData): (readonly [number, number])[] {
  const width = (data.bins.max - data.bins.min) / data.bins.count;
  return Array.from({ length: data.bins.count }, (_, i) => [
    data.bins.min + i * width,
    data.bins.min + (i + 1) * width,
  ]);
}

function Histograms({ data, report }: { readonly data: DriftData; readonly report: DriftReport }) {
  const frame = frameOf({ x: [data.bins.min, data.bins.max], y: [0, data.yMax], height: 220 });
  const edges = binEdges(data);
  return (
    <Plot frame={frame} label={data.text.histogram} xLabel={data.text.feature} yLabel={data.text.share}>
      {edges.map(([x0, x1], i) => {
        const pad = (x1 - x0) * INSET;
        return (
          <g key={x0}>
            <Bar frame={frame} x0={x0 + pad} x1={x1 - pad} value={report.live[i] ?? 0} kind="atlas-bar-live" />
            <Bar frame={frame} x0={x0} x1={x1} value={report.reference[i] ?? 0} kind="atlas-bar-reference" />
          </g>
        );
      })}
    </Plot>
  );
}

function Terms({ data, report }: { readonly data: DriftData; readonly report: DriftReport }) {
  const top = Math.max(data.floor * 100, ...report.terms);
  const frame = frameOf({ x: [data.bins.min, data.bins.max], y: [0, top], height: 160, ticks: 3 });
  const edges = binEdges(data);
  return (
    <Plot frame={frame} label={data.text.terms} xLabel={data.text.feature} yLabel={data.text.contribution}>
      {edges.map(([x0, x1], i) => {
        const pad = (x1 - x0) * INSET;
        return (
          <Bar key={x0} frame={frame} x0={x0 + pad} x1={x1 - pad} value={report.terms[i] ?? 0} kind="atlas-bar-term" />
        );
      })}
    </Plot>
  );
}

function Gauge({ data, psi }: { readonly data: DriftData; readonly psi: number }) {
  const frame = { ...frameOf({ x: [0, 1], y: [0, 1], height: 70, ticks: 4 }), yTicks: [] };
  const end = frame.x(clamp(psi, 0, 1));
  return (
    <Plot frame={frame} label={fill(data.text.gauge, { psi: three(psi) })} xLabel={data.text.psi}>
      <rect x={frame.left} y={frame.top + 4} width={end - frame.left} height={14} className="atlas-bar-live" />
      <line
        x1={frame.x(data.watch)}
        x2={frame.x(data.watch)}
        y1={frame.top}
        y2={frame.bottom}
        className="atlas-watch"
      />
      <line
        x1={frame.x(data.alert)}
        x2={frame.x(data.alert)}
        y1={frame.top}
        y2={frame.bottom}
        className="atlas-alert"
      />
    </Plot>
  );
}

function Legend({ text }: { readonly text: DriftData['text'] }) {
  return (
    <ul className="atlas-legend m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0">
      <li className="flex items-center gap-2">
        <span className="atlas-key atlas-key-reference" aria-hidden="true" />
        {text.legend.reference}
      </li>
      <li className="flex items-center gap-2">
        <span className="atlas-key atlas-key-live" aria-hidden="true" />
        {text.legend.live}
      </li>
    </ul>
  );
}

export default function DriftExercise({ data, onWin }: ExerciseProps<DriftData>) {
  const { text } = data;
  const [samples] = useState(() => samplesOf(data));
  const [mean, setMean] = useState(data.mean.initial);
  const [spread, setSpread] = useState(data.spread.initial);
  const report = reportAt(data, samples, mean, spread);
  const base = reportAt(data, samples, data.reference.mean, data.reference.spread);

  function apply(nextMean: number, nextSpread: number) {
    setMean(nextMean);
    setSpread(nextSpread);
    const r = reportAt(data, samples, nextMean, nextSpread);
    if (r.crossed) {
      onWin({ psi: three(r.psi), mean: one(nextMean), spread: one(nextSpread) });
    }
  }
  function changeMean(next: number) {
    apply(next, spread);
  }
  function changeSpread(next: number) {
    apply(mean, next);
  }

  const readings = [
    { label: text.psi, value: three(report.psi), good: report.crossed },
    { label: text.alarm, value: text.alarms[report.alarm] },
  ];
  const noise = fill(text.noise, { count: data.count, base: three(base.psi) });

  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <figure className="m-0 grid gap-2">
          <Histograms data={data} report={report} />
          <Legend text={text} />
          <Terms data={data} report={report} />
        </figure>
        <div className="grid min-w-0 gap-3">
          <Slider label={text.mean} range={data.mean} value={mean} format={one} onChange={changeMean} />
          <Slider label={text.spread} range={data.spread} value={spread} format={one} onChange={changeSpread} />
          <Gauge data={data} psi={report.psi} />
          <Readings items={readings} />
          <p className="caption m-0">{noise}</p>
        </div>
      </div>
    </div>
  );
}
