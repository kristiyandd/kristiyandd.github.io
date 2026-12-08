import { useId, useState, type MouseEvent } from 'react';
import { seeded } from '@shared/lib/random';
import { fill } from '@shared/lib/template';
import {
  decisionGrid,
  neighbourData,
  neighbourReport,
  SCALERS,
  type Box,
  type Cell,
  type Sample,
  type Scaler,
} from '../../../domain/neighbours';
import { frameOf, type Frame } from '../../../domain/plot';
import { Plot } from '../../Plot';
import { Readings, Slider } from '../../controls';
import type { ExerciseProps } from '../../types';
import type { NeighboursData } from './schema';
import './style.css';

const percent = (v: number) => `${(v * 100).toFixed(1)}%`;
const whole = (v: number) => String(v);

interface Setting {
  readonly scaler: Scaler;
  readonly k: number;
}

function Regions({
  frame,
  cells,
  box,
  unit,
  size,
}: {
  frame: Frame;
  cells: readonly Cell[];
  box: Box;
  unit: number;
  size: { columns: number; rows: number };
}) {
  const w = (box.x[1] - box.x[0]) / size.columns;
  const h = (box.y[1] - box.y[0]) / size.rows;
  return (
    <g>
      {cells.map((c) => (
        <rect
          key={`${String(c.x)}-${String(c.y)}`}
          x={frame.x(c.x)}
          y={frame.y((c.y + h) / unit)}
          width={frame.x(c.x + w) - frame.x(c.x)}
          height={frame.y(c.y / unit) - frame.y((c.y + h) / unit)}
          className={`nb-cell nb-class-${String(c.label)}`}
        />
      ))}
    </g>
  );
}

function Dots({
  frame,
  samples,
  unit,
  held,
}: {
  frame: Frame;
  samples: readonly Sample[];
  unit: number;
  held: boolean;
}) {
  const kind = held ? 'nb-held' : 'nb-dot';
  return (
    <g>
      {samples.map((s) => (
        <circle
          key={`${String(s.x[0])}-${String(s.x[1])}`}
          cx={frame.x(s.x[0])}
          cy={frame.y(s.x[1] / unit)}
          r={held ? 3.5 : 3}
          className={`${kind} nb-class-${String(s.label)}`}
        />
      ))}
    </g>
  );
}

function Legend({ text }: { text: NeighboursData['text']['legend'] }) {
  return (
    <ul className="atlas-legend m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0">
      <li className="flex items-center gap-2">
        <span className="nb-swatch nb-class-0" aria-hidden="true" />
        {text.no}
      </li>
      <li className="flex items-center gap-2">
        <span className="nb-swatch nb-class-1" aria-hidden="true" />
        {text.yes}
      </li>
      <li className="flex items-center gap-2">
        <span className="nb-swatch nb-ring" aria-hidden="true" />
        {text.held}
      </li>
    </ul>
  );
}

function ScalerChoice({ data, value, onPick }: { data: NeighboursData; value: Scaler; onPick: (s: Scaler) => void }) {
  const id = useId();
  function picked(e: MouseEvent<HTMLButtonElement>) {
    const next = SCALERS.find((s) => s === e.currentTarget.value);
    if (next) {
      onPick(next);
    }
  }
  return (
    <div className="g-panel" role="group" aria-labelledby={id}>
      <span id={id} className="g-label">
        {data.text.scaler}
      </span>
      <div className="grid grid-cols-3 gap-2">
        {SCALERS.map((s) => (
          <button key={s} type="button" className="g-choice" value={s} aria-pressed={s === value} onClick={picked}>
            {data.text.scalers[s]}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function NeighboursExercise({ data, onWin }: ExerciseProps<NeighboursData>) {
  const { text, view } = data;
  const [sets] = useState(() => neighbourData(data, seeded(data.seed)));
  const [setting, setSetting] = useState<Setting>({ scaler: data.initialScaler, k: data.k.initial });
  const report = neighbourReport(sets.train, sets.test, setting, data.target);
  const box: Box = { x: view.x, y: [view.y[0] * view.yUnit, view.y[1] * view.yUnit] };
  const size = { columns: view.columns, rows: view.rows };
  const cells = decisionGrid(sets.train, setting, box, size);
  const frame = frameOf({ x: view.x, y: view.y });

  function choose(next: Setting) {
    setSetting(next);
    const r = neighbourReport(sets.train, sets.test, next, data.target);
    if (r.reached) {
      onWin({ accuracy: percent(r.accuracy), k: String(next.k), scaler: text.scalers[next.scaler].toLowerCase() });
    }
  }
  function setK(k: number) {
    choose({ ...setting, k });
  }
  function setScaler(scaler: Scaler) {
    choose({ ...setting, scaler });
  }

  const readings = [
    { label: text.accuracy, value: percent(report.accuracy), good: report.reached },
    { label: text.share, value: percent(report.share) },
  ];
  const note = fill(text.note, { train: sets.train.length, test: sets.test.length });

  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <figure className="m-0 grid gap-2">
          <Plot frame={frame} label={text.plot} xLabel={text.xLabel} yLabel={text.yLabel}>
            <Regions frame={frame} cells={cells} box={box} unit={view.yUnit} size={size} />
            <Dots frame={frame} samples={sets.train} unit={view.yUnit} held={false} />
            <Dots frame={frame} samples={sets.test} unit={view.yUnit} held />
          </Plot>
          <Legend text={text.legend} />
        </figure>
        <div className="grid min-w-0 gap-3">
          <ScalerChoice data={data} value={setting.scaler} onPick={setScaler} />
          <Slider label={text.k} range={data.k} value={setting.k} format={whole} onChange={setK} />
          <Readings items={readings} />
          <p className="caption m-0">{note}</p>
        </div>
      </div>
    </div>
  );
}
