import { useState } from 'react';
import { openIncident } from '@shared/state/incidents';
import { openMission } from '@shared/state/missions';
import { Alternatives } from './Alternatives';
import { Checklist } from './Checklist';
import type { CardView, LessonLabels } from './types';

interface Props {
  readonly card: CardView;
  readonly lessonNumber: string;
  readonly cardNumber: string;
  readonly labels: LessonLabels;
  /** Tells the story that the visitor is reading something inside the card, so auto-advance waits. */
  readonly onHold: (reason: string, holding: boolean) => void;
  /** Announce the card to screen readers only when the visitor moved to it, not on every automatic turn. */
  readonly live: boolean;
}

function Steps({ card, onHold }: Pick<Props, 'card' | 'onHold'>) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <ol className="lesson-steps m-0 grid list-none gap-2 p-0">
      {card.steps.map((step, i) => {
        const expanded = open === i;
        return (
          <li key={step.text} style={{ animationDelay: `${String(0.12 + i * 0.12)}s` }}>
            {step.details ? (
              <>
                <button
                  type="button"
                  className="lesson-step"
                  aria-expanded={expanded}
                  onClick={() => {
                    setOpen(expanded ? null : i);
                    onHold('step', !expanded);
                  }}
                >
                  {step.text}
                  <span aria-hidden="true" className="text-signal">
                    {expanded ? '−' : '+'}
                  </span>
                </button>
                {expanded ? (
                  <div className="grid gap-2 border-l border-hairline-strong px-4 py-3">
                    {step.details.map((d) => (
                      <p key={d.title} className="m-0">
                        <b className="block font-semibold text-fg">{d.title}</b>
                        {d.text}
                      </p>
                    ))}
                  </div>
                ) : null}
              </>
            ) : (
              <span className="lesson-step">{step.text}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function Where({ card, fallback }: { readonly card: CardView; readonly fallback: string }) {
  return (
    <p className="m-0">
      <b className="telemetry mb-1 block text-signal">{card.whereLabel ?? fallback}</b>
      {card.where}
      {card.source ? (
        <a
          href={card.source.url}
          className="telemetry mt-1 block text-signal underline-offset-4 hover:underline"
          target="_blank"
          rel="noopener noreferrer"
        >
          {card.source.name}
        </a>
      ) : null}
    </p>
  );
}

export function LessonCard({ card, lessonNumber, cardNumber, labels, onHold, live }: Props) {
  const action = 'telemetry border border-signal/60 px-3 py-1.5 text-signal hover:bg-signal/10';
  return (
    <article className="grid content-start gap-4" aria-live={live ? 'polite' : 'off'}>
      <header className="flex items-center justify-between border-b border-hairline pb-3">
        <span className="font-display font-bold text-fg">{labels.brand}</span>
        <span className="telemetry text-signal">{labels.kicker}</span>
      </header>
      <p className="telemetry m-0 text-signal">
        {labels.lesson} {lessonNumber} / {cardNumber}
      </p>
      <h3 className="m-0 text-[clamp(1.5rem,2.6vw,2rem)] leading-tight font-semibold">{card.title}</h3>
      <p className="m-0 text-ice">{card.problem}</p>
      <Steps key={card.title} card={card} onHold={onHold} />
      <Where card={card} fallback={labels.whereDefault} />
      {card.alternatives ? (
        <Alternatives
          data={card.alternatives}
          labels={labels.alternatives}
          onToggle={(o) => {
            onHold('alternatives', o);
          }}
        />
      ) : null}
      {card.checklist ? (
        <Checklist
          data={card.checklist}
          labels={labels.checklist}
          onToggle={(o) => {
            onHold('checklist', o);
          }}
        />
      ) : null}
      {card.mission || card.incident ? (
        <div className="flex flex-wrap gap-2">
          {card.mission ? (
            <button
              type="button"
              className={action}
              onClick={() => {
                if (card.mission) {
                  openMission(card.mission);
                }
              }}
            >
              {labels.play}
            </button>
          ) : null}
          {card.incident ? (
            <button
              type="button"
              className={action}
              onClick={() => {
                if (card.incident) {
                  openIncident(card.incident);
                }
              }}
            >
              {labels.incident}
            </button>
          ) : null}
        </div>
      ) : null}
      <footer className="telemetry mt-2 flex flex-wrap justify-between gap-2 border-t border-hairline pt-3">
        <span>{labels.footerLeft}</span>
        <span>{labels.footerRight}</span>
      </footer>
    </article>
  );
}
