import { useState, type ChangeEvent, type MouseEvent } from 'react';
import { fill } from '@shared/lib/template';
import {
  edgeReport,
  insulator,
  withWeight,
  type EdgeReport,
  type Grid,
  type Kernel,
} from '../../../domain/convolution';
import { Readings } from '../../controls';
import type { ExerciseProps } from '../../types';
import type { ConvolutionData } from './schema';
import './style.css';

const percent = (v: number) => `${(v * 100).toFixed(0)}%`;

interface Cell {
  readonly kind: string;
  readonly opacity: number;
}

/** A square raster of `size` cells; `cells` may be smaller and is drawn centred, so a valid output shows its lost border. */
function Raster({
  size,
  cells,
  label,
}: {
  readonly size: number;
  readonly cells: readonly (readonly Cell[])[];
  readonly label: string;
}) {
  const offset = (size - cells.length) / 2;
  return (
    <svg viewBox={`0 0 ${String(size)} ${String(size)}`} className="conv-raster" role="img" aria-label={label}>
      {cells.map((line, r) =>
        line.map((cell, c) => (
          <rect
            key={`${String(r)}-${String(c)}`}
            x={c + offset}
            y={r + offset}
            width={1}
            height={1}
            className={`conv-${cell.kind}`}
            fillOpacity={cell.opacity}
          />
        )),
      )}
    </svg>
  );
}

function outputCells(report: EdgeReport, threshold: number): Cell[][] {
  const peak = Math.max(threshold, ...report.output.flat().map(Math.abs));
  return report.output.map((line) =>
    line.map((v) => ({ kind: v >= 0 ? 'pos' : 'neg', opacity: Math.min(Math.abs(v) / peak, 1) })),
  );
}

function matchKind(edge: boolean, hit: boolean): string {
  if (edge) {
    return hit ? 'hit' : 'missed';
  }
  return hit ? 'wrong' : 'none';
}

function matchCells(report: EdgeReport, threshold: number): Cell[][] {
  return report.output.map((line, r) =>
    line.map((v, c) => ({ kind: matchKind(report.edges[r]?.[c] === true, Math.abs(v) >= threshold), opacity: 1 })),
  );
}

function sameKernel(a: Kernel, b: Kernel): boolean {
  return a.every((line, i) => line.every((w, j) => w === b[i]?.[j]));
}

function KernelEditor({
  data,
  kernel,
  onWeight,
}: {
  readonly data: ConvolutionData;
  readonly kernel: Kernel;
  readonly onWeight: (e: ChangeEvent<HTMLSelectElement>) => void;
}) {
  return (
    <fieldset className="g-panel m-0 min-w-0">
      <legend className="g-label">{data.text.kernel}</legend>
      <div className="conv-kernel">
        {kernel.map((line, r) =>
          line.map((w, c) => (
            <select
              key={`${String(r)}-${String(c)}`}
              aria-label={fill(data.text.weight, { row: r + 1, col: c + 1 })}
              data-row={r}
              data-col={c}
              value={w}
              onChange={onWeight}
              className="conv-weight"
            >
              {data.weights.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          )),
        )}
      </div>
    </fieldset>
  );
}

function Maps({
  data,
  image,
  report,
}: {
  readonly data: ConvolutionData;
  readonly image: Grid;
  readonly report: EdgeReport;
}) {
  const { text, goal } = data;
  const size = data.image.size;
  const maps = [
    { id: 'image', caption: text.image, label: text.imageLabel, cells: image.map((line) => line.map(pixel)) },
    { id: 'output', caption: text.output, label: text.outputLabel, cells: outputCells(report, goal.threshold) },
    { id: 'match', caption: text.match, label: text.matchLabel, cells: matchCells(report, goal.threshold) },
  ];
  const keys = (['hit', 'missed', 'wrong'] as const).map((kind) => ({ kind, label: text.legend[kind] }));
  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-3">
        {maps.map((m) => (
          <figure key={m.id} className="m-0 grid gap-1">
            <Raster size={size} cells={m.cells} label={m.label} />
            <figcaption className="g-label">{m.caption}</figcaption>
          </figure>
        ))}
      </div>
      <ul className="atlas-legend m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0">
        {keys.map((k) => (
          <li key={k.kind} className="flex items-center gap-2">
            <span className={`conv-key conv-${k.kind}`} aria-hidden="true" />
            {k.label}
          </li>
        ))}
      </ul>
    </>
  );
}

function pixel(v: number): Cell {
  return { kind: 'pixel', opacity: v };
}

export default function ConvolutionExercise({ data, onWin }: ExerciseProps<ConvolutionData>) {
  const { text, goal } = data;
  const [image] = useState(() => insulator(data.image));
  const [kernel, setKernel] = useState<Kernel>(data.initial);
  const report = edgeReport(image, kernel, goal);

  function apply(next: Kernel) {
    setKernel(next);
    const r = edgeReport(image, next, goal);
    if (r.met) {
      onWin({ found: percent(r.found), wrong: percent(r.falseAlarms) });
    }
  }
  function changeWeight(e: ChangeEvent<HTMLSelectElement>) {
    const row = Number(e.target.dataset.row);
    const col = Number(e.target.dataset.col);
    apply(withWeight(kernel, row, col, Number(e.target.value)));
  }
  function pickPreset(e: MouseEvent<HTMLButtonElement>) {
    const preset = data.presets[Number(e.currentTarget.dataset.index)];
    if (preset) {
      apply(preset.kernel);
    }
  }

  const presets = data.presets.map((p, i) => ({ name: p.name, index: i, pressed: sameKernel(p.kernel, kernel) }));
  const n = report.outSize;
  const readings = [
    { label: text.found, value: percent(report.found), good: report.found >= goal.minFound },
    { label: text.falseAlarms, value: percent(report.falseAlarms), good: report.falseAlarms <= goal.maxFalse },
    { label: text.sum, value: String(report.sum) },
    { label: fill(text.size, { in: data.image.size }), value: `${String(n)}×${String(n)}` },
  ];

  return (
    <div className="@container grid gap-4">
      <Maps data={data} image={image} report={report} />
      <div className="grid items-start gap-3 @xl:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
        <KernelEditor data={data} kernel={kernel} onWeight={changeWeight} />
        <div className="grid min-w-0 gap-2" role="group" aria-label={text.presets}>
          <span className="g-label">{text.presets}</span>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2">
            {presets.map((p) => (
              <button
                key={p.name}
                type="button"
                className="g-choice"
                aria-pressed={p.pressed}
                data-index={p.index}
                onClick={pickPreset}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      </div>
      <Readings items={readings} />
      <p className="caption m-0">{text.note}</p>
    </div>
  );
}
