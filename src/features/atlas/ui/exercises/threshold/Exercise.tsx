import { useState } from 'react';
import { seeded } from '@shared/lib/random';
import { frameOf, pathOf } from '../../../domain/plot';
import { histogram, steps, type Confusion } from '../../../domain/scored';
import { thresholdReport, thresholdSamples } from '../../../domain/threshold';
import { Legend, Plot } from '../../Plot';
import { Readings, Slider } from '../../controls';
import type { ExerciseProps } from '../../types';
import type { ThresholdData } from './schema';
import './style.css';

const two = (v: number) => v.toFixed(2);
const percent = (v: number) => `${(v * 100).toFixed(1)}%`;

function roundUp(v: number): number {
  return Math.ceil(v * 10) / 10;
}

interface ChartProps {
  readonly data: ThresholdData;
  readonly bins: ReturnType<typeof histogram>;
  readonly threshold: number;
}

function Chart({ data, bins, threshold }: ChartProps) {
  const { text } = data;
  const top = roundUp(Math.max(...bins.map((b) => Math.max(b.negatives, b.positives))));
  const frame = frameOf({ x: [0, 1], y: [0, top] });
  const legend = [
    { cls: 'atlas-thr-negatives', label: text.legend.negatives },
    { cls: 'atlas-thr-positives', label: text.legend.positives },
    { cls: 'atlas-thr-cut', label: text.legend.threshold },
  ];
  return (
    <figure className="m-0 grid gap-2">
      <Plot frame={frame} label={text.plot} xLabel={text.scoreAxis} yLabel={text.shareAxis}>
        <path d={pathOf(frame, steps(bins, 'negatives'))} className="atlas-line atlas-thr-negatives atlas-thr-path" />
        <path d={pathOf(frame, steps(bins, 'positives'))} className="atlas-line atlas-thr-positives atlas-thr-path" />
        <line
          x1={frame.x(threshold)}
          x2={frame.x(threshold)}
          y1={frame.top}
          y2={frame.bottom}
          className="atlas-thr-cut"
        />
      </Plot>
      <Legend items={legend} />
    </figure>
  );
}

function Matrix({ text, counts }: { text: ThresholdData['text']['matrix']; counts: Confusion }) {
  return (
    <table className="atlas-thr-matrix">
      <caption className="g-label text-left">{text.caption}</caption>
      <thead>
        <tr>
          <th scope="col">{text.corner}</th>
          <th scope="col">{text.calledPositive}</th>
          <th scope="col">{text.calledNegative}</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">{text.actualPositive}</th>
          <td>{counts.tp}</td>
          <td>{counts.fn}</td>
        </tr>
        <tr>
          <th scope="row">{text.actualNegative}</th>
          <td>{counts.fp}</td>
          <td>{counts.tn}</td>
        </tr>
      </tbody>
    </table>
  );
}

export default function ThresholdExercise({ data, onWin }: ExerciseProps<ThresholdData>) {
  const { text } = data;
  const [samples] = useState(() => thresholdSamples(data, seeded(data.seed)));
  const [bins] = useState(() => histogram(samples, data.bins));
  const [threshold, setThreshold] = useState(data.threshold.initial);
  const report = thresholdReport(samples, threshold, data.goal);

  function move(next: number) {
    setThreshold(next);
    const r = thresholdReport(samples, next, data.goal);
    if (r.reached) {
      onWin({ threshold: two(next), recall: percent(r.rates.recall), precision: percent(r.rates.precision) });
    }
  }

  const { rates } = report;
  const readings = [
    { label: text.recall, value: percent(rates.recall), good: rates.recall >= data.goal.recall },
    { label: text.precision, value: percent(rates.precision), good: rates.precision >= data.goal.precision },
    { label: text.f1, value: two(rates.f1) },
    { label: text.accuracy, value: percent(rates.accuracy) },
    { label: text.baseline, value: percent(report.baseline) },
  ];

  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Chart data={data} bins={bins} threshold={threshold} />
        <div className="grid min-w-0 gap-3">
          <Slider label={text.threshold} range={data.threshold} value={threshold} format={two} onChange={move} />
          <Readings items={readings} />
          <Matrix text={text.matrix} counts={report.counts} />
        </div>
      </div>
    </div>
  );
}
