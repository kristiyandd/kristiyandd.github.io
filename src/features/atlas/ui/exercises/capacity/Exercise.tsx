import { useState } from 'react';
import { seeded } from '@shared/lib/random';
import {
  capacityReport,
  capacitySets,
  evalPoly,
  scoreDegrees,
  truth,
  type CapacitySets,
  type DegreeScore,
  type Poly,
} from '../../../domain/capacity';
import { clamp, frameOf, pathOf } from '../../../domain/plot';
import { ClipArea, Legend, Plot } from '../../Plot';
import { Readings, Slider } from '../../controls';
import type { ExerciseProps } from '../../types';
import type { CapacityData } from './schema';
import './style.css';

const three = (v: number) => v.toFixed(3);
const whole = (v: number) => v.toFixed(0);
const CURVE_STEPS = 120;

function curve(f: (x: number) => number): [number, number][] {
  return Array.from({ length: CURVE_STEPS + 1 }, (_, i) => [i / CURVE_STEPS, f(i / CURVE_STEPS)]);
}

function FitChart({ data, sets, poly }: { data: CapacityData; sets: CapacitySets; poly: Poly }) {
  const { text } = data;
  const frame = frameOf({ x: [0, 1], y: data.yRange });
  const fit = pathOf(
    frame,
    curve((x) => clamp(evalPoly(poly, x), data.yRange[0] - 1, data.yRange[1] + 1)),
  );
  const legend = [
    { cls: 'atlas-line-yours', label: text.legend.fit },
    { cls: 'atlas-line-squares', label: text.legend.truth },
    { cls: 'atlas-cap-train', label: text.legend.train },
    { cls: 'atlas-cap-validation', label: text.legend.validation },
  ];
  return (
    <figure className="m-0 grid gap-2">
      <Plot frame={frame} label={text.fitPlot} xLabel="x" yLabel="y">
        <ClipArea frame={frame}>
          <path d={pathOf(frame, curve(truth))} className="atlas-line atlas-line-squares atlas-cap-path" />
          <path d={fit} className="atlas-line atlas-line-yours atlas-cap-path" />
        </ClipArea>
        {sets.validation.map(([x, y]) => (
          <circle key={`v${String(x)}`} cx={frame.x(x)} cy={frame.y(y)} r={4} className="atlas-cap-ring" />
        ))}
        {sets.train.map(([x, y]) => (
          <circle key={`t${String(x)}`} cx={frame.x(x)} cy={frame.y(y)} r={4} className="atlas-dot" />
        ))}
      </Plot>
      <Legend items={legend} />
    </figure>
  );
}

interface ErrorChartProps {
  readonly data: CapacityData;
  readonly tried: readonly DegreeScore[];
  readonly degree: number;
}

function ErrorChart({ data, tried, degree }: ErrorChartProps) {
  const { text } = data;
  const [lo, hi] = data.logRange;
  const frame = frameOf({ x: [data.degree.min, data.degree.max], y: data.logRange });
  const log = (v: number) => clamp(Math.log10(Math.max(v, 1e-12)), lo, hi);
  const train = tried.map((s) => [s.degree, log(s.train)] as const);
  const validation = tried.map((s) => [s.degree, log(s.validation)] as const);
  return (
    <figure className="m-0 grid gap-2">
      <Plot frame={frame} label={text.errorPlot} xLabel={text.degreeAxis} yLabel={text.errorAxis}>
        <line x1={frame.x(degree)} x2={frame.x(degree)} y1={frame.top} y2={frame.bottom} className="atlas-cap-now" />
        <path d={pathOf(frame, train)} className="atlas-line atlas-cap-train atlas-cap-path" />
        <path d={pathOf(frame, validation)} className="atlas-line atlas-cap-validation atlas-cap-path" />
        {train.map(([x, y]) => (
          <circle key={`t${String(x)}`} cx={frame.x(x)} cy={frame.y(y)} r={3} className="atlas-dot" />
        ))}
        {validation.map(([x, y]) => (
          <circle key={`v${String(x)}`} cx={frame.x(x)} cy={frame.y(y)} r={3} className="atlas-cap-ring" />
        ))}
      </Plot>
      <p className="caption m-0">{text.tried}</p>
    </figure>
  );
}

export default function CapacityExercise({ data, onWin }: ExerciseProps<CapacityData>) {
  const { text } = data;
  const [sets] = useState(() => capacitySets(data, seeded(data.seed)));
  const [scores] = useState(() => scoreDegrees(sets, data.degree.max));
  const [degree, setDegree] = useState(data.degree.initial);
  const [seen, setSeen] = useState<readonly number[]>([data.degree.initial]);
  const report = capacityReport(scores, degree);
  const tried = scores.filter((s) => seen.includes(s.degree));

  function choose(next: number) {
    setDegree(next);
    setSeen((prev) => (prev.includes(next) ? prev : [...prev, next]));
    const r = capacityReport(scores, next);
    if (r?.reached === true) {
      onWin({ degree: whole(next), validation: three(r.current.validation) });
    }
  }

  if (!report) {
    return null;
  }
  const readings = [
    { label: text.train, value: three(report.current.train) },
    { label: text.validation, value: three(report.current.validation), good: report.reached },
    { label: text.gap, value: three(report.gap) },
  ];

  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <FitChart data={data} sets={sets} poly={report.current.poly} />
        <div className="grid min-w-0 gap-3">
          <Slider label={text.degree} range={data.degree} value={degree} format={whole} onChange={choose} />
          <Readings items={readings} />
          <ErrorChart data={data} tried={tried} degree={degree} />
        </div>
      </div>
    </div>
  );
}
