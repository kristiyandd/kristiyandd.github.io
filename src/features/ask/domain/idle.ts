import type { Random } from '@shared/lib/random';
import { fill } from '@shared/lib/template';
import type { Passage } from './corpus';
import { clip, type AgentId } from './run';

export type IdleKind = 'reindex' | 'frame' | 'watch' | 'topic' | 'spot';

export interface IdleCopy {
  readonly status: string;
  readonly text: string;
}

export interface IdleTask {
  readonly agent: AgentId;
  /** Short line shown under the agent on the map. */
  readonly status: string;
  /** Full sentence written to the activity log. */
  readonly text: string;
  /** The CV passage the task works on, for the tasks that read one. */
  readonly focus?: Passage;
}

const AGENT: Readonly<Record<IdleKind, AgentId>> = {
  reindex: 'retriever',
  frame: 'vision',
  watch: 'guard',
  topic: 'planner',
  spot: 'evaluator',
};
const KINDS = Object.keys(AGENT) as IdleKind[];
/** The tasks that read a passage of the CV, so the map can show which one. */
const READS: ReadonlySet<IdleKind> = new Set(['reindex', 'spot']);
const STATUS_SOURCE_CHARS = 26;

function pick<T>(items: readonly T[], random: Random): T | undefined {
  return items[Math.floor(random() * items.length)];
}

/**
 * A simulated background task for an idle agent, drawn from the real passages and topics. The site labels these
 * as simulated; they only keep the colony visibly alive between questions.
 */
export function idleTask(
  copy: Readonly<Record<IdleKind, IdleCopy>>,
  passages: readonly Passage[],
  topics: readonly string[],
  random: Random,
): IdleTask {
  const kind = pick(KINDS, random) ?? 'watch';
  const passage = pick(passages, random);
  const source = passage?.source ?? '';
  const values = {
    source,
    short: clip(source, STATUS_SOURCE_CHARS),
    n: String(200 + Math.floor(random() * 800)),
    c: (0.86 + random() * 0.12).toFixed(2),
    topic: (pick(topics, random) ?? '').toLowerCase(),
  };
  const { status, text } = copy[kind];
  const task = { agent: AGENT[kind], status: fill(status, values), text: fill(text, values) };
  return passage && READS.has(kind) ? { ...task, focus: passage } : task;
}
