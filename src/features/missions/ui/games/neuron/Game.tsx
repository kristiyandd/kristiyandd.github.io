import { type ReactNode, useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { TabList, TabPanel, useTabIds } from '@shared/react/Tabs';
import { advanceFrames, reachedGoal, type DatasetKind, type Session } from '../../../domain/neuron';
import type { GameProps } from '../../types';
import type { NeuronData } from './schema';
import {
  buildWorld,
  type Canvases,
  CURVE_HEIGHT,
  CURVE_WIDTH,
  FIELD_SIZE,
  paintWorld,
  reducedMotion,
  useTrainingLoop,
  type World,
} from './training';

interface Readout {
  readonly epoch: number;
  readonly loss: number;
  readonly accuracy: number;
}

const EMPTY: Readout = { epoch: 0, loss: 0, accuracy: 0 };
const toReadout = (s: Session): Readout => ({ epoch: s.epoch, loss: s.last.loss, accuracy: s.last.accuracy });

function useTrainer(data: NeuronData, onWin: GameProps<NeuronData>['onWin'], canvases: Canvases) {
  const worldRef = useRef<World | null>(null);
  const seedRef = useRef(1);
  const wonRef = useRef(false);
  const [running, setRunning] = useState(false);
  const [readout, setReadout] = useState<Readout>(EMPTY);
  const paint = (w: World) => {
    paintWorld(canvases, w, data.grid);
  };
  const report = (w: World, due = true) => {
    if (due) {
      setReadout(toReadout(w.session));
    }
    if (!wonRef.current && reachedGoal(w.kind, data.goalDataset, w.session.last, data.targetAccuracy)) {
      wonRef.current = true;
      onWin({ units: String(w.session.net.units.length) });
    }
  };
  const build = (kind: DatasetKind, hidden: number) => {
    worldRef.current = buildWorld(data, { kind, hidden }, worldRef.current, seedRef.current);
    seedRef.current += 2;
    paint(worldRef.current);
  };
  const onMount = useEffectEvent(() => {
    if (!worldRef.current) {
      build(data.initialDataset, data.hidden.initial);
    }
  });
  useEffect(() => {
    onMount();
  }, []);
  const frame = (w: World, due: boolean) => {
    paint(w);
    report(w, due);
  };
  const stop = (w: World) => {
    setRunning(false);
    report(w);
  };
  useTrainingLoop(running, { data, fieldRef: canvases.fieldRef, worldRef }, { frame, stop });
  const toggle = () => {
    const w = worldRef.current;
    if (!w) {
      return;
    }
    if (running) {
      stop(w);
    } else if (reducedMotion().matches) {
      w.session = advanceFrames(w.session, w.samples, w.rate, { ...data, frames: data.reducedMotionFrames });
      frame(w, true);
    } else {
      setRunning(true);
    }
  };
  const rebuild = (kind: DatasetKind, hidden: number) => {
    setRunning(false);
    setReadout(EMPTY);
    build(kind, hidden);
  };
  const setRate = (rate: number) => {
    if (worldRef.current) {
      worldRef.current.rate = rate;
    }
  };
  return { running, readout, toggle, rebuild, setRate };
}

interface SliderProps {
  readonly label: string;
  readonly range: NeuronData['hidden'];
  readonly value: number;
  readonly format: (v: number) => string;
  readonly onChange: (v: number) => void;
}

function Slider({ label, range, value, format, onChange }: SliderProps) {
  const id = useId();
  return (
    <div className="g-panel">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="g-label">
          {label}
        </label>
        <output htmlFor={id} className="font-mono font-semibold text-fg">
          {format(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="w-full accent-signal"
        min={range.min}
        max={range.max}
        step={range.step}
        value={value}
        onChange={(e) => {
          onChange(Number(e.target.value));
        }}
      />
    </div>
  );
}

function Readouts({
  text,
  readout,
  target,
}: {
  readonly text: NeuronData['text'];
  readonly readout: Readout;
  readonly target: number;
}) {
  const trained = readout.epoch > 0;
  const items = [
    { label: text.epoch, value: String(readout.epoch), good: false },
    { label: text.loss, value: trained ? readout.loss.toFixed(3) : text.empty, good: false },
    {
      label: text.accuracy,
      value: trained ? `${String(Math.round(readout.accuracy * 100))}%` : text.empty,
      good: readout.accuracy >= target,
    },
  ];
  return (
    <dl className="m-0 grid grid-cols-3 gap-2">
      {items.map((item) => (
        <div key={item.label} className="g-panel gap-1">
          <dt className="g-label">{item.label}</dt>
          <dd className={`m-0 font-mono text-lg font-semibold ${item.good ? 'text-lane-ml' : 'text-fg'}`}>
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Plot({
  label,
  className,
  children,
}: {
  readonly label: string;
  readonly className: string;
  readonly children: ReactNode;
}) {
  return (
    <div role="img" aria-label={label} className={`border border-hairline ${className}`}>
      {children}
    </div>
  );
}

function TrainButtons({
  text,
  running,
  onToggle,
  onReset,
}: {
  readonly text: NeuronData['text'];
  readonly running: boolean;
  readonly onToggle: () => void;
  readonly onReset: () => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className="g-button" data-primary="true" onClick={onToggle}>
        {running ? text.pause : text.train}
      </button>
      <button type="button" className="g-button" onClick={onReset}>
        {text.reset}
      </button>
    </div>
  );
}

export default function NeuronGame({ data, onWin }: GameProps<NeuronData>) {
  const [kind, setKind] = useState<DatasetKind>(data.initialDataset);
  const [hidden, setHidden] = useState(data.hidden.initial);
  const [rate, setRate] = useState(data.learningRate.initial);
  const fieldRef = useRef<HTMLCanvasElement>(null);
  const curveRef = useRef<HTMLCanvasElement>(null);
  const {
    running,
    readout,
    toggle,
    rebuild,
    setRate: setTrainerRate,
  } = useTrainer(data, onWin, { fieldRef, curveRef });
  const tabs = useTabIds();
  const kindIndex = Math.max(
    0,
    data.datasets.findIndex((d) => d.kind === kind),
  );
  const { text } = data;
  return (
    <div className="@container">
      <div className="grid items-start gap-4 @xl:grid-cols-[auto_minmax(0,1fr)]">
        <TabPanel ids={tabs} selected={kindIndex} className="w-full max-w-80">
          <Plot label={text.field} className="w-full">
            <canvas ref={fieldRef} width={FIELD_SIZE} height={FIELD_SIZE} className="block aspect-square w-full" />
          </Plot>
        </TabPanel>
        <div className="grid min-w-0 gap-3">
          <TabList
            ids={tabs}
            label={text.datasets}
            tabs={data.datasets.map((d) => d.label)}
            selected={kindIndex}
            onSelect={(i) => {
              const k = data.datasets[i]?.kind ?? kind;
              setKind(k);
              rebuild(k, hidden);
            }}
          />
          <Slider
            label={text.hidden}
            range={data.hidden}
            value={hidden}
            format={String}
            onChange={(v) => {
              setHidden(v);
              rebuild(kind, v);
            }}
          />
          <Slider
            label={text.learningRate}
            range={data.learningRate}
            value={rate}
            format={(v) => v.toFixed(2)}
            onChange={(v) => {
              setRate(v);
              setTrainerRate(v);
            }}
          />
          <TrainButtons
            text={text}
            running={running}
            onToggle={toggle}
            onReset={() => {
              rebuild(kind, hidden);
            }}
          />
          <Readouts text={text} readout={readout} target={data.targetAccuracy} />
          <Plot label={text.curve} className="w-full">
            <canvas ref={curveRef} width={CURVE_WIDTH} height={CURVE_HEIGHT} className="block h-[70px] w-full" />
          </Plot>
        </div>
      </div>
    </div>
  );
}
