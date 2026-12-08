import { useId, useState } from 'react';
import { seeded } from '@shared/lib/random';
import { fill } from '@shared/lib/template';
import { leakData, leakReport } from '../../../domain/leakage';
import { Readings, Switch } from '../../controls';
import type { ExerciseProps } from '../../types';
import type { LeakageData } from './schema';
import './style.css';

const percent = (v: number) => `${(v * 100).toFixed(1)}%`;
const points = (v: number) => (v * 100).toFixed(1);

const WIDTH = 400;
const LEFT = 96;
const BAR = 26;

function Bars({ items, label }: { items: readonly { label: string; value: number; kind: string }[]; label: string }) {
  const height = items.length * (BAR + 14) + 10;
  const span = WIDTH - LEFT - 54;
  return (
    <svg
      viewBox={`0 0 ${String(WIDTH)} ${String(height)}`}
      className="atlas-plot block h-auto w-full"
      role="img"
      aria-label={label}
    >
      {items.map((item, i) => {
        const y = 10 + i * (BAR + 14);
        return (
          <g key={item.kind}>
            <text x={LEFT - 8} y={y + BAR / 2 + 4} textAnchor="end" className="lk-label">
              {item.label}
            </text>
            <rect x={LEFT} y={y} width={span} height={BAR} className="lk-track" />
            <rect x={LEFT} y={y} width={span * item.value} height={BAR} className={`lk-bar lk-${item.kind}`} />
            <text x={LEFT + span * item.value + 6} y={y + BAR / 2 + 4} className="lk-value">
              {percent(item.value)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function FeatureSwitches({
  data,
  used,
  onToggle,
}: {
  data: LeakageData;
  used: readonly boolean[];
  onToggle: (index: number, on: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="g-panel" role="group" aria-labelledby={id}>
      <span id={id} className="g-label">
        {data.text.features}
      </span>
      {data.features.map((f, j) => (
        <FeatureSwitch key={f.id} label={f.label} index={j} checked={used[j] === true} onToggle={onToggle} />
      ))}
    </div>
  );
}

function FeatureSwitch({
  label,
  index,
  checked,
  onToggle,
}: {
  label: string;
  index: number;
  checked: boolean;
  onToggle: (index: number, on: boolean) => void;
}) {
  function changed(on: boolean) {
    onToggle(index, on);
  }
  return <Switch label={label} checked={checked} onChange={changed} />;
}

export default function LeakageExercise({ data, onWin }: ExerciseProps<LeakageData>) {
  const { text } = data;
  const [sets] = useState(() => leakData(data, seeded(data.seed)));
  const [used, setUsed] = useState<readonly boolean[]>(() => data.features.map(() => true));
  const report = leakReport(sets, used, data.goal);

  function toggle(index: number, on: boolean) {
    const next = used.map((u, j) => (j === index ? on : u));
    setUsed(next);
    const r = leakReport(sets, next, data.goal);
    if (r.reached) {
      onWin({ test: percent(r.test), future: percent(r.future) });
    }
  }

  const bars = [
    { label: text.test, value: report.test, kind: 'test' },
    { label: text.future, value: report.future, kind: 'future' },
  ];
  const readings = [
    { label: text.test, value: percent(report.test) },
    { label: text.future, value: percent(report.future), good: report.future >= data.goal.floor },
    { label: text.gap, value: points(report.gap), good: report.reached },
  ];
  const note = fill(text.note, { train: sets.train.length, test: sets.test.length, future: sets.future.length });

  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <figure className="m-0 grid gap-2">
          <Bars items={bars} label={text.plot} />
          <figcaption className="caption">{note}</figcaption>
        </figure>
        <div className="grid min-w-0 gap-3">
          <FeatureSwitches data={data} used={used} onToggle={toggle} />
          <Readings items={readings} />
        </div>
      </div>
    </div>
  );
}
