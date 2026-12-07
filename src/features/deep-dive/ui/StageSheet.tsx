import type { ReactNode } from 'react';
import { splitSentences } from '@shared/lib/sentences';
import { fill } from '@shared/lib/template';
import { openMission } from '@shared/state/missions';
import type { GlossaryEntry } from '../domain/glossary';
import type { DeepLabels, Stage } from './types';

interface Props {
  readonly stage: Stage;
  readonly index: number;
  readonly total: number;
  readonly terms: readonly GlossaryEntry[];
  readonly labels: DeepLabels;
}

function Cell({
  title,
  tone,
  wide,
  children,
}: {
  readonly title: string;
  readonly tone: 'signal' | 'ice' | 'flare' | 'ok';
  readonly wide?: boolean;
  readonly children: ReactNode;
}) {
  return (
    <div className={`plate grid content-start gap-2 p-6 ${wide ? 'md:col-span-2' : ''}`}>
      <h4 className="m-0 font-display text-base font-semibold" data-tone={tone}>
        {title}
      </h4>
      {children}
    </div>
  );
}

export function StageSheet({ stage, index, total, terms, labels }: Props) {
  const how = stage.how ? splitSentences(stage.how) : [];
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="flex items-baseline justify-between gap-4 md:col-span-2" aria-live="polite">
        <h3 className="m-0 text-3xl font-semibold">{stage.name}</h3>
        <span className="telemetry">{fill(labels.stageOf, { n: String(index + 1), total: String(total) })}</span>
      </div>
      {how.length > 0 ? (
        <Cell title={labels.how} tone="signal" wide>
          <ul className="m-0 grid list-disc gap-1.5 pl-5 marker:text-signal">
            {how.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </Cell>
      ) : null}
      {stage.example ? (
        <Cell title={labels.example} tone="ice" wide>
          <p className="m-0 text-fg">{stage.example}</p>
        </Cell>
      ) : null}
      <Cell title={labels.hard} tone="flare" wide={!stage.did}>
        <p className="m-0">{stage.hard}</p>
      </Cell>
      {stage.did ? (
        <Cell title={labels.did} tone="ok">
          <p className="m-0">{stage.did}</p>
        </Cell>
      ) : null}
      {stage.mission ? (
        <div className="plate flex items-center justify-between gap-4 px-6 py-4 md:col-span-2">
          <p className="m-0">{labels.mission}</p>
          <button
            type="button"
            className="telemetry border border-signal/60 px-3 py-1.5 text-signal hover:bg-signal/10"
            onClick={() => {
              if (stage.mission) {
                openMission(stage.mission);
              }
            }}
          >
            {labels.play}
          </button>
        </div>
      ) : null}
      {terms.length > 0 ? (
        <Cell title={labels.terms} tone="ice" wide>
          <dl className="m-0 grid gap-x-6 gap-y-2 sm:grid-cols-[max-content_minmax(0,1fr)]">
            {terms.map((t) => (
              <div key={t.term} className="contents">
                <dt className="font-semibold text-fg">{t.term}</dt>
                <dd className="m-0 mb-2 sm:mb-0">{t.text}</dd>
              </div>
            ))}
          </dl>
        </Cell>
      ) : null}
    </div>
  );
}
