import type { CSSProperties } from 'react';
import type { CandidateFate, SearchTrace } from '../domain/search';
import { queryChips, traceRows, type TraceRow } from '../domain/trace';

export interface TraceCopy {
  readonly summary: string;
  readonly note: string;
  readonly query: string;
  readonly dropped: string;
  readonly added: string;
  readonly candidates: string;
  readonly legend: string;
  readonly keyword: string;
  readonly spelling: string;
  readonly fates: Readonly<Record<CandidateFate, string>>;
}

interface Props {
  readonly trace: SearchTrace;
  readonly copy: TraceCopy;
}

/** The question word by word: words left out struck through, equivalents added after the word they came from. */
function QueryWords({ trace, copy }: Props) {
  return (
    <ol className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0" aria-label={copy.query}>
      {queryChips(trace).map((chip) => (
        <li key={chip.key} className="inline-flex flex-wrap gap-1.5">
          <span className="trace-word" data-dropped={chip.dropped}>
            {chip.word}
            {chip.dropped ? <span className="sr-only"> ({copy.dropped})</span> : null}
          </span>
          {chip.added.map((word) => (
            <span key={word} className="trace-word" data-added="true">
              <span className="sr-only">{copy.added}: </span>+{word}
            </span>
          ))}
        </li>
      ))}
    </ol>
  );
}

/** The row's place in the opening animation, and its two bar widths, as custom properties for the CSS. */
function rowStyle(row: TraceRow, index: number): CSSProperties {
  return {
    '--n': index,
    '--keyword': `${String(row.keywordPct)}%`,
    '--spelling': `${String(row.spellingPct)}%`,
  } as CSSProperties;
}

function CandidateRow({
  row,
  copy,
  index,
}: {
  readonly row: TraceRow;
  readonly copy: TraceCopy;
  readonly index: number;
}) {
  return (
    <li className="trace-row" data-fate={row.fate} style={rowStyle(row, index)}>
      <span className="trace-source">{row.source}</span>
      <span
        className="trace-bar"
        aria-hidden="true"
        title={`${copy.keyword} ${row.keyword} + ${copy.spelling} ${row.spelling}`}
      >
        <span className="trace-keyword" />
        <span className="trace-spelling" />
      </span>
      <span className="trace-score">
        {row.score}
        <span className="sr-only">
          {' '}
          ({copy.keyword} {row.keyword}, {copy.spelling} {row.spelling})
        </span>
      </span>
      <span className="trace-fate">{copy.fates[row.fate]}</span>
    </li>
  );
}

/**
 * How an answer was found, from the numbers the search itself used: the words it searched for, then every
 * passage it scored, each bar split into its keyword and spelling shares, and what became of it.
 */
export function TraceView({ trace, copy }: Props) {
  const rows = traceRows(trace.candidates);
  return (
    <details className="trace mt-3">
      <summary className="telemetry cursor-pointer hover:text-fg">{copy.summary}</summary>
      <div className="grid gap-4 pt-3">
        <p className="caption m-0">{copy.note}</p>
        <QueryWords trace={trace} copy={copy} />
        <div className="grid gap-2">
          <p className="telemetry m-0">{copy.candidates}</p>
          <ol className="m-0 grid list-none gap-1.5 p-0">
            {rows.map((row, i) => (
              <CandidateRow key={row.key} row={row} copy={copy} index={i} />
            ))}
          </ol>
          <p className="caption m-0">
            <span className="trace-swatch trace-keyword" aria-hidden="true" /> {copy.keyword}
            <span className="trace-swatch trace-spelling ml-3" aria-hidden="true" /> {copy.spelling}
            <span className="block">{copy.legend}</span>
          </p>
        </div>
      </div>
    </details>
  );
}
