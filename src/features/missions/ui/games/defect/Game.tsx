import { useId, useState } from 'react';
import {
  generateScene,
  modelCounts,
  modelWins,
  scores,
  toggleMark,
  visitorCounts,
  type Scene,
  type Scores,
} from '../../../domain/defect';
import type { GameProps } from '../../types';
import { PowerLine } from './Scene';
import type { DefectData } from './schema';

const pair = (s: Scores) => `${s.precision.toFixed(2)} / ${s.recall.toFixed(2)}`;

function Metrics({
  copy,
  scene,
  marked,
  threshold,
}: {
  readonly copy: DefectData['text'];
  readonly scene: Scene;
  readonly marked: ReadonlySet<number>;
  readonly threshold: number;
}) {
  const you = scores(visitorCounts(scene, marked));
  const model = scores(modelCounts(scene, threshold));
  return (
    <dl className="m-0 grid gap-3 sm:grid-cols-3" aria-live="polite">
      <div className="grid gap-0.5">
        <dt className="g-label">{copy.you}</dt>
        <dd className="m-0 font-mono font-semibold text-fg">{pair(you)}</dd>
      </div>
      <div className="grid gap-0.5">
        <dt className="g-label">{copy.model}</dt>
        <dd className="m-0 font-mono font-semibold text-fg">{pair(model)}</dd>
      </div>
      <div className="grid gap-0.5">
        <dt className="g-label">{copy.f1}</dt>
        <dd className={`m-0 font-mono font-semibold ${model.f1 === 1 ? 'text-lane-ml' : 'text-fg'}`}>
          {model.f1.toFixed(2)}
        </dd>
      </div>
    </dl>
  );
}

function Threshold({
  data,
  value,
  onChange,
}: {
  readonly data: DefectData;
  readonly value: number;
  readonly onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <div className="g-panel">
      <div className="flex items-center justify-between">
        <span className="g-label">{data.text.threshold}</span>
        <b className="font-mono text-fg">{value.toFixed(2)}</b>
      </div>
      <label htmlFor={id} className="sr-only">
        {data.text.thresholdInput}
      </label>
      <input
        id={id}
        type="range"
        className="w-full accent-[var(--color-signal)]"
        min={data.threshold.min}
        max={data.threshold.max}
        step={data.threshold.step}
        value={value}
        onChange={(event) => {
          onChange(Number(event.currentTarget.value));
        }}
      />
    </div>
  );
}

export default function DefectGame({ data, onWin }: GameProps<DefectData>) {
  const [seed, setSeed] = useState(data.seed);
  const [marked, setMarked] = useState<ReadonlySet<number>>(() => new Set());
  const [revealed, setRevealed] = useState(false);
  const [threshold, setThreshold] = useState(data.threshold.start);
  const [wonAt, setWonAt] = useState<number | null>(null);
  const scene = generateScene(data, seed);

  const judge = (t: number) => {
    if (wonAt === null && modelWins(scene, t)) {
      setWonAt(t);
      onWin({ threshold: t.toFixed(2) });
    }
  };

  return (
    <div className="grid gap-4">
      <PowerLine
        scene={scene}
        marked={marked}
        revealed={revealed}
        threshold={threshold}
        label={data.text.scene}
        discLabel={data.text.disc}
        onToggle={(index) => {
          setMarked(toggleMark(marked, index));
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="g-button"
          data-primary="true"
          onClick={() => {
            setRevealed(true);
            judge(threshold);
          }}
        >
          {data.text.run}
        </button>
        <button
          type="button"
          className="g-button"
          onClick={() => {
            setSeed(Math.floor(Math.random() * 2 ** 32));
            setMarked(new Set());
            setRevealed(false);
            setThreshold(data.threshold.start);
          }}
        >
          {data.text.again}
        </button>
        <span className="text-sm text-mute" aria-live="polite">
          {revealed ? data.text.hintAfter : data.text.hintBefore}
        </span>
      </div>
      {revealed ? (
        <>
          <Threshold
            data={data}
            value={threshold}
            onChange={(t) => {
              setThreshold(t);
              judge(t);
            }}
          />
          <Metrics copy={data.text} scene={scene} marked={marked} threshold={threshold} />
        </>
      ) : null}
    </div>
  );
}
