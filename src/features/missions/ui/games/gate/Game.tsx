import type { z } from 'astro/zod';
import { useState } from 'react';
import { emphasis } from '@shared/lib/emphasis';
import { fill } from '@shared/lib/template';
import {
  currentText,
  isPublished,
  runGate,
  score,
  toggleFlag,
  type GateFailure,
  type Sentence,
} from '../../../domain/gate';
import type { GameProps } from '../../types';
import type { gateData } from './schema';

type GateData = z.infer<typeof gateData>;
type Labels = GateData['labels'];
type Phase = 'draft' | 'checked' | 'repaired' | 'rechecked';

interface Tag {
  readonly text: string;
  readonly tone: string;
  readonly state?: 'good' | 'bad';
}

function tagFor(sentence: Sentence, flagged: boolean, phase: Phase, labels: Labels): Tag | null {
  const repaired = phase === 'repaired' || phase === 'rechecked';
  if (phase === 'draft') {
    return null;
  }
  if (sentence.bad === undefined) {
    return flagged && !repaired ? { text: labels.falseAlarm, tone: 'text-dim' } : null;
  }
  if (repaired) {
    return { text: labels.rewritten, tone: 'text-lane-ml', state: 'good' };
  }
  const verdict = flagged ? labels.caughtIt : labels.missedIt;
  return { text: `${labels[sentence.bad]} · ${sentence.why ?? ''} · ${verdict}`, tone: 'text-flare', state: 'bad' };
}

interface DraftLineProps {
  readonly sentence: Sentence;
  readonly flagged: boolean;
  readonly phase: Phase;
  readonly labels: Labels;
  readonly onToggle: () => void;
}

function DraftLine({ sentence, flagged, phase, labels, onToggle }: DraftLineProps) {
  const tag = tagFor(sentence, flagged, phase, labels);
  const repaired = phase === 'repaired' || phase === 'rechecked';
  return (
    <button
      type="button"
      className="g-choice text-sm"
      aria-pressed={flagged}
      data-state={tag?.state}
      disabled={phase !== 'draft'}
      onClick={onToggle}
    >
      {currentText(sentence, repaired)}
      {tag ? <span className={`mt-1 block font-mono text-xs ${tag.tone}`}>{tag.text}</span> : null}
    </button>
  );
}

function failureLine(failure: GateFailure, labels: Labels): string {
  return failure.kind === 'validator'
    ? fill(labels.validatorLine, { n: failure.sentence, figures: failure.figures.join(', ') })
    : fill(labels.reviewerLine, { n: failure.sentence, why: failure.why });
}

function ScoreLine({ data, flags }: { readonly data: GateData; readonly flags: ReadonlySet<number> }) {
  const { caught, total, alarms } = score(data.draft, flags);
  const alarmText =
    alarms > 0 ? fill(alarms > 1 ? data.labels.alarmMany : data.labels.alarmOne, { count: alarms }) : '';
  const text = fill(data.labels.score, { caught, total, alarms: alarmText });
  return (
    <p className="m-0 mt-2 text-sm">
      {emphasis(text).map((s, i) =>
        s.strong ? (
          <b key={`${s.text}-${String(i)}`} className="text-fg">
            {s.text}
          </b>
        ) : (
          s.text
        ),
      )}
    </p>
  );
}

interface ReportProps {
  readonly data: GateData;
  readonly phase: Phase;
  readonly failures: readonly GateFailure[];
  readonly flags: ReadonlySet<number>;
}

function Report({ data, phase, failures, flags }: ReportProps) {
  const { labels } = data;
  if (phase === 'draft' || phase === 'repaired') {
    return (
      <div className="g-out grid gap-1" aria-live="polite">
        <span className="g-label">{labels.gate}</span>
        {phase === 'draft' ? labels.waiting : labels.repaired}
      </div>
    );
  }
  const blocked = failures.length > 0;
  return (
    <div className="g-out grid gap-1" data-state={blocked ? 'bad' : 'good'} aria-live="polite">
      <span className="g-label">{blocked ? labels.blocked : labels.passed}</span>
      {blocked
        ? failures.map((f) => (
            <span key={f.sentence} className="font-mono text-xs">
              {failureLine(f, labels)}
            </span>
          ))
        : labels.passedNote}
      {phase === 'checked' ? <ScoreLine data={data} flags={flags} /> : null}
    </div>
  );
}

function FactPack({ data }: { readonly data: GateData }) {
  return (
    <section className="g-panel content-start gap-0">
      <h4 className="g-label m-0 mb-2 font-normal">{data.labels.facts}</h4>
      <dl className="m-0">
        {data.facts.map((f) => (
          <div key={f.key} className="border-t border-hairline py-1.5 text-sm">
            <dt className="font-mono text-xs text-dim">{f.key}</dt>
            <dd className="m-0 text-fg">{f.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function GateGame({ data, onWin }: GameProps<GateData>) {
  const [flags, setFlags] = useState<ReadonlySet<number>>(() => new Set());
  const [phase, setPhase] = useState<Phase>('draft');
  const repaired = phase === 'repaired' || phase === 'rechecked';
  const failures = runGate(data.draft, repaired, data.known);

  const check = () => {
    if (!repaired) {
      setPhase('checked');
      return;
    }
    if (phase === 'repaired' && isPublished(failures, true)) {
      onWin();
    }
    setPhase('rechecked');
  };

  return (
    <div className="grid gap-3">
      <div className="grid gap-3 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <FactPack data={data} />
        <section className="g-panel content-start">
          <h4 className="g-label m-0 font-normal">{data.labels.draft}</h4>
          {data.draft.map((s, i) => (
            <DraftLine
              key={s.text}
              sentence={s}
              flagged={flags.has(i)}
              phase={phase}
              labels={data.labels}
              onToggle={() => {
                setFlags((prev) => toggleFlag(prev, i));
              }}
            />
          ))}
        </section>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="g-button" data-primary="true" onClick={check}>
          {data.labels.check}
        </button>
        <button
          type="button"
          className="g-button"
          disabled={phase !== 'checked' || failures.length === 0}
          onClick={() => {
            setPhase('repaired');
          }}
        >
          {data.labels.repair}
        </button>
      </div>
      <Report data={data} phase={phase} failures={failures} flags={flags} />
    </div>
  );
}
