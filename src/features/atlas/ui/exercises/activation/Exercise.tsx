import { useState } from 'react';
import { seeded } from '@shared/lib/random';
import { fill } from '@shared/lib/template';
import {
  boundaryGrid,
  rateOf,
  rings,
  runCache,
  runSetting,
  type ActivationSetting,
  type Cell,
} from '../../../domain/activation';
import { ACTIVATIONS, type Activation, type Example } from '../../../domain/mlp';
import { frameOf, type Frame } from '../../../domain/plot';
import { Plot } from '../../Plot';
import { Choices, Readings, Slider } from '../../controls';
import type { ExerciseProps } from '../../types';
import type { ActivationData } from './schema';
import './style.css';

const percent = (v: number) => `${(v * 100).toFixed(1)}%`;
const rateText = (logRate: number) => String(rateOf(logRate));

function Regions({ frame, cells, width }: { frame: Frame; cells: readonly Cell[]; width: number }) {
  return (
    <g>
      {cells.map((c) => (
        <rect
          key={`${String(c.x)}:${String(c.y)}`}
          x={frame.x(c.x)}
          y={frame.y(c.y + width)}
          width={frame.x(c.x + width) - frame.x(c.x)}
          height={frame.y(c.y) - frame.y(c.y + width)}
          className={`act-cell act-class-${String(c.label)}`}
        />
      ))}
    </g>
  );
}

function Points({ frame, examples, held }: { frame: Frame; examples: readonly Example[]; held: boolean }) {
  return (
    <g>
      {examples.map((e) => (
        <circle
          key={`${String(e.x[0])}:${String(e.x[1])}`}
          cx={frame.x(e.x[0])}
          cy={frame.y(e.x[1])}
          r={held ? 3 : 2.5}
          className={`${held ? 'act-held' : 'act-dot'} act-class-${String(e.label)}`}
        />
      ))}
    </g>
  );
}

function Key({ text }: { text: ActivationData['text']['legend'] }) {
  return (
    <ul className="atlas-legend m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0">
      <li className="flex items-center gap-2">
        <span className="act-swatch act-class-0" aria-hidden="true" />
        {text.inner}
      </li>
      <li className="flex items-center gap-2">
        <span className="act-swatch act-class-1" aria-hidden="true" />
        {text.outer}
      </li>
      <li className="flex items-center gap-2">
        <span className="act-swatch act-ring" aria-hidden="true" />
        {text.held}
      </li>
    </ul>
  );
}

export default function ActivationExercise({ data, onWin }: ExerciseProps<ActivationData>) {
  const { text, view } = data;
  const [sets] = useState(() => rings(data, seeded(data.seed)));
  const [cached] = useState(() =>
    runCache((s) =>
      runSetting({ sizes: data.sizes, steps: data.steps, seed: data.initSeed, target: data.target }, sets, s),
    ),
  );
  const [setting, setSetting] = useState<ActivationSetting>({
    activation: data.initialActivation,
    logRate: data.logRate.initial,
  });
  const run = cached(setting);
  const width = (2 * view.half) / view.cells;
  const cells = boundaryGrid(run.net, view.half, view.cells);
  const frame = frameOf({ x: [-view.half, view.half], y: [-view.half, view.half], width: 320, height: 320 });

  function choose(next: ActivationSetting) {
    setSetting(next);
    const r = cached(next);
    if (r.reached) {
      onWin({
        accuracy: percent(r.accuracy),
        activation: text.activations[next.activation],
        rate: rateText(next.logRate),
      });
    }
  }
  function setActivation(activation: Activation) {
    choose({ ...setting, activation });
  }
  function setRate(logRate: number) {
    choose({ ...setting, logRate });
  }

  const readings = [
    { label: text.accuracy, value: percent(run.accuracy), good: run.reached },
    { label: text.dead, value: setting.activation === 'relu' ? percent(run.dead) : text.notRelu },
    { label: text.loss, value: Number.isFinite(run.loss) ? run.loss.toFixed(3) : '∞' },
  ];
  const note = fill(text.note, {
    train: sets.train.length,
    test: sets.test.length,
    steps: data.steps,
    sizes: data.sizes.join('-'),
  });

  const choices = ACTIVATIONS.map((a) => ({ value: a, name: text.activations[a] }));
  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <figure className="m-0 grid gap-2">
          <Plot frame={frame} label={text.plot} xLabel={text.xLabel} yLabel={text.yLabel}>
            <Regions frame={frame} cells={cells} width={width} />
            <Points frame={frame} examples={sets.train} held={false} />
            <Points frame={frame} examples={sets.test} held />
          </Plot>
          <Key text={text.legend} />
        </figure>
        <div className="grid min-w-0 gap-3">
          <Choices
            label={text.activation}
            options={choices}
            value={setting.activation}
            onPick={setActivation}
            columns="grid-cols-2 @md:grid-cols-4"
          />
          <Slider label={text.rate} range={data.logRate} value={setting.logRate} format={rateText} onChange={setRate} />
          <Readings items={readings} />
          <p className="caption m-0">{note}</p>
        </div>
      </div>
    </div>
  );
}
