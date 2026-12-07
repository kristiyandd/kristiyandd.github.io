import { useState } from 'react';
import { arrange } from '../domain/incidents';
import type { IncidentLabels, IncidentView } from './types';

interface Props {
  readonly incident: IncidentView;
  readonly position: string;
  readonly seed: number;
  readonly labels: IncidentLabels;
  readonly onAnswer: (right: boolean) => void;
  readonly onNext: () => void;
}

export function IncidentCard({ incident, position, seed, labels, onAnswer, onNext }: Props) {
  const [picked, setPicked] = useState<string | null>(null);
  const options = arrange(incident.right, incident.wrong, seed);
  const right = picked === incident.right;
  return (
    <article className="plate grid content-start gap-4 p-6">
      <p className="telemetry m-0">{position}</p>
      <h4 className="m-0 font-display text-xl leading-snug font-semibold text-fg">{incident.symptom}</h4>
      <p className="telemetry m-0 text-signal">{labels.ask}</p>
      <div className="grid gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            className="g-choice"
            disabled={picked !== null}
            data-state={
              picked === null ? undefined : option === incident.right ? 'good' : option === picked ? 'bad' : undefined
            }
            onClick={() => {
              setPicked(option);
              onAnswer(option === incident.right);
            }}
          >
            {option}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {picked !== null ? (
          <p className="g-out m-0" data-state={right ? 'good' : 'bad'}>
            {right ? labels.right : labels.wrong}
          </p>
        ) : null}
      </div>
      {picked !== null ? (
        <div className="grid gap-4">
          {incident.parts.map((part) => (
            <section key={part.title} className="grid gap-1.5">
              <h5 className="m-0 font-semibold text-fg">{part.title}</h5>
              <ul className="m-0 grid gap-1 pl-5">
                {part.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </section>
          ))}
          <button type="button" className="g-button justify-self-start" data-primary="true" onClick={onNext}>
            {labels.next}
          </button>
        </div>
      ) : null}
    </article>
  );
}
