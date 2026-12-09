import { useState } from 'react';
import { seeded } from '@shared/lib/random';
import { fill } from '@shared/lib/template';
import {
  decisionGrid,
  neighbourData,
  neighbourReport,
  SCALERS,
  type Box,
  type Scaler,
} from '../../../domain/neighbours';
import { frameOf } from '../../../domain/plot';
import { FieldFigure } from '../../Field';
import { Choices, Readings, Slider } from '../../controls';
import { percent, whole } from '../../format';
import type { ExerciseProps } from '../../types';
import type { NeighboursData } from './schema';

interface Setting {
  readonly scaler: Scaler;
  readonly k: number;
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

  const choices = SCALERS.map((s) => ({ value: s, name: data.text.scalers[s] }));
  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <FieldFigure
          frame={frame}
          text={text}
          cells={cells}
          grid={{ box, ...size, unit: view.yUnit }}
          train={sets.train}
          held={sets.test}
        />
        <div className="grid min-w-0 gap-3">
          <Choices
            label={data.text.scaler}
            options={choices}
            value={setting.scaler}
            onPick={setScaler}
            columns="grid-cols-3"
          />
          <Slider label={text.k} range={data.k} value={setting.k} format={whole} onChange={setK} />
          <Readings items={readings} />
          <p className="caption m-0">{note}</p>
        </div>
      </div>
    </div>
  );
}
