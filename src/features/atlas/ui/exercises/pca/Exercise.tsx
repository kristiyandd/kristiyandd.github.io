import { useState } from 'react';
import { seeded } from '@shared/lib/random';
import { fill } from '@shared/lib/template';
import { pcaData, pcaReport, project, type PcaReport, type PcaSetting, type Sample } from '../../../domain/pca';
import { frameOf, type Frame } from '../../../domain/plot';
import { Plot } from '../../Plot';
import { Readings, Slider, Switch } from '../../controls';
import type { ExerciseProps } from '../../types';
import type { PcaData } from './schema';
import './style.css';

const percent = (v: number) => `${(v * 100).toFixed(1)}%`;
const whole = (v: number) => String(v);
const CROSS = 5;

interface Sets {
  readonly train: Sample[];
  readonly validation: Sample[];
}

interface Placed {
  readonly key: string;
  readonly at: readonly [number, number];
  readonly label: number;
}

function place(report: PcaReport, samples: readonly Sample[], prefix: string): Placed[] {
  return samples.map((s, i) => {
    const [a = 0, b = 0] = project(report.fit, s.x, 2);
    return { key: `${prefix}${String(i)}`, at: [a, b], label: s.label };
  });
}

/** A symmetric range around 0 that holds every value, rounded up to one significant digit. */
function reach(values: readonly number[]): [number, number] {
  const top = Math.max(...values.map(Math.abs), 1e-9);
  const power = 10 ** Math.floor(Math.log10(top));
  const r = Math.ceil(top / power) * power;
  return [-r, r];
}

function Points({ frame, points, held }: { frame: Frame; points: readonly Placed[]; held: boolean }) {
  const kind = held ? 'pc-held' : 'pc-dot';
  return (
    <g>
      {points.map((p) => (
        <circle
          key={p.key}
          cx={frame.x(p.at[0])}
          cy={frame.y(p.at[1])}
          r={held ? 3.5 : 3}
          className={`${kind} pc-class-${String(p.label)}`}
        />
      ))}
    </g>
  );
}

function Centroids({ frame, report }: { frame: Frame; report: PcaReport }) {
  const points = report.centroids.filter((c) => c.at.length >= 2);
  return (
    <g>
      {points.map((c) => {
        const x = frame.x(c.at[0] ?? 0);
        const y = frame.y(c.at[1] ?? 0);
        return (
          <path
            key={c.label}
            d={`M${String(x - CROSS)},${String(y - CROSS)} L${String(x + CROSS)},${String(y + CROSS)} M${String(x - CROSS)},${String(y + CROSS)} L${String(x + CROSS)},${String(y - CROSS)}`}
            className="pc-centroid"
          />
        );
      })}
    </g>
  );
}

function Scatter({ data, sets, report }: { data: PcaData; sets: Sets; report: PcaReport }) {
  const { text } = data;
  const train = place(report, sets.train, 't');
  const held = place(report, sets.validation, 'v');
  const all = [...train, ...held];
  const frame = frameOf({ x: reach(all.map((p) => p.at[0])), y: reach(all.map((p) => p.at[1])) });
  return (
    <Plot frame={frame} label={text.plot} xLabel={text.xLabel} yLabel={text.yLabel}>
      <Points frame={frame} points={train} held={false} />
      <Points frame={frame} points={held} held />
      <Centroids frame={frame} report={report} />
    </Plot>
  );
}

/** Room above the tallest possible bar (a share of 1) for the axis label. */
const HEADROOM = 1.2;

function Bars({ data, report, keep }: { data: PcaData; report: PcaReport; keep: number }) {
  const { text } = data;
  const ratios = report.fit.ratios;
  const frame = frameOf({ x: [0.5, ratios.length + 0.5], y: [0, HEADROOM], height: 180, ticks: ratios.length });
  const width = (frame.x(1) - frame.x(0)) * 0.6;
  const bars = ratios.map((r, i) => ({ id: `pc${String(i + 1)}`, r, i }));
  return (
    <Plot frame={frame} label={text.bars} xLabel={text.barsX} yLabel={text.barsY}>
      {bars.map(({ id, r, i }) => (
        <rect
          key={id}
          x={frame.x(i + 1) - width / 2}
          y={frame.y(r)}
          width={width}
          height={frame.y(0) - frame.y(r)}
          className={i < keep ? 'pc-bar pc-bar-kept' : 'pc-bar'}
        />
      ))}
    </Plot>
  );
}

function Key({ text }: { text: PcaData['text']['legend'] }) {
  const items = [
    ...text.classes.map((label, i) => ({ cls: `pc-swatch pc-class-${String(i)}`, label })),
    { cls: 'pc-swatch pc-ring', label: text.held },
    { cls: 'pc-swatch pc-cross', label: text.centroid },
    { cls: 'pc-swatch pc-bar-kept', label: text.kept },
    { cls: 'pc-swatch pc-bar', label: text.dropped },
  ];
  return (
    <ul className="atlas-legend m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-2">
          <span className={item.cls} aria-hidden="true" />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

export default function PcaExercise({ data, onWin }: ExerciseProps<PcaData>) {
  const { text } = data;
  const goal = { target: data.target, maxKeep: data.maxKeep };
  const [sets] = useState<Sets>(() => pcaData(data, seeded(data.seed)));
  const [setting, setSetting] = useState<PcaSetting>({ standardise: data.initialStandardise, keep: data.keep.initial });
  const report = pcaReport(sets, setting, goal);

  function choose(next: PcaSetting) {
    setSetting(next);
    const r = pcaReport(sets, next, goal);
    if (r.reached) {
      onWin({ accuracy: percent(r.accuracy), keep: String(next.keep), kept: percent(r.kept) });
    }
  }
  function setStandardise(standardise: boolean) {
    choose({ ...setting, standardise });
  }
  function setKeep(keep: number) {
    choose({ ...setting, keep });
  }

  const readings = [
    { label: text.accuracy, value: percent(report.accuracy), good: report.reached },
    { label: text.kept, value: percent(report.kept) },
    { label: text.first, value: percent(report.fit.ratios[0] ?? 0) },
  ];
  const note = fill(text.note, { train: sets.train.length, validation: sets.validation.length });

  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <figure className="m-0 grid gap-2">
          <Scatter data={data} sets={sets} report={report} />
          <Bars data={data} report={report} keep={setting.keep} />
          <Key text={text.legend} />
        </figure>
        <div className="grid min-w-0 gap-3">
          <div className="g-panel">
            <Switch label={text.standardise} checked={setting.standardise} onChange={setStandardise} />
          </div>
          <Slider label={text.keep} range={data.keep} value={setting.keep} format={whole} onChange={setKeep} />
          <Readings items={readings} />
          <p className="caption m-0">{note}</p>
        </div>
      </div>
    </div>
  );
}
