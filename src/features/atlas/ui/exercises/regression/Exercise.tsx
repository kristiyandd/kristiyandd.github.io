import { useState } from 'react';
import { seeded } from '@shared/lib/random';
import { fill } from '@shared/lib/template';
import { frameOf, type Frame } from '../../../domain/plot';
import {
  predict,
  regressionReport,
  scatter,
  type Line,
  type Point,
  type RegressionReport,
} from '../../../domain/regression';
import { ClipArea, Legend, Plot } from '../../Plot';
import { Readings, Slider, Switch } from '../../controls';
import type { ExerciseProps } from '../../types';
import type { RegressionData } from './schema';

const two = (v: number) => v.toFixed(2);

function FitLine({ frame, line, x0, x1, kind }: { frame: Frame; line: Line; x0: number; x1: number; kind: string }) {
  return (
    <line
      x1={frame.x(x0)}
      y1={frame.y(predict(line, x0))}
      x2={frame.x(x1)}
      y2={frame.y(predict(line, x1))}
      className={`atlas-line atlas-line-${kind}`}
    />
  );
}

function Gaps({ frame, points, line }: { frame: Frame; points: readonly Point[]; line: Line }) {
  return (
    <g className="atlas-gap">
      {points.map(([x, y]) => (
        <line
          key={`${String(x)}-${String(y)}`}
          x1={frame.x(x)}
          x2={frame.x(x)}
          y1={frame.y(y)}
          y2={frame.y(predict(line, x))}
        />
      ))}
    </g>
  );
}

interface ChartProps {
  readonly data: RegressionData;
  readonly report: RegressionReport;
  readonly hand: Line;
  readonly showBest: boolean;
  readonly outlier: boolean;
}

function Chart({ data, report, hand, showBest, outlier }: ChartProps) {
  const { text } = data;
  const frame = frameOf({ x: [data.xMin, data.xMax], y: [0, data.yMax] });
  const span = { frame, x0: data.xMin, x1: data.xMax };
  function dotClass(i: number) {
    return outlier && i === report.points.length - 1 ? 'atlas-dot atlas-dot-alert' : 'atlas-dot';
  }
  const legend = [
    { cls: 'atlas-line-yours', label: text.legend.yours },
    ...(showBest ? [{ cls: 'atlas-line-squares', label: text.legend.squares }] : []),
    ...(report.robust ? [{ cls: 'atlas-line-absolute', label: text.legend.absolute }] : []),
  ];
  return (
    <figure className="m-0 grid gap-2">
      <Plot frame={frame} label={text.plot} xLabel="x" yLabel="y">
        <ClipArea frame={frame}>
          <Gaps frame={frame} points={report.points} line={hand} />
          {showBest ? <FitLine {...span} line={report.best} kind="squares" /> : null}
          {report.robust ? <FitLine {...span} line={report.robust} kind="absolute" /> : null}
          <FitLine {...span} line={hand} kind="yours" />
        </ClipArea>
        {report.points.map(([x, y], i) => (
          <circle key={`${String(x)}-${String(y)}`} cx={frame.x(x)} cy={frame.y(y)} r={4} className={dotClass(i)} />
        ))}
      </Plot>
      <Legend items={legend} />
    </figure>
  );
}

export default function RegressionExercise({ data, onWin }: ExerciseProps<RegressionData>) {
  const { text } = data;
  const [clean] = useState(() => scatter(data, seeded(data.seed)));
  const [hand, setHand] = useState<Line>({ slope: data.slope.initial, intercept: data.intercept.initial });
  const [outlier, setOutlier] = useState(false);
  const [reveal, setReveal] = useState(false);
  const report = regressionReport(clean, outlier ? data.outlier : null, hand, data.tolerance);

  function place(next: Line, withOutlier: boolean) {
    setHand(next);
    setOutlier(withOutlier);
    const r = regressionReport(clean, withOutlier ? data.outlier : null, next, data.tolerance);
    if (r.close) {
      onWin({ yours: two(r.yours), best: two(r.bestMse) });
    }
  }
  function setSlope(slope: number) {
    place({ ...hand, slope }, outlier);
  }
  function setIntercept(intercept: number) {
    place({ ...hand, intercept }, outlier);
  }
  function toggleOutlier(on: boolean) {
    place(hand, on);
  }

  const shift = fill(text.shift, {
    clean: two(report.clean.slope),
    dirty: two(report.best.slope),
    robust: two(report.robust?.slope ?? report.best.slope),
  });
  const readings = [
    { label: text.yours, value: two(report.yours), good: report.close },
    { label: text.best, value: two(report.bestMse) },
    { label: text.r2, value: two(report.r2) },
  ];

  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Chart data={data} report={report} hand={hand} showBest={reveal || outlier} outlier={outlier} />
        <div className="grid min-w-0 gap-3">
          <Slider label={text.slope} range={data.slope} value={hand.slope} format={two} onChange={setSlope} />
          <Slider
            label={text.intercept}
            range={data.intercept}
            value={hand.intercept}
            format={two}
            onChange={setIntercept}
          />
          <Switch label={text.outlier} checked={outlier} onChange={toggleOutlier} />
          <Switch label={text.reveal} checked={reveal} onChange={setReveal} />
          <Readings items={readings} />
          {outlier ? <p className="caption m-0">{shift}</p> : null}
        </div>
      </div>
    </div>
  );
}
