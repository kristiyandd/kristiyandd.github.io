import { useState } from 'react';
import { fill } from '@shared/lib/template';
import { maxOverlap } from '../../../domain/chunking';
import { frameOf, type Frame } from '../../../domain/plot';
import { Readings, Slider } from '../../controls';
import type { ExerciseProps } from '../../types';
import { measure, type Measured } from './measure';
import type { ChunkingData } from './schema';
import './style.css';

const LANE = 16;
const GAP = 4;
const percent = (v: number) => `${String(Math.round(v * 100))}%`;
const whole = (v: number) => String(Math.round(v));

function ChunkRect({ frame, start, words, index }: { frame: Frame; start: number; words: number; index: number }) {
  const y = frame.top + (index % 2) * (LANE + GAP);
  const x = frame.x(start);
  return <rect x={x} y={y} width={Math.max(frame.x(start + words) - x, 1)} height={LANE} className="atlas-chunk" />;
}

function AnswerMark({ frame, span, found }: { frame: Frame; span: readonly [number, number]; found: boolean }) {
  const x = frame.x(span[0]);
  const kind = found ? 'atlas-answer-found' : 'atlas-answer-missed';
  return (
    <rect
      x={x}
      y={frame.top + 2 * (LANE + GAP) + GAP}
      width={Math.max(frame.x(span[1]) - x, 2)}
      height={LANE}
      className={kind}
    />
  );
}

function Strip({ data, measured }: { readonly data: ChunkingData; readonly measured: Measured }) {
  const frame = frameOf({ x: [0, measured.total], y: [0, 1], height: 120 });
  const axis = frame.top + 3 * (LANE + GAP) + GAP;
  const marks = data.questions.flatMap((q, i) => {
    const span = measured.spans[i];
    return span ? [{ key: q.ask, span, found: measured.report.found[i] === true }] : [];
  });
  return (
    <svg
      viewBox={`0 0 ${String(frame.width)} ${String(axis + 24)}`}
      className="atlas-plot block h-auto w-full"
      role="img"
      aria-label={data.text.plot}
    >
      {measured.chunks.map((c) => (
        <ChunkRect key={c.index} frame={frame} start={c.start} words={c.words} index={c.index} />
      ))}
      {marks.map((m) => (
        <AnswerMark key={m.key} frame={frame} span={m.span} found={m.found} />
      ))}
      <g className="atlas-axis">
        <line x1={frame.left} x2={frame.right} y1={axis} y2={axis} />
        {frame.xTicks.map((t) => (
          <text key={t} x={frame.x(t)} y={axis + 14} textAnchor="middle">
            {t}
          </text>
        ))}
        <text x={frame.right} y={axis - 4} textAnchor="end" className="atlas-axis-label">
          {data.text.words}
        </text>
      </g>
    </svg>
  );
}

function QuestionRow({ ask, found, text }: { ask: string; found: boolean; text: ChunkingData['text'] }) {
  const kind = found ? 'atlas-answer-found' : 'atlas-answer-missed';
  const status = found ? text.found : text.missed;
  return (
    <li className="flex items-baseline justify-between gap-3">
      <span>{ask}</span>
      <b className={`atlas-status ${kind}`}>{status}</b>
    </li>
  );
}

export default function ChunkingExercise({ data, onWin }: ExerciseProps<ChunkingData>) {
  const { text, target } = data;
  const [size, setSize] = useState(data.size.initial);
  const [overlap, setOverlap] = useState(data.overlap.initial);
  const measured = measure(data, size, overlap);
  const { report } = measured;

  function apply(nextSize: number, nextOverlap: number) {
    setSize(nextSize);
    setOverlap(nextOverlap);
    const m = measure(data, nextSize, nextOverlap);
    if (m.won) {
      onWin({
        recall: percent(m.report.recall),
        context: whole(m.report.context),
        duplication: percent(m.report.duplication),
      });
    }
  }
  function changeSize(next: number) {
    apply(next, Math.min(overlap, maxOverlap(next)));
  }
  function changeOverlap(next: number) {
    apply(size, next);
  }

  const overlapRange = { ...data.overlap, max: Math.min(data.overlap.max, maxOverlap(size)) };
  const readings = [
    { label: text.recall, value: percent(report.recall), good: report.recall >= target.recall },
    { label: text.context, value: whole(report.context), good: report.context <= target.context },
    { label: text.duplication, value: percent(report.duplication), good: report.duplication <= target.duplication },
    { label: text.chunks, value: String(report.chunks) },
  ];
  const note = fill(text.note, { total: measured.total });

  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <figure className="m-0 grid gap-3">
          <Strip data={data} measured={measured} />
          <ul className="atlas-questions m-0 grid list-none gap-1 p-0">
            {data.questions.map((q, i) => (
              <QuestionRow key={q.ask} ask={q.ask} found={report.found[i] === true} text={text} />
            ))}
          </ul>
        </figure>
        <div className="grid min-w-0 gap-3">
          <Slider label={text.size} range={data.size} value={size} format={whole} onChange={changeSize} />
          <Slider label={text.overlap} range={overlapRange} value={overlap} format={whole} onChange={changeOverlap} />
          <Readings items={readings} />
          <p className="caption m-0">{note}</p>
        </div>
      </div>
    </div>
  );
}
