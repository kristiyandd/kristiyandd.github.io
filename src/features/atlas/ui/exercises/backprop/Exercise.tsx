import { useState } from 'react';
import { fill } from '@shared/lib/template';
import {
  backwardPass,
  errorSweep,
  forwardPass,
  gradientReport,
  zoneOf,
  type Backward,
  type GradientReport,
  type Pass,
  type Sample,
  type Weights,
} from '../../../domain/backprop';
import { clamp, frameOf, pathOf } from '../../../domain/plot';
import { ClipArea, Legend, Plot } from '../../Plot';
import { Choices, Readings, Slider } from '../../controls';
import type { ExerciseProps } from '../../types';
import type { BackpropData } from './schema';
import './style.css';

type Direction = 'forward' | 'backward';

const DIRECTIONS: readonly Direction[] = ['forward', 'backward'];

const hText = (logH: number) => `1e${String(logH)}`;
const num = (v: number) => v.toFixed(3);
const sci = (v: number) => (v === 0 ? '0' : v.toExponential(1));
const LOG_FLOOR = -16;
const log10 = (v: number) => (v > 0 ? Math.log10(v) : LOG_FLOOR);

interface Edge {
  readonly param: keyof Weights;
  readonly from: readonly [number, number];
  readonly to: readonly [number, number];
}

const IN: readonly (readonly [number, number])[] = [
  [40, 60],
  [40, 170],
];
const HID: readonly (readonly [number, number])[] = [
  [200, 60],
  [200, 170],
];
const OUT: readonly [number, number] = [350, 115];
const EDGES: readonly Edge[] = [
  { param: 'w11', from: IN[0] ?? [0, 0], to: HID[0] ?? [0, 0] },
  { param: 'w12', from: IN[1] ?? [0, 0], to: HID[0] ?? [0, 0] },
  { param: 'w21', from: IN[0] ?? [0, 0], to: HID[1] ?? [0, 0] },
  { param: 'w22', from: IN[1] ?? [0, 0], to: HID[1] ?? [0, 0] },
  { param: 'v1', from: HID[0] ?? [0, 0], to: OUT },
  { param: 'v2', from: HID[1] ?? [0, 0], to: OUT },
];

/**
 * Where along an edge its label sits. The crossing weights sit on the input side, clear of the hidden nodes and their
 * bias labels.
 */
const AT: Readonly<Record<string, number>> = { w11: 0.3, w12: 0.35, w21: 0.35, w22: 0.3, v1: 0.5, v2: 0.5 };

function edgeLabel(direction: Direction, param: keyof Weights, w: Weights, back: Backward): string {
  return direction === 'forward' ? `${param} ${num(w[param])}` : `∂${param} ${num(back.grads[param])}`;
}

interface NodeView {
  readonly at: readonly [number, number];
  readonly name: string;
  readonly value: number;
  readonly bias?: keyof Weights;
}

function nodes(direction: Direction, sample: Sample, pass: Pass, back: Backward): NodeView[] {
  const forward = direction === 'forward';
  const hidden = (j: 0 | 1): NodeView => ({
    at: HID[j] ?? [0, 0],
    name: forward ? `h${String(j + 1)}` : `∂z${String(j + 1)}`,
    value: forward ? pass.h[j] : back.dz[j],
    bias: j === 0 ? 'b1' : 'b2',
  });
  return [
    { at: IN[0] ?? [0, 0], name: 'x1', value: sample.x[0] },
    { at: IN[1] ?? [0, 0], name: 'x2', value: sample.x[1] },
    hidden(0),
    hidden(1),
    { at: OUT, name: forward ? 'y' : '∂y', value: forward ? pass.y : back.dy, bias: 'c' },
  ];
}

function EdgeLabel({ edge, label }: { edge: Edge; label: string }) {
  const t = AT[edge.param] ?? 0.5;
  const x = edge.from[0] + (edge.to[0] - edge.from[0]) * t;
  const y = edge.from[1] + (edge.to[1] - edge.from[1]) * t;
  return (
    <text x={x} y={y - 5} textAnchor="middle" className="bp-edge-label">
      {label}
    </text>
  );
}

function Diagram({ data, direction, label }: { data: BackpropData; direction: Direction; label: string }) {
  const sample: Sample = { x: data.input, target: data.target };
  const pass = forwardPass(data.weights, sample);
  const back = backwardPass(data.weights, sample, pass);
  return (
    <svg viewBox="0 0 400 230" className="bp-net block h-auto w-full" role="img" aria-label={label}>
      {EDGES.map((e) => (
        <line
          key={e.param}
          x1={e.from[0]}
          y1={e.from[1]}
          x2={e.to[0]}
          y2={e.to[1]}
          className={`bp-edge bp-${direction}`}
        />
      ))}
      {nodes(direction, sample, pass, back).map((n) => (
        <g key={n.name}>
          <circle cx={n.at[0]} cy={n.at[1]} r={22} className="bp-node" />
          <text x={n.at[0]} y={n.at[1] - 3} textAnchor="middle" className="bp-node-name">
            {n.name}
          </text>
          <text x={n.at[0]} y={n.at[1] + 10} textAnchor="middle" className="bp-node-value">
            {num(n.value)}
          </text>
          {n.bias ? (
            <text x={n.at[0]} y={n.at[1] + 36} textAnchor="middle" className="bp-edge-label">
              {edgeLabel(direction, n.bias, data.weights, back)}
            </text>
          ) : null}
        </g>
      ))}
      {EDGES.map((e) => (
        <EdgeLabel key={e.param} edge={e} label={edgeLabel(direction, e.param, data.weights, back)} />
      ))}
    </svg>
  );
}

function Checks({ data, report }: { data: BackpropData; report: GradientReport }) {
  const t = data.text.table;
  return (
    <table className="bp-table w-full">
      <caption className="g-label text-left">{t.caption}</caption>
      <thead>
        <tr>
          <th scope="col">{t.param}</th>
          <th scope="col">{t.analytic}</th>
          <th scope="col">{t.numeric}</th>
          <th scope="col">{t.error}</th>
        </tr>
      </thead>
      <tbody>
        {report.checks.map((c) => (
          <tr key={c.param}>
            <th scope="row">{c.param}</th>
            <td>{c.analytic.toFixed(9)}</td>
            <td>{c.numeric.toFixed(9)}</td>
            <td className={c.error <= data.goal ? 'bp-ok' : 'bp-bad'}>{sci(c.error)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SweepChart({
  data,
  sweep,
  logH,
}: {
  data: BackpropData;
  sweep: readonly (readonly [number, number])[];
  logH: number;
}) {
  const { text } = data;
  const frame = frameOf({ x: [data.logH.min, data.logH.max], y: [-12, 0] });
  const points = sweep.map(([x, e]) => [x, clamp(log10(e), -12, 0)] as const);
  const goal = Math.log10(data.goal);
  const now = points.find(([x]) => Math.abs(x - logH) < 1e-9);
  return (
    <figure className="m-0 grid gap-2">
      <Plot frame={frame} label={text.sweep} xLabel={text.hAxis} yLabel={text.errorAxis}>
        <ClipArea frame={frame}>
          <line x1={frame.left} x2={frame.right} y1={frame.y(goal)} y2={frame.y(goal)} className="bp-goal" />
          <path d={pathOf(frame, points)} className="bp-sweep" />
        </ClipArea>
        {now ? <circle cx={frame.x(now[0])} cy={frame.y(now[1])} r={5} className="atlas-dot atlas-dot-alert" /> : null}
      </Plot>
      <Legend
        items={[
          { cls: 'bp-swatch-sweep', label: text.legend.sweep },
          { cls: 'bp-swatch-goal', label: text.legend.goal },
          { cls: 'bp-swatch-now', label: text.legend.now },
        ]}
      />
    </figure>
  );
}

export default function BackpropExercise({ data, onWin }: ExerciseProps<BackpropData>) {
  const { text } = data;
  const sample: Sample = { x: data.input, target: data.target };
  const [direction, setDirection] = useState<Direction>('forward');
  const [logH, setLogH] = useState(data.logH.initial);
  const report = gradientReport(data.weights, sample, 10 ** logH, data.goal);
  const sweep = errorSweep(data.weights, sample, { from: data.logH.min, to: data.logH.max, step: data.sweepStep });

  function changeH(next: number) {
    setLogH(next);
    const r = gradientReport(data.weights, sample, 10 ** next, data.goal);
    if (r.reached) {
      onWin({ h: hText(next), worst: sci(r.worst) });
    }
  }

  const readings = [
    { label: text.worst, value: sci(report.worst), good: report.reached },
    { label: text.loss, value: forwardPass(data.weights, sample).loss.toFixed(4) },
  ];
  const zone = zoneOf(sweep, logH, report.reached);

  const choices = DIRECTIONS.map((d) => ({ value: d, name: text.passes[d] }));
  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-2">
        <div className="grid min-w-0 gap-3">
          <Diagram data={data} direction={direction} label={text.diagram} />
          <Choices label={text.pass} options={choices} value={direction} onPick={setDirection} />
        </div>
        <SweepChart data={data} sweep={sweep} logH={logH} />
      </div>
      <div className="mt-4 grid min-w-0 gap-3">
        <Slider label={text.h} range={data.logH} value={logH} format={hText} onChange={changeH} />
        <Readings items={readings} />
        <p className="m-0" role="status">
          {fill(text.zones[zone], { goal: sci(data.goal) })}
        </p>
        <div className="overflow-x-auto">
          <Checks data={data} report={report} />
        </div>
        <p className="caption m-0">{text.note}</p>
      </div>
    </div>
  );
}
