import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from 'react';
import { pathOf } from '@shared/lib/svgPath';
import { SIZE, nodeOf, percentOf, type Mood, type Point } from '../domain/agentMap';
import type { FitLevel } from '../domain/match';
import { SHIELD_RADIUS, passageDots } from '../domain/organism';
import type { AgentId } from '../domain/run';
import { Board, Chip, type BoardFocus } from './Circuit';
import { useCalmAfterAttack, useDaypart, usePauseOffscreen, useTilt } from './boardHooks';
import { useOrganism, type BoardResult } from './useOrganism';

export type { BoardFocus };

export interface AgentView {
  readonly id: AgentId;
  readonly name: string;
  /** What the agent does, shown when the visitor points at it. */
  readonly role: string;
  readonly status: string;
}

interface Props {
  readonly agents: readonly AgentView[];
  readonly active: AgentId | null;
  readonly mood: Mood;
  /** How many CV passages the agents work over: one memory dot each. */
  readonly passages: number;
  /** The passages in play and who reads them. */
  readonly focus: BoardFocus | null;
  /** The agent busy with a background task between questions. */
  readonly pinged: AgentId | null;
  /** Keystrokes typed into the console so far; the board listens as they come. */
  readonly typed: number;
  /** Words read aloud so far; the core pulses on each. */
  readonly words: RefObject<number>;
  readonly result: MapResult | null;
  /** Accessible name of the agent list. */
  readonly label: string;
}

/** How the last question ended: an answer from one memory dot, or a job match by requirement. */
export type MapResult =
  | { readonly kind: 'answer'; readonly dot: number }
  | { readonly kind: 'match'; readonly levels: readonly FitLevel[]; readonly pct: number; readonly level: FitLevel };

/** The answer's route runs from its passage through the retriever and the evaluator, out of the core. */
function boardResultOf(result: MapResult | null, dots: readonly Point[]): BoardResult | null {
  if (!result) {
    return null;
  }
  if (result.kind === 'match') {
    return result;
  }
  const from = dots[result.dot];
  return from ? { kind: 'answer', from, via: [nodeOf('retriever').at, nodeOf('evaluator').at] } : null;
}

const C = SIZE / 2;

/**
 * The agent the visitor points at: by mouse hover, keyboard focus or a tap. It lights up and says what it does.
 * A tap toggles and clears on a tap elsewhere, since touch browsers may never move focus; Escape dismisses all.
 */
function usePointing() {
  const [hovered, setHovered] = useState<AgentId | null>(null);
  const [focused, setFocused] = useState<AgentId | null>(null);
  const [tapped, setTapped] = useState<AgentId | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const away = (e: Event) => {
      if (!(e.target instanceof Node && listRef.current?.contains(e.target))) {
        setTapped(null);
      }
    };
    document.addEventListener('pointerdown', away);
    return () => {
      document.removeEventListener('pointerdown', away);
    };
  }, []);
  const handlers = (id: AgentId) => ({
    onPointerEnter: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType === 'mouse') {
        setHovered(id);
      }
    },
    onPointerLeave: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType === 'mouse') {
        setHovered(null);
      }
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType !== 'mouse') {
        setTapped((current) => (current === id ? null : id));
      }
    },
    onFocus: (e: FocusEvent<HTMLElement>) => {
      if (e.currentTarget.matches(':focus-visible')) {
        setFocused(id);
      }
    },
    onBlur: () => {
      setFocused(null);
    },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (e.key === 'Escape') {
        setHovered(null);
        setFocused(null);
        setTapped(null);
      }
    },
  });
  return { pointed: hovered ?? focused ?? tapped, handlers, listRef };
}

type Handlers = ReturnType<typeof usePointing>['handlers'];

interface AgentListProps {
  readonly agents: readonly AgentView[];
  readonly lit: AgentId | null;
  readonly label: string;
  readonly handlers: Handlers;
  readonly listRef: RefObject<HTMLUListElement | null>;
}

/** The agent labels over the board: each a button that says what the agent does, plus its latest status. */
function AgentList({ agents, lit, label, handlers, listRef }: AgentListProps) {
  const roleId = useId();
  return (
    <ul ref={listRef} className="absolute inset-0 m-0 list-none p-0" aria-label={label}>
      {agents.map((agent, i) => {
        const node = nodeOf(agent.id);
        return (
          <li
            key={agent.id}
            className="agent"
            style={{ ...percentOf(node.at), '--n': i } as CSSProperties}
            data-side={node.label}
            data-active={agent.id === lit}
          >
            <button
              type="button"
              className="agent-name"
              aria-describedby={`${roleId}-${agent.id}`}
              {...handlers(agent.id)}
            >
              {agent.name}
            </button>
            <span id={`${roleId}-${agent.id}`} className="sr-only">
              {agent.role}
            </span>
            {agent.status ? <span className="agent-status">{agent.status}</span> : null}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The hero figure: an AI core on a circuit board, wired to each agent, with the CV passages as a ring of memory
 * between them. The circuit is SVG and renders on the server; a canvas under it carries the live signals.
 * The trace of the agent that is working, or that the visitor points at, runs hot. While the guard screens or
 * blocks a question the other traces go dark, and on an attack a shield closes round the core.
 * Under reduced motion only the still circuit is drawn.
 */
export function AgentMap(props: Props) {
  const { agents, active, mood, passages, focus, pinged, typed, words, result, label } = props;
  const ref = usePauseOffscreen();
  useTilt(ref);
  useDaypart(ref);
  useCalmAfterAttack(ref, mood);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { pointed, handlers, listRef } = usePointing();
  const ids = agents.map((agent) => agent.id).join(' ');
  const traces = useMemo(() => ids.split(' ').map((id) => nodeOf(id as AgentId).trace), [ids]);
  const lit = active ?? pointed;
  const gated = mood === 'alert' || active === 'guard';
  const indexOf = (id: AgentId | null) => agents.findIndex((agent) => agent.id === id);
  const dots = useMemo(() => passageDots(passages), [passages]);
  const board = useMemo(() => boardResultOf(result, dots), [result, dots]);
  useOrganism(canvasRef, traces, dots, {
    active: indexOf(active),
    hot: indexOf(lit),
    gate: gated ? indexOf('guard') : -1,
    mood,
    searching: active === 'retriever',
    typed,
    result: board,
    beats: words,
  });
  const shown = active ? undefined : agents.find((agent) => agent.id === pointed);
  return (
    <div
      ref={ref}
      className="agent-map relative mx-auto aspect-square w-full max-w-[40rem]"
      data-mood={mood}
      data-active-agent={active ?? 'none'}
      data-gated={gated}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
      <svg
        viewBox={`0 0 ${String(SIZE)} ${String(SIZE)}`}
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <Board passages={passages} focus={focus} />
        {agents.map((agent, i) => {
          const node = nodeOf(agent.id);
          const d = pathOf(node.trace);
          return (
            <g
              key={agent.id}
              className="trace"
              data-agent={agent.id}
              data-active={agent.id === lit}
              data-pinged={agent.id === pinged}
              style={{ '--i': i } as CSSProperties}
            >
              <path className="trace-line" d={d} pathLength={100} />
              <path className="trace-packet" d={d} pathLength={100} />
              <path className="trace-return" d={d} pathLength={100} />
              <circle className="trace-halo" cx={node.at[0]} cy={node.at[1]} r={6} />
              <circle className="trace-node" cx={node.at[0]} cy={node.at[1]} r={6} />
            </g>
          );
        })}
        <Chip />
        <circle className="shield" cx={C} cy={C} r={SHIELD_RADIUS} pathLength={100} />
      </svg>
      {shown ? (
        <p className="agent-role" aria-hidden="true">
          <b>{shown.name}</b> {shown.role}
        </p>
      ) : null}
      <AgentList agents={agents} lit={lit} label={label} handlers={handlers} listRef={listRef} />
    </div>
  );
}
