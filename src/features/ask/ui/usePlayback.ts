import { useEffect, useRef, useState } from 'react';
import type { Mood } from '../domain/agentMap';
import type { Passage } from '../domain/corpus';
import { evidenceOf } from '../domain/match';
import type { AgentEvent, AgentId, Outcome, Planner, Run } from '../domain/run';

/** The CV passages in play right now and where they flow: to the agent reading them, or into the core. */
export interface Focus {
  readonly passages: readonly Passage[];
  readonly to: AgentId | 'core';
}

export interface Playback {
  readonly statuses: Readonly<Partial<Record<AgentId, string>>>;
  readonly active: AgentId | null;
  readonly mood: Mood;
  readonly outcome: Outcome | null;
  readonly busy: boolean;
  readonly focus: Focus | null;
  /** The question behind the current answer, so it can be shared; null for a job match. */
  readonly question: string | null;
  /** The agent busy with a simulated background task. */
  readonly pinged: AgentId | null;
  readonly ask: (query: string) => void;
  /** Plays a prepared run, such as a job match; `said` is what the visitor's line in the log reads. */
  readonly play: (said: string, run: Run) => void;
  /** Shows a simulated idle task under its agent, with the passage it reads, if any. */
  readonly showIdle: (agent: AgentId, status: string, passage?: Passage) => void;
}

const IDLE_MOOD_AFTER_MS = 2600;

/** After an answer, its source flows into the core; any other ending leaves nothing in play. */
function focusFor(outcome: Outcome): Focus | null {
  if (outcome.kind === 'match') {
    const evidence = evidenceOf(outcome.result);
    return evidence.length > 0 ? { passages: evidence, to: 'core' } : null;
  }
  const top = outcome.kind === 'answer' ? outcome.hits[0] : undefined;
  return top ? { passages: [top.passage], to: 'core' } : null;
}

function moodFor(outcome: Outcome): Mood {
  return outcome.kind === 'blocked'
    ? 'alert'
    : outcome.kind === 'answer' || outcome.kind === 'match'
      ? 'speak'
      : 'idle';
}

/** Timers that a new run cancels in one go, and that unmounting clears (StrictMode-safe). */
function useTimers() {
  const timersRef = useRef<number[]>([]);
  const cancel = () => {
    timersRef.current.forEach((t) => {
      clearTimeout(t);
    });
    timersRef.current = [];
  };
  useEffect(() => cancel, []);
  const after = (ms: number, fn: () => void) => {
    timersRef.current.push(window.setTimeout(fn, ms));
  };
  return { after, cancel };
}

/**
 * Plays a planner run event by event. A new question cancels the one in flight, so repeated submits never
 * interleave, and unmounting clears every timer (StrictMode-safe).
 */
export function usePlayback(
  planner: Planner,
  onRoute: (target: string) => void,
  log: (who: AgentId | 'you', text: string) => void,
): Playback {
  const [statuses, setStatuses] = useState<Partial<Record<AgentId, string>>>({});
  const [active, setActive] = useState<AgentId | null>(null);
  const [mood, setMood] = useState<Mood>('idle');
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [busy, setBusy] = useState(false);
  const [focus, setFocus] = useState<Focus | null>(null);
  const [pinged, setPinged] = useState<AgentId | null>(null);
  const [question, setQuestion] = useState<string | null>(null);
  const { after, cancel } = useTimers();

  const finish = (result: Outcome) => {
    setActive(null);
    setBusy(false);
    setOutcome(result);
    setMood(moodFor(result));
    setFocus(focusFor(result));
    after(IDLE_MOOD_AFTER_MS, () => {
      setMood('idle');
      setFocus(null);
    });
    if (result.kind === 'route') {
      onRoute(result.target);
    }
  };

  const play = (said: string, run: Run) => {
    cancel();
    log('you', said);
    setQuestion(null);
    setBusy(true);
    setOutcome(null);
    setStatuses({});
    setMood('think');
    setFocus(null);
    setPinged(null);
    let at = 0;
    run.events.forEach((event: AgentEvent) => {
      at += event.afterMs;
      after(at, () => {
        setActive(event.agent);
        if (event.mood) {
          setMood(event.mood);
        }
        if (event.focus) {
          setFocus({ passages: event.focus, to: event.agent });
        }
        log(event.agent, event.status);
        setStatuses((prev) => ({ ...prev, [event.agent]: event.status }));
      });
    });
    after(at + 350, () => {
      finish(run.outcome);
    });
  };

  const ask = (query: string) => {
    const q = query.trim();
    if (q) {
      play(
        q,
        planner.plan(q, () => performance.now()),
      );
      setQuestion(q);
    }
  };

  const showIdle = (agent: AgentId, status: string, passage?: Passage) => {
    setStatuses((prev) => ({ ...prev, [agent]: status }));
    setPinged(agent);
    setFocus(passage ? { passages: [passage], to: agent } : null);
  };

  return { statuses, active, mood, outcome, busy, focus, question, pinged, ask, play, showIdle };
}
