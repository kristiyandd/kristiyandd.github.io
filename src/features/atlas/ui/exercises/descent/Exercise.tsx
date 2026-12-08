import { useState } from 'react';
import { fill } from '@shared/lib/template';
import { descentReport, type DescentReport, type DescentSpec, type Theta } from '../../../domain/descent';
import { clamp, frameOf, type Frame } from '../../../domain/plot';
import { ClipArea, Plot } from '../../Plot';
import { Readings, Slider } from '../../controls';
import type { ExerciseProps } from '../../types';
import type { DescentData } from './schema';
import './style.css';

const FAR = 1e3;

const rateText = (v: number) => v.toFixed(3);

/** Losses span many orders of magnitude, so small and huge ones switch to scientific notation. */
function lossText(v: number): string {
  return v !== 0 && (Math.abs(v) < 0.01 || Math.abs(v) >= 1e4) ? v.toExponential(1) : v.toFixed(3);
}

function polyline(frame: Frame, points: readonly Theta[]): string {
  return points
    .map(([x, y]) => `${String(frame.x(clamp(x, -FAR, FAR)))},${String(frame.y(clamp(y, -FAR, FAR)))}`)
    .join(' ');
}

function Contours({ frame, data }: { readonly frame: Frame; readonly data: DescentData }) {
  const [a, b] = data.curvature;
  const cx = frame.x(0);
  const cy = frame.y(0);
  return (
    <g className="descent-contour">
      {data.levels.map((c) => (
        <ellipse
          key={c}
          cx={cx}
          cy={cy}
          rx={frame.x(Math.sqrt((2 * c) / a)) - cx}
          ry={cy - frame.y(Math.sqrt((2 * c) / b))}
        />
      ))}
    </g>
  );
}

function PathChart({ data, report }: { readonly data: DescentData; readonly report: DescentReport }) {
  const { text } = data;
  const frame = frameOf({ x: data.view.x, y: data.view.y });
  const [s1, s2] = data.start;
  return (
    <Plot frame={frame} label={text.path} xLabel={text.theta1} yLabel={text.theta2}>
      <ClipArea frame={frame}>
        <Contours frame={frame} data={data} />
        <polyline points={polyline(frame, report.path)} className="descent-path" />
      </ClipArea>
      <circle cx={frame.x(s1)} cy={frame.y(s2)} r={4} className="atlas-dot" />
      <circle cx={frame.x(0)} cy={frame.y(0)} r={4} className="atlas-dot atlas-dot-alert" />
    </Plot>
  );
}

function CurveChart({ data, report }: { readonly data: DescentData; readonly report: DescentReport }) {
  const { text } = data;
  const [lo, hi] = data.logRange;
  const frame = frameOf({ x: [0, data.budget], y: [lo, hi] });
  const logs: Theta[] = report.losses.map((l, i) => [i, clamp(Math.log10(Math.max(l, 1e-300)), lo - 1, hi + 1)]);
  const goal = Math.log10(data.target);
  return (
    <Plot frame={frame} label={text.curve} xLabel={text.stepAxis} yLabel={text.lossAxis}>
      <ClipArea frame={frame}>
        <line x1={frame.left} x2={frame.right} y1={frame.y(goal)} y2={frame.y(goal)} className="descent-target" />
        <polyline points={polyline(frame, logs)} className="descent-path" />
      </ClipArea>
    </Plot>
  );
}

export default function DescentExercise({ data, onWin }: ExerciseProps<DescentData>) {
  const { text } = data;
  const spec: DescentSpec = {
    bowl: { curvature: data.curvature },
    start: data.start,
    budget: data.budget,
    target: data.target,
  };
  const [rate, setRate] = useState(data.rate.initial);
  const report = descentReport(spec, rate);

  function changeRate(next: number) {
    setRate(next);
    const r = descentReport(spec, next);
    if (r.reachedAt !== null) {
      onWin({ rate: rateText(next), steps: String(r.reachedAt) });
    }
  }

  const steep = report.factors[1];
  const readings = [
    { label: fill(text.final, { n: data.budget }), value: lossText(report.final), good: report.outcome === 'reached' },
    { label: text.reached, value: report.reachedAt === null ? text.never : String(report.reachedAt) },
    { label: text.factor, value: steep.toFixed(2) },
  ];
  const status = fill(text.outcome[report.outcome], { limit: report.limit.toFixed(2) });
  const zigzag = steep < 0 ? <p className="caption m-0">{text.zigzag}</p> : null;

  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-2">
        <PathChart data={data} report={report} />
        <CurveChart data={data} report={report} />
      </div>
      <div className="mt-4 grid min-w-0 gap-3">
        <Slider label={text.rate} range={data.rate} value={rate} format={rateText} onChange={changeRate} />
        <Readings items={readings} />
        <p className="m-0" role="status">
          {status}
        </p>
        {zigzag}
      </div>
    </div>
  );
}
