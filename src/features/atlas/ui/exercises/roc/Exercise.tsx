import { useState } from 'react';
import { seeded } from '@shared/lib/random';
import { frameOf, pathOf } from '../../../domain/plot';
import { rocDraws, rocReport, separated, type RocReport } from '../../../domain/roc';
import { histogram, steps } from '../../../domain/scored';
import { ClipArea, Legend, Plot } from '../../Plot';
import { Readings, Slider } from '../../controls';
import type { ExerciseProps } from '../../types';
import type { RocData } from './schema';
import './style.css';

const two = (v: number) => v.toFixed(2);
const three = (v: number) => v.toFixed(3);
const percent = (v: number) => `${(v * 100).toFixed(1)}%`;

function RocChart({ text, report }: { text: RocData['text']; report: RocReport }) {
  const frame = frameOf({ x: [0, 1], y: [0, 1] });
  const [fpr, tpr] = report.point;
  const legend = [
    { cls: 'atlas-roc-curve', label: text.legend.curve },
    { cls: 'atlas-roc-chance', label: text.legend.chance },
    { cls: 'atlas-roc-point', label: text.legend.point },
  ];
  return (
    <figure className="m-0 grid gap-2">
      <Plot frame={frame} label={text.rocPlot} xLabel={text.fprAxis} yLabel={text.tprAxis}>
        <line x1={frame.x(0)} y1={frame.y(0)} x2={frame.x(1)} y2={frame.y(1)} className="atlas-roc-chance" />
        <path d={pathOf(frame, report.curve)} className="atlas-line atlas-roc-curve atlas-roc-path" />
        <circle cx={frame.x(fpr)} cy={frame.y(tpr)} r={6} className="atlas-roc-point" />
      </Plot>
      <Legend items={legend} />
    </figure>
  );
}

interface ScoreChartProps {
  readonly data: RocData;
  readonly bins: ReturnType<typeof histogram>;
  readonly threshold: number;
}

function ScoreChart({ data, bins, threshold }: ScoreChartProps) {
  const { text } = data;
  const top = Math.ceil(Math.max(...bins.map((b) => Math.max(b.negatives, b.positives))) * 10) / 10;
  const frame = frameOf({ x: data.scoreRange, y: [0, top], height: 180 });
  const legend = [
    { cls: 'atlas-roc-negatives', label: text.legend.negatives },
    { cls: 'atlas-roc-positives', label: text.legend.positives },
  ];
  return (
    <figure className="m-0 grid gap-2">
      <Plot frame={frame} label={text.scorePlot} xLabel={text.scoreAxis}>
        <ClipArea frame={frame}>
          <path d={pathOf(frame, steps(bins, 'negatives'))} className="atlas-line atlas-roc-negatives atlas-roc-path" />
          <path d={pathOf(frame, steps(bins, 'positives'))} className="atlas-line atlas-roc-positives atlas-roc-path" />
          <line
            x1={frame.x(threshold)}
            x2={frame.x(threshold)}
            y1={frame.top}
            y2={frame.bottom}
            className="atlas-roc-cut"
          />
        </ClipArea>
      </Plot>
      <Legend items={legend} />
    </figure>
  );
}

export default function RocExercise({ data, onWin }: ExerciseProps<RocData>) {
  const { text } = data;
  const [draws] = useState(() => rocDraws(data.count, seeded(data.seed)));
  const [separation, setSeparation] = useState(data.separation.initial);
  const [threshold, setThreshold] = useState(data.threshold.initial);
  const report = rocReport(draws, separation, threshold, data.goal);
  const bins = histogram(separated(draws, separation), data.bins, data.scoreRange);

  function place(nextSeparation: number, nextThreshold: number) {
    setSeparation(nextSeparation);
    setThreshold(nextThreshold);
    const r = rocReport(draws, nextSeparation, nextThreshold, data.goal);
    if (r.reached) {
      onWin({ auc: three(r.auc), fpr: percent(r.point[0]), tpr: percent(r.point[1]) });
    }
  }
  function changeSeparation(next: number) {
    place(next, threshold);
  }
  function changeThreshold(next: number) {
    place(separation, next);
  }

  const [fpr, tpr] = report.point;
  const readings = [
    { label: text.auc, value: three(report.auc), good: report.auc >= data.goal.auc },
    { label: text.population, value: three(report.population) },
    { label: text.fpr, value: percent(fpr), good: fpr <= data.goal.maxFpr },
    { label: text.tpr, value: percent(tpr), good: tpr >= data.goal.minTpr },
  ];

  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <RocChart text={text} report={report} />
        <div className="grid min-w-0 gap-3">
          <Slider
            label={text.separation}
            range={data.separation}
            value={separation}
            format={two}
            onChange={changeSeparation}
          />
          <Slider
            label={text.threshold}
            range={data.threshold}
            value={threshold}
            format={two}
            onChange={changeThreshold}
          />
          <Readings items={readings} />
          <ScoreChart data={data} bins={bins} threshold={threshold} />
        </div>
      </div>
    </div>
  );
}
