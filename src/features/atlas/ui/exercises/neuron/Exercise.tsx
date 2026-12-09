import { useState } from 'react';
import { fill } from '@shared/lib/template';
import {
  allSolved,
  decisionLine,
  GATES,
  GOAL_GATES,
  neuronReport,
  record,
  type Gate,
  type NeuronReport,
  type Solved,
  type Weights,
} from '../../../domain/neuron';
import { frameOf, type Frame } from '../../../domain/plot';
import { ClipArea, Legend, Plot } from '../../Plot';
import { Choices, Readings, Slider } from '../../controls';
import type { ExerciseProps } from '../../types';
import type { NeuronData } from './schema';
import './style.css';

const BOX = { x: [-0.5, 1.5], y: [-0.5, 1.5] } as const;
const two = (v: number) => v.toFixed(2);
const three = (v: number) => v.toFixed(3);
const weight = (v: number) => v.toFixed(1);

function Chart({ data, weights, report }: { data: NeuronData; weights: Weights; report: NeuronReport }) {
  const { text } = data;
  const frame: Frame = frameOf({ x: BOX.x, y: BOX.y, ticks: 4 });
  const line = decisionLine(weights, BOX);
  const legend = [
    { cls: 'nu-key-zero', label: text.legend.zero },
    { cls: 'nu-key-one', label: text.legend.one },
    { cls: 'nu-key-line', label: text.legend.line },
  ];
  return (
    <figure className="m-0 grid gap-2">
      <Plot frame={frame} label={text.plot} xLabel={text.xLabel} yLabel={text.yLabel}>
        <ClipArea frame={frame}>
          {line ? (
            <line
              x1={frame.x(line[0][0])}
              y1={frame.y(line[0][1])}
              x2={frame.x(line[1][0])}
              y2={frame.y(line[1][1])}
              className="nu-line"
            />
          ) : null}
        </ClipArea>
        {report.points.map((p) => (
          <g key={p.x.join('')}>
            <circle
              cx={frame.x(p.x[0])}
              cy={frame.y(p.x[1])}
              r={8}
              className={`nu-point nu-target-${String(p.target)} ${p.right ? '' : 'nu-wrong'}`}
            />
            <text x={frame.x(p.x[0]) + 12} y={frame.y(p.x[1]) - 10} className="nu-output">
              {two(p.output)}
            </text>
          </g>
        ))}
      </Plot>
      <Legend items={legend} />
    </figure>
  );
}

function Table({ data, report }: { data: NeuronData; report: NeuronReport }) {
  const t = data.text.table;
  return (
    <table className="nu-table w-full font-mono">
      <caption className="g-label text-left">{t.caption}</caption>
      <thead>
        <tr>
          <th scope="col">{t.x1}</th>
          <th scope="col">{t.x2}</th>
          <th scope="col">{t.target}</th>
          <th scope="col">{t.z}</th>
          <th scope="col">{t.output}</th>
        </tr>
      </thead>
      <tbody>
        {report.points.map((p) => (
          <tr key={p.x.join('')} data-state={p.right ? 'good' : 'bad'}>
            <td>{p.x[0]}</td>
            <td>{p.x[1]}</td>
            <td>{p.target}</td>
            <td>{two(p.z)}</td>
            <td>{two(p.output)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function NeuronExercise({ data, onWin }: ExerciseProps<NeuronData>) {
  const { text } = data;
  const [gate, setGate] = useState<Gate>(data.initialGate);
  const [weights, setWeights] = useState<Weights>(data.initial);
  const [solved, setSolved] = useState<Solved>({});
  const report = neuronReport(gate, weights, data.maxLoss);

  function choose(nextGate: Gate, next: Weights) {
    setGate(nextGate);
    setWeights(next);
    const now = record(solved, nextGate, neuronReport(nextGate, next, data.maxLoss));
    setSolved(now);
    if (now !== solved && allSolved(now)) {
      onWin({ and: three(now.and ?? 0), or: three(now.or ?? 0) });
    }
  }
  function pickGate(next: Gate) {
    choose(next, weights);
  }
  function setW1(w1: number) {
    choose(gate, { ...weights, w1 });
  }
  function setW2(w2: number) {
    choose(gate, { ...weights, w2 });
  }
  function setB(b: number) {
    choose(gate, { ...weights, b });
  }

  const count = GOAL_GATES.filter((g) => solved[g] !== undefined).length;
  const readings = [
    { label: text.correct, value: `${String(report.correct)}/4`, good: report.correct === 4 },
    { label: text.loss, value: three(report.loss), good: report.loss < data.maxLoss },
    {
      label: text.solved,
      value: fill(text.solvedValue, { n: count, total: GOAL_GATES.length }),
      good: count === GOAL_GATES.length,
    },
  ];
  const xor = gate === 'xor' ? <p className="caption m-0">{text.xor}</p> : null;

  const choices = GATES.map((g) => ({
    value: g,
    name: data.text.gates[g],
    state: solved[g] === undefined ? undefined : 'good',
  }));
  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="grid gap-3">
          <Chart data={data} weights={weights} report={report} />
          <Table data={data} report={report} />
        </div>
        <div className="grid min-w-0 gap-3">
          <Choices label={data.text.gate} options={choices} value={gate} onPick={pickGate} columns="grid-cols-3" />
          <Slider label={text.w1} range={data.weights} value={weights.w1} format={weight} onChange={setW1} />
          <Slider label={text.w2} range={data.weights} value={weights.w2} format={weight} onChange={setW2} />
          <Slider label={text.b} range={data.weights} value={weights.b} format={weight} onChange={setB} />
          <Readings items={readings} />
          {xor}
          <p className="caption m-0">{text.note}</p>
        </div>
      </div>
    </div>
  );
}
