import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { StrictIsland } from '@shared/react/StrictIsland';
import { createGlossary } from '../domain/glossary';
import { StageSheet } from './StageSheet';
import type { DeepDiveProps } from './types';

const TRACE_STEP_MS = 1300;

function useTrace(range: { from: number; to: number } | undefined, onStep: (index: number) => void) {
  const [running, setRunning] = useState(false);
  const timerRef = useRef(0);
  const stop = () => {
    window.clearTimeout(timerRef.current);
    setRunning(false);
  };
  useEffect(
    () => () => {
      window.clearTimeout(timerRef.current);
    },
    [],
  );
  const start = () => {
    if (!range) {
      return;
    }
    window.clearTimeout(timerRef.current);
    setRunning(true);
    const visit = (i: number) => {
      onStep(i);
      timerRef.current = window.setTimeout(() => {
        if (i + 1 < range.to) {
          visit(i + 1);
        } else {
          setRunning(false);
        }
      }, TRACE_STEP_MS);
    };
    visit(range.from);
  };
  return { running, toggle: running ? stop : start, stop };
}

interface PhasesProps {
  readonly phases: DeepDiveProps['phases'];
  readonly stages: DeepDiveProps['stages'];
  readonly current: number;
  readonly onChoose: (index: number) => void;
  readonly onKey: (event: KeyboardEvent<HTMLButtonElement>) => void;
  readonly labels: DeepDiveProps['labels'];
}

function Phases({ phases, stages, current, onChoose, onKey, labels }: PhasesProps) {
  return (
    <div className="grid gap-7" role="group" aria-label={labels.stages} data-pipeline>
      {phases.map((phase) => (
        <section key={phase.name} className="grid gap-3">
          <h3 className="telemetry m-0 flex items-baseline gap-3 font-normal">
            <span className="font-medium text-signal">{phase.name}</span>
            {phase.cadence}
          </h3>
          <ol className="stage-grid m-0 list-none p-0">
            {stages.slice(phase.from, phase.to).map((s, k) => {
              const index = phase.from + k;
              return (
                <li key={s.name}>
                  <button
                    type="button"
                    className="tile stage-tile"
                    aria-pressed={index === current}
                    data-stage={index}
                    onKeyDown={onKey}
                    onClick={() => {
                      onChoose(index);
                    }}
                  >
                    <span className="telemetry">{String(index + 1).padStart(2, '0')}</span>
                    <span className="font-medium text-fg">{s.name}</span>
                    {s.mission ? <span className="mission-mark" title={labels.missionMark} /> : null}
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="caption m-0">{phase.result}</p>
        </section>
      ))}
    </div>
  );
}

function DeepDiveBody({ stages, phases, glossary, example, tracePhase, labels }: DeepDiveProps) {
  const [current, setCurrent] = useState(() => phases.find((p) => p.name === tracePhase)?.from ?? 0);
  const [terms] = useState(() => createGlossary(glossary));
  const trace = useTrace(
    phases.find((p) => p.name === tracePhase),
    setCurrent,
  );
  const stage = stages[current];

  const choose = (index: number) => {
    trace.stop();
    setCurrent(index);
  };
  const onKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (delta === 0) {
      return;
    }
    event.preventDefault();
    const next = (current + delta + stages.length) % stages.length;
    choose(next);
    const pipeline = event.currentTarget.closest('[data-pipeline]');
    pipeline?.querySelector<HTMLButtonElement>(`[data-stage="${String(next)}"]`)?.focus();
  };

  return (
    <div className="grid gap-8">
      <div className="plate grid gap-6 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="telemetry m-0">{labels.hint}</p>
          <button
            type="button"
            onClick={trace.toggle}
            className="telemetry border border-signal/60 px-3 py-1.5 text-signal hover:bg-signal/10"
          >
            {trace.running ? labels.stop : labels.trace}
          </button>
        </div>
        {example ? <p className="m-0 border-l-2 border-signal/60 bg-signal/5 px-4 py-3 text-fg">{example}</p> : null}
        <Phases phases={phases} stages={stages} current={current} onChoose={choose} onKey={onKey} labels={labels} />
      </div>
      {stage ? (
        <StageSheet
          stage={stage}
          index={current}
          total={stages.length}
          terms={stage.how ? terms.termsIn(stage.how) : []}
          labels={labels}
        />
      ) : null}
    </div>
  );
}

export function DeepDive(props: DeepDiveProps) {
  return (
    <StrictIsland>
      <DeepDiveBody {...props} />
    </StrictIsland>
  );
}
