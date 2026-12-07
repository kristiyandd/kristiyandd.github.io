import { useId, useState, type ChangeEvent, type CSSProperties, type SubmitEvent } from 'react';
import { fill } from '@shared/lib/template';
import {
  levelCounts,
  MAX_JOB_CHARS,
  missingTerms,
  type FitLevel,
  type JobMatch,
  type RequirementFit,
} from '../domain/match';

export interface MatchUiCopy {
  readonly label: string;
  readonly placeholder: string;
  readonly button: string;
  readonly sample: string;
  readonly sampleText: string;
  readonly note: string;
  readonly fit: string;
  readonly count: string;
  readonly summary: string;
  readonly levels: Readonly<Record<FitLevel, string>>;
  readonly evidence: string;
  readonly missing: string;
}

const LEVELS: readonly FitLevel[] = ['strong', 'partial', 'gap'];

interface FormProps {
  readonly copy: MatchUiCopy;
  readonly busy: boolean;
  readonly hidden: boolean;
  readonly onMatch: (jobDescription: string) => void;
  readonly onType: () => void;
}

/** Where a recruiter pastes a role; the agents match it against the CV on the board. */
export function MatchForm({ copy, busy, hidden, onMatch, onType }: FormProps) {
  const [text, setText] = useState('');
  const fieldId = useId();

  function edit(event: ChangeEvent<HTMLTextAreaElement>) {
    setText(event.target.value);
    onType();
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (text.trim()) {
      onMatch(text);
    }
  }

  function trySample() {
    setText(copy.sampleText);
    onMatch(copy.sampleText);
  }

  return (
    <form className="plate grid gap-3 p-4" hidden={hidden} onSubmit={submit}>
      <label htmlFor={fieldId} className="telemetry text-fg">
        {copy.label}
      </label>
      <textarea
        id={fieldId}
        value={text}
        rows={6}
        maxLength={MAX_JOB_CHARS}
        onChange={edit}
        placeholder={copy.placeholder}
        aria-busy={busy}
        className="min-h-32 w-full resize-y border border-hairline bg-transparent p-3 text-sm text-fg placeholder:text-dim focus:border-signal focus:outline-none"
      />
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="telemetry border border-signal bg-signal px-3 py-2 text-void hover:bg-ice">
          {copy.button}
        </button>
        <button
          type="button"
          className="telemetry border border-hairline px-3 py-2 hover:border-hairline-strong hover:text-fg"
          onClick={trySample}
        >
          {copy.sample}
        </button>
      </div>
    </form>
  );
}

/** The one line a screen reader hears when a match is ready; the rows stay for reading at one's own pace. */
export function matchSummary(result: JobMatch, copy: MatchUiCopy): string {
  const counts = levelCounts(result);
  return fill(copy.summary, {
    pct: String(result.pct),
    strong: String(counts.strong),
    partial: String(counts.partial),
    gap: String(counts.gap),
  });
}

/** The overall fit as a ring that fills to the percentage. */
function FitRing({ pct, level }: { readonly pct: number; readonly level: FitLevel }) {
  return (
    <svg className="fit-ring" data-fit={level} viewBox="0 0 100 100" aria-hidden="true">
      <circle className="fit-track" cx="50" cy="50" r="42" />
      {pct > 0 ? (
        <circle className="fit-arc" cx="50" cy="50" r="42" pathLength={100} style={{ '--pct': pct } as CSSProperties} />
      ) : null}
      <text x="50" y="57" textAnchor="middle" className="fit-value">
        {pct}%
      </text>
    </svg>
  );
}

function Caption({ requirement, copy }: { readonly requirement: RequirementFit; readonly copy: MatchUiCopy }) {
  const missing = missingTerms(requirement);
  const parts = [
    ...(requirement.evidence ? [fill(copy.evidence, { source: requirement.evidence.source })] : []),
    ...(missing.length > 0 ? [fill(copy.missing, { terms: missing.join(', ') })] : []),
  ];
  return <p className="caption m-0">{parts.join(' · ')}</p>;
}

interface RowProps {
  readonly requirement: RequirementFit;
  readonly index: number;
  readonly copy: MatchUiCopy;
}

function MatchRow({ requirement, index, copy }: RowProps) {
  return (
    <li className="match-row" data-fit={requirement.level} style={{ '--i': index } as CSSProperties}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-fg">{requirement.text}</span>
        <span className="match-level telemetry shrink-0" data-fit={requirement.level}>
          {copy.levels[requirement.level]}
        </span>
      </div>
      <span className="match-meter" aria-hidden="true">
        <span style={{ '--fit': requirement.fit } as CSSProperties} />
      </span>
      <Caption requirement={requirement} copy={copy} />
    </li>
  );
}

/** The match, requirement by requirement: how much of it my CV covers, the passage that shows it, what is missing. */
export function MatchResult({ result, copy }: { readonly result: JobMatch; readonly copy: MatchUiCopy }) {
  const counts = levelCounts(result);
  return (
    <section className="grid gap-4" aria-label={matchSummary(result, copy)}>
      <div className="flex items-center gap-5">
        <FitRing pct={result.pct} level={result.level} />
        <div className="grid gap-1">
          <p className="m-0 text-2xl font-semibold text-fg">
            {result.pct}% {copy.fit}
          </p>
          <p className="telemetry m-0 flex flex-wrap gap-x-3">
            <span>{fill(copy.count, { n: String(result.requirements.length) })}</span>
            {LEVELS.map((level) => (
              <span key={level} className="match-level" data-fit={level}>
                {copy.levels[level]} {counts[level]}
              </span>
            ))}
          </p>
        </div>
      </div>
      <ol className="m-0 grid list-none gap-2 p-0">
        {result.requirements.map((r, i) => (
          <MatchRow key={r.text} requirement={r} index={i} copy={copy} />
        ))}
      </ol>
      <p className="caption m-0">{copy.note}</p>
    </section>
  );
}
