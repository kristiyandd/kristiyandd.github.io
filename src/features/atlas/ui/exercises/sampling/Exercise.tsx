import { useState, type MouseEvent } from 'react';
import { partsMet, samplingReport, type Knob, type SamplingReport } from '../../../domain/sampling';
import { Readings, Slider } from '../../controls';
import type { ExerciseProps } from '../../types';
import type { SamplingData } from './schema';
import './style.css';

const two = (v: number) => v.toFixed(2);
const percent = (v: number) => `${(v * 100).toFixed(1)}%`;

const WIDTH = 400;
const ROW = 26;
const LABEL = 96;
const VALUE = 52;

function Bars({ report, label }: { readonly report: SamplingReport; readonly label: string }) {
  const span = WIDTH - LABEL - VALUE;
  const height = report.words.length * ROW + 4;
  return (
    <svg
      viewBox={`0 0 ${String(WIDTH)} ${String(height)}`}
      className="atlas-plot block h-auto w-full"
      role="img"
      aria-label={label}
    >
      {report.words.map((w, i) => {
        const y = i * ROW + 4;
        const state = w.kept ? 'kept' : 'cut';
        return (
          <g key={w.word} className={`sampling-row sampling-${state}`}>
            <text x={LABEL - 8} y={y + 15} textAnchor="end">
              {w.word}
            </text>
            <rect x={LABEL} y={y + 3} width={span * w.tempered} height={ROW - 8} className="sampling-before" />
            <rect x={LABEL} y={y + 3} width={span * w.final} height={ROW - 8} className="sampling-bar" />
            <text x={WIDTH - 6} y={y + 15} textAnchor="end">
              {percent(w.final)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

interface KnobView {
  readonly id: Knob;
  readonly label: string;
  readonly pressed: boolean;
}

function KnobPicker({
  label,
  knobs,
  onPick,
}: {
  readonly label: string;
  readonly knobs: readonly KnobView[];
  readonly onPick: (e: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2" role="group" aria-label={label}>
      {knobs.map((k) => (
        <button
          key={k.id}
          type="button"
          className="g-choice"
          aria-pressed={k.pressed}
          data-knob={k.id}
          onClick={onPick}
        >
          {k.label}
        </button>
      ))}
    </div>
  );
}

interface PartView {
  readonly id: string;
  readonly label: string;
  readonly state: string;
  readonly className: string;
}

function Parts({ parts }: { readonly parts: readonly PartView[] }) {
  return (
    <ul className="m-0 grid list-none gap-1 p-0">
      {parts.map((p) => (
        <li key={p.id} className={p.className}>
          <b className="telemetry mr-2">{p.state}</b>
          {p.label}
        </li>
      ))}
    </ul>
  );
}

interface Done {
  readonly sharp: number | null;
  readonly cut: number | null;
}

export default function SamplingExercise({ data, onWin }: ExerciseProps<SamplingData>) {
  const { text } = data;
  const [knob, setKnob] = useState<Knob>('temperature');
  const [temperature, setTemperature] = useState(data.temperature.initial);
  const [topP, setTopP] = useState(data.topP.initial);
  const [done, setDone] = useState<Done>({ sharp: null, cut: null });

  function reportFor(which: Knob, t: number, p: number): SamplingReport {
    return samplingReport(data.words, data.logits, which === 'temperature' ? t : 1, which === 'topP' ? p : 1);
  }
  const report = reportFor(knob, temperature, topP);

  function settle(which: Knob, t: number, p: number) {
    const parts = partsMet(reportFor(which, t, p), which, data.goal);
    const next: Done = {
      sharp: parts.sharp && done.sharp === null ? t : done.sharp,
      cut: parts.cut && done.cut === null ? p : done.cut,
    };
    setDone(next);
    if (next.sharp !== null && next.cut !== null) {
      onWin({ temperature: two(next.sharp), topP: two(next.cut) });
    }
  }
  function changeTemperature(t: number) {
    setTemperature(t);
    settle('temperature', t, topP);
  }
  function changeTopP(p: number) {
    setTopP(p);
    settle('topP', temperature, p);
  }
  function pickKnob(e: MouseEvent<HTMLButtonElement>) {
    const which: Knob = e.currentTarget.dataset.knob === 'topP' ? 'topP' : 'temperature';
    setKnob(which);
    settle(which, temperature, topP);
  }

  const slider =
    knob === 'temperature' ? (
      <Slider
        label={text.temperature}
        range={data.temperature}
        value={temperature}
        format={two}
        onChange={changeTemperature}
      />
    ) : (
      <Slider label={text.topP} range={data.topP} value={topP} format={two} onChange={changeTopP} />
    );
  const knobs = (['temperature', 'topP'] as const).map((k) => ({ id: k, label: text.knobs[k], pressed: knob === k }));
  const parts = [
    { id: 'sharp', label: text.parts.sharp, met: done.sharp !== null },
    { id: 'cut', label: text.parts.cut, met: done.cut !== null },
  ].map((p) => ({ ...p, state: p.met ? text.done : text.open, className: p.met ? 'text-lane-ml' : 'text-fg' }));
  const readings = [
    { label: text.top, value: percent(report.top), good: report.top >= data.goal.top },
    { label: text.kept, value: `${String(report.kept)} / ${String(data.words.length)}` },
    { label: text.entropy, value: two(report.entropy) },
  ];

  return (
    <div className="@container grid gap-4">
      <p className="m-0">
        <span className="g-label mr-2">{text.prompt}</span>
        <q className="font-mono">{data.prompt}</q>
      </p>
      <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <figure className="m-0 grid gap-2">
          <Bars report={report} label={text.chart} />
          <figcaption className="caption">{text.toy}</figcaption>
        </figure>
        <div className="grid min-w-0 gap-3">
          <KnobPicker label={text.knob} knobs={knobs} onPick={pickKnob} />
          {slider}
          <p className="caption m-0">{text.locked}</p>
          <Readings items={readings} />
          <Parts parts={parts} />
        </div>
      </div>
    </div>
  );
}
