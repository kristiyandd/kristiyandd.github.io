import { useState } from 'react';
import { seeded } from '@shared/lib/random';
import { fill } from '@shared/lib/template';
import {
  costCurve,
  fitLogistic,
  logisticData,
  logisticReport,
  predict,
  scoredBy,
  sliderValues,
  type Model,
} from '../../../domain/logistic';
import { clamp, frameOf, pathOf } from '../../../domain/plot';
import { histogram, steps, type Bin, type Scored } from '../../../domain/scored';
import { ClipArea, Legend, Plot } from '../../Plot';
import { Readings, Slider } from '../../controls';
import type { ExerciseProps } from '../../types';
import type { LogisticData } from './schema';
import './style.css';

const fixed = (digits: number) => (v: number) => v.toFixed(digits);
const two = fixed(2);
const three = fixed(3);
const percent = (v: number) => `${fixed(1)(v * 100)}%`;

/** The tallest histogram bar reaches this height on the probability axis, below the sigmoid's top. */
const BAR_TOP = 0.8;

interface Prepared {
  readonly model: Model;
  readonly scored: readonly Scored[];
  readonly bins: readonly Bin[];
  readonly curve: readonly (readonly [number, number])[];
}

function prepare(data: LogisticData): Prepared {
  const { train, validation } = logisticData(data, seeded(data.seed));
  const model = fitLogistic(train);
  const scored = scoredBy(model, validation);
  const readings = validation.map((c) => ({ score: c.x, positive: c.positive }));
  const bins = histogram(readings, data.bins, data.view.x);
  const curve = costCurve(scored, sliderValues(data.threshold), data.costs);
  return { model, scored, bins, curve };
}

/** The reading at which the model's probability equals the threshold: the cut on the feature itself. */
function cutAt(model: Model, threshold: number): number {
  const t = clamp(threshold, 1e-6, 1 - 1e-6);
  return (Math.log(t / (1 - t)) - model.b) / model.w;
}

function ModelChart({ data, prepared, threshold }: { data: LogisticData; prepared: Prepared; threshold: number }) {
  const { text } = data;
  const [lo, hi] = data.view.x;
  const frame = frameOf({ x: [lo, hi], y: [0, 1] });
  const sigmoid = Array.from({ length: 81 }, (_, i) => {
    const x = lo + ((hi - lo) * i) / 80;
    return [x, predict(prepared.model, x)] as const;
  });
  const tallest = Math.max(...prepared.bins.map((b) => Math.max(b.negatives, b.positives)));
  const scaled = (cls: 'negatives' | 'positives') =>
    steps(prepared.bins, cls).map(([x, y]) => [x, (y / tallest) * BAR_TOP] as const);
  const cut = clamp(cutAt(prepared.model, threshold), lo, hi);
  const legend = [
    { cls: 'lg-sigmoid', label: text.modelLegend.sigmoid },
    { cls: 'lg-healthy', label: text.modelLegend.healthy },
    { cls: 'lg-failing', label: text.modelLegend.failing },
    { cls: 'lg-cut', label: text.modelLegend.cut },
  ];
  return (
    <figure className="m-0 grid gap-2">
      <Plot frame={frame} label={text.model} xLabel={text.xLabel} yLabel={text.pLabel}>
        <path d={pathOf(frame, scaled('negatives'))} className="lg-path lg-healthy" />
        <path d={pathOf(frame, scaled('positives'))} className="lg-path lg-failing" />
        <path d={pathOf(frame, sigmoid)} className="atlas-line lg-path lg-sigmoid" />
        <path
          d={pathOf(frame, [[lo, threshold] as const, [cut, threshold] as const, [cut, 0] as const])}
          className="lg-path lg-cut"
        />
      </Plot>
      <Legend items={legend} />
    </figure>
  );
}

interface CostProps {
  readonly data: LogisticData;
  readonly prepared: Prepared;
  readonly threshold: number;
  readonly cost: number;
  readonly lowest: number;
}

function CostChart({ data, prepared, threshold, cost, lowest }: CostProps) {
  const { text } = data;
  const frame = frameOf({ x: [0, 1], y: data.view.cost });
  const band = lowest * (1 + data.tolerance);
  const legend = [
    { cls: 'lg-cost', label: text.curveLegend.cost },
    { cls: 'lg-band', label: text.curveLegend.band },
  ];
  return (
    <figure className="m-0 grid gap-2">
      <Plot frame={frame} label={text.curve} xLabel={text.thresholdAxis} yLabel={text.costAxis}>
        <ClipArea frame={frame}>
          <path d={pathOf(frame, [[0, band] as const, [1, band] as const])} className="lg-path lg-band" />
          <path d={pathOf(frame, prepared.curve)} className="atlas-line lg-path lg-cost" />
        </ClipArea>
        <circle cx={frame.x(threshold)} cy={frame.y(clamp(cost, ...data.view.cost))} r={4} className="lg-now" />
      </Plot>
      <Legend items={legend} />
    </figure>
  );
}

export default function LogisticExercise({ data, onWin }: ExerciseProps<LogisticData>) {
  const { text } = data;
  const [prepared] = useState(() => prepare(data));
  const [threshold, setThreshold] = useState(data.threshold.initial);
  const goal = { costs: data.costs, tolerance: data.tolerance };
  const report = logisticReport(prepared.scored, threshold, goal);

  function move(next: number) {
    setThreshold(next);
    const r = logisticReport(prepared.scored, next, goal);
    if (r.reached) {
      onWin({ threshold: two(next), cost: three(r.cost), lowest: three(r.lowest), excess: percent(r.excess) });
    }
  }

  const readings = [
    { label: text.cost, value: three(report.cost), good: report.reached },
    { label: text.lowest, value: three(report.lowest) },
    { label: text.excess, value: percent(report.excess), good: report.reached },
    { label: text.missed, value: String(report.counts.fn) },
    { label: text.needless, value: String(report.counts.fp) },
  ];
  const note = fill(text.note, {
    negatives: data.negatives.count,
    positives: data.positives.count,
    fn: data.costs.falseNegative,
    fp: data.costs.falsePositive,
  });

  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-2">
        <ModelChart data={data} prepared={prepared} threshold={threshold} />
        <CostChart data={data} prepared={prepared} threshold={threshold} cost={report.cost} lowest={report.lowest} />
      </div>
      <div className="mt-4 grid min-w-0 gap-3">
        <Slider label={text.threshold} range={data.threshold} value={threshold} format={two} onChange={move} />
        <Readings items={readings} />
        <p className="caption m-0">{note}</p>
      </div>
    </div>
  );
}
