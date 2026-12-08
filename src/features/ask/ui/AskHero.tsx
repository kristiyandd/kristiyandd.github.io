import { useRef, useState, type ReactNode } from 'react';
import { fill } from '@shared/lib/template';
import { StrictIsland } from '@shared/react/StrictIsland';
import type { Passage } from '../domain/corpus';
import type { IdleCopy, IdleKind, IdleTask } from '../domain/idle';
import { jumpOf } from '../domain/jump';
import { createMatcher, type MatchConfig } from '../domain/match';
import {
  createPlanner,
  planMatch,
  type AgentId,
  type Copy,
  type MatchCopy,
  type Outcome,
  type Route,
} from '../domain/run';
import { createSearchIndex, type SearchConfig } from '../domain/search';
import { spokenOf } from '../domain/voice';
import { ActivityFeed } from './ActivityFeed';
import { AgentMap, type BoardFocus, type MapResult } from './AgentMap';
import { AskConsole, type ConsoleCopy, type ModeCopy } from './AskConsole';
import { matchSummary, type MatchUiCopy } from './MatchPanel';
import { useActivityLog } from './useActivityLog';
import { useIdleChatter } from './useIdleChatter';
import { usePlayback, type Focus } from './usePlayback';
import { useSharedQuestion } from './useSharedQuestion';
import { useSound } from './useSound';
import { useReadBack, useVoice } from './useVoice';

export interface AskHeroProps {
  readonly passages: readonly Passage[];
  readonly topics: readonly string[];
  readonly search: SearchConfig;
  readonly matchConfig: MatchConfig;
  readonly match: MatchCopy & MatchUiCopy & ModeCopy & { readonly said: string };
  readonly routes: readonly Route[];
  readonly copy: Copy;
  readonly agents: readonly { id: AgentId; name: string; role: string }[];
  readonly console: ConsoleCopy;
  readonly idle: Readonly<Record<IdleKind, IdleCopy>>;
  readonly feed: { summary: string; note: string; online: string; you: string };
  readonly figure: { label: string; caption: string; passages: string; agents: string; sound: string };
  /** The static introduction (name, role, summary), rendered by Astro and passed through as-is. */
  readonly children?: ReactNode;
}

function goTo(target: string): void {
  const jump = jumpOf(target, location.pathname, (id) => document.getElementById(id) !== null);
  if (jump?.kind === 'scroll') {
    document.getElementById(jump.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else if (jump?.kind === 'open') {
    location.assign(jump.href);
  }
}

/** The playback focus as memory-dot indices, which is all the map needs to draw it. */
function focusOf(focus: Focus | null, passages: readonly Passage[]): BoardFocus | null {
  if (!focus) {
    return null;
  }
  const dots = focus.passages.map((p) => passages.indexOf(p)).filter((i) => i >= 0);
  return dots.length > 0 ? { dots, to: focus.to } : null;
}

type FigureCopy = AskHeroProps['figure'];

interface CaptionProps {
  readonly figure: FigureCopy;
  readonly count: string;
  readonly sound: { readonly on: boolean; readonly toggle: () => void };
}

/** The figure's caption, the number of passages, and the switch that lets the agents be heard. */
function FigureCaption({ figure, count, sound }: CaptionProps) {
  return (
    <figcaption className="caption mx-auto mt-1 max-w-md text-center">
      {fill(figure.label, { caption: figure.caption })}{' '}
      <span className="telemetry not-italic">{fill(figure.passages, { n: count })}</span>{' '}
      <button
        type="button"
        className="sound-toggle telemetry not-italic"
        aria-pressed={sound.on}
        onClick={sound.toggle}
      >
        {figure.sound}
      </button>
    </figcaption>
  );
}

/** The outcome in words to read aloud, with the same copy the console shows. */
function spokenFor(outcome: Outcome | null, props: AskHeroProps): string | null {
  if (!outcome) {
    return null;
  }
  const from = outcome.kind === 'answer' ? fill(props.console.from, { source: outcome.source }) : '';
  const match = outcome.kind === 'match' ? matchSummary(outcome.result, props.match) : '';
  return spokenOf(outcome, { from, match });
}

/** How the last question ended, as the board shows it. */
function mapResultOf(outcome: Outcome | null, passages: readonly Passage[]): MapResult | null {
  if (outcome?.kind === 'match') {
    const { requirements, pct, level } = outcome.result;
    return { kind: 'match', levels: requirements.map((r) => r.level), pct, level };
  }
  const top = outcome?.kind === 'answer' ? outcome.hits[0] : undefined;
  const dot = top ? passages.indexOf(top.passage) : -1;
  return dot >= 0 ? { kind: 'answer', dot } : null;
}

/** One shrinkable column on a phone, so nothing in it can push the page wider than the screen; two from lg. */
const LAYOUT =
  'grid grid-cols-[minmax(0,1fr)] items-center gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]';

function AskHeroBody({ children, ...props }: AskHeroProps) {
  const [planner] = useState(() =>
    createPlanner(createSearchIndex(props.passages, props.search), props.routes, props.copy),
  );
  const [matcher] = useState(() => createMatcher(props.passages, props.matchConfig));
  const count = String(props.passages.length);
  const names = new Map(props.agents.map((a) => [a.id, a.name]));
  const log = useActivityLog({
    who: names.get('planner') ?? '',
    text: fill(props.feed.online, { n: count }),
    idle: false,
  });
  const playback = usePlayback(planner, goTo, (who, text) => {
    log.add(who === 'you' ? props.feed.you : (names.get(who) ?? who), text);
  });
  const rootRef = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState(0);

  function noteTyping() {
    setTyped((n) => n + 1);
  }

  function showIdleTask(task: IdleTask) {
    playback.showIdle(task.agent, task.status, task.focus);
    log.add(names.get(task.agent) ?? task.agent, task.text, true);
  }

  useIdleChatter({
    enabled: !playback.busy,
    rootRef,
    copy: props.idle,
    passages: props.passages,
    topics: props.topics,
    onTask: showIdleTask,
  });
  const agents = props.agents.map((a) => ({ ...a, status: playback.statuses[a.id] ?? '' }));

  useSharedQuestion(playback.ask);
  const sound = useSound(playback);
  const voice = useVoice();
  const spoken = spokenFor(playback.outcome, props);
  const readBack = useReadBack(playback.ask, playback.outcome, spoken, voice);

  function matchRole(jobDescription: string) {
    readBack.forget();
    playback.play(props.match.said, planMatch(matcher, jobDescription, props.match));
  }

  return (
    <div ref={rootRef} className={LAYOUT}>
      <div className="lg:col-start-1">{children}</div>
      <figure className="m-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <AgentMap
          agents={agents}
          active={playback.active}
          mood={playback.mood}
          passages={props.passages.length}
          focus={focusOf(playback.focus, props.passages)}
          pinged={playback.pinged}
          typed={typed}
          words={voice.words}
          result={mapResultOf(playback.outcome, props.passages)}
          label={props.figure.agents}
        />
        <FigureCaption figure={props.figure} count={count} sound={sound} />
      </figure>
      <div className="grid gap-4 lg:col-start-1">
        <AskConsole
          copy={props.console}
          match={props.match}
          outcome={playback.outcome}
          question={playback.question}
          busy={playback.busy}
          voice={voice}
          spoken={spoken}
          onAsk={readBack.ask}
          onMatch={matchRole}
          onType={noteTyping}
        />
        <ActivityFeed entries={log.entries} summary={props.feed.summary} note={fill(props.feed.note, { n: count })} />
      </div>
    </div>
  );
}

export function AskHero(props: AskHeroProps) {
  return (
    <StrictIsland>
      <AskHeroBody {...props} />
    </StrictIsland>
  );
}
