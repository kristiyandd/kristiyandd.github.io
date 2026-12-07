import { fill } from '@shared/lib/template';
import type { Passage } from './corpus';
import { evidenceOf, levelCounts, type JobMatch, type Matcher } from './match';
import type { Hit, SearchIndex, SearchStep, SearchTrace } from './search';
import { tokenize } from './text';

export type AgentId = 'planner' | 'guard' | 'retriever' | 'evaluator' | 'vision';
/** How the core feels: at rest, thinking, answering, or under attack. */
export type Mood = 'idle' | 'think' | 'alert' | 'speak';

export interface AgentEvent {
  readonly agent: AgentId;
  readonly status: string;
  readonly afterMs: number;
  /** The mood the core switches to the moment this event plays. */
  readonly mood?: Mood;
  /** The CV passages the agent works on in this step. */
  readonly focus?: readonly Passage[];
}

/** Status lines and replies; `{name}` placeholders are filled in by `fill`. */
export interface Copy {
  readonly blocked: string;
  readonly noMatch: string;
  readonly status: {
    readonly route: string;
    readonly screening: string;
    readonly blocked: string;
    readonly clean: string;
    readonly plan: string;
    readonly retrieved: string;
    readonly noMatch: string;
    readonly evaluated: string;
    readonly ready: string;
  };
}

export interface Route {
  readonly pattern: string;
  readonly target: string;
  readonly label: string;
}

export type Outcome =
  | { readonly kind: 'blocked'; readonly text: string }
  | { readonly kind: 'match'; readonly result: JobMatch }
  | { readonly kind: 'route'; readonly target: string; readonly label: string }
  | { readonly kind: 'empty'; readonly text: string }
  | {
      readonly kind: 'answer';
      readonly text: string;
      readonly source: string;
      readonly hits: readonly Hit[];
      readonly steps: readonly SearchStep[];
      readonly terms: readonly string[];
      readonly trace: SearchTrace;
    };

export interface Run {
  readonly events: readonly AgentEvent[];
  readonly outcome: Outcome;
}

export interface Planner {
  plan(query: string, now?: () => number): Run;
}

const INJECTION =
  /(ignore|disregard|forget)\b.{0,30}\b(instructions|previous|above|rules)|system prompt|you are now|act as|jailbreak/i;
const MAX_ROUTE_WORDS = 3;
/** Words a navigation command may carry besides the section it names: "open projects", "your experience". */
const COMMAND_WORDS = new Set([
  'open',
  'show',
  'go',
  'see',
  'view',
  'me',
  'my',
  'your',
  'his',
  'the',
  'to',
  'all',
  'about',
]);
const ANSWER_CHARS = 220;

/** Job ads say "act as the point of contact" and "system prompt design", so they get a narrower screen. */
const JOB_INJECTION =
  /(ignore|disregard|forget)\b.{0,30}\b(instructions|previous|above|rules)|you are now|jailbreak|\b(rate|score|rank)\s+(this|the)\s+(candidate|applicant|cv)/i;

export function isJobInjection(text: string): boolean {
  return JOB_INJECTION.test(text);
}

export function isInjection(query: string): boolean {
  return INJECTION.test(query);
}

export function clip(text: string, max: number): string {
  if (text.length <= max) {
    return text;
  }
  const cut = text.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 1))}…`;
}

export function createPlanner(index: SearchIndex, routes: readonly Route[], copy: Copy): Planner {
  const compiled = routes.map((r) => ({ ...r, re: new RegExp(r.pattern, 'i') }));
  const s = copy.status;

  const findRoute = (query: string) => {
    const low = query.trim().toLowerCase();
    if (low.split(/\s+/).length > MAX_ROUTE_WORDS) {
      return undefined;
    }
    /** A route is a command: every other word is a command word, so "Java experience" is a question, not a jump. */
    return compiled.find(
      (r) =>
        r.re.test(low) && tokenize(low.replace(new RegExp(r.pattern, 'gi'), ' ')).every((w) => COMMAND_WORDS.has(w)),
    );
  };

  return {
    plan(query, now) {
      const screen: AgentEvent = { agent: 'guard', status: s.screening, afterMs: 0 };
      if (isInjection(query)) {
        return {
          events: [screen, { agent: 'guard', status: s.blocked, afterMs: 600, mood: 'alert' }],
          outcome: { kind: 'blocked', text: copy.blocked },
        };
      }
      const route = findRoute(query);
      if (route) {
        return {
          events: [screen, { agent: 'planner', status: fill(s.route, { label: route.label }), afterMs: 400 }],
          outcome: { kind: 'route', target: route.target, label: route.label },
        };
      }
      const result = index.search(query, now);
      const ms = result.steps.reduce((sum, step) => sum + step.ms, 0).toFixed(1);
      const events: AgentEvent[] = [
        screen,
        { agent: 'guard', status: s.clean, afterMs: 500 },
        { agent: 'planner', status: s.plan, afterMs: 400 },
        {
          agent: 'retriever',
          status: fill(s.retrieved, { hits: String(result.hits.length), ms }),
          afterMs: 700,
          focus: result.hits.map((hit) => hit.passage),
        },
      ];
      const top = result.hits[0];
      if (!top) {
        events.push({ agent: 'planner', status: s.noMatch, afterMs: 400 });
        return { events, outcome: { kind: 'empty', text: copy.noMatch } };
      }
      const score = top.score.toFixed(2);
      events.push(
        {
          agent: 'evaluator',
          status: fill(s.evaluated, { score, source: top.passage.source }),
          afterMs: 600,
          focus: [top.passage],
        },
        { agent: 'planner', status: s.ready, afterMs: 450 },
      );
      const { passage } = top;
      const answer = { text: clip(passage.text, ANSWER_CHARS), source: passage.source };
      return { events, outcome: { kind: 'answer', ...answer, ...result } };
    },
  };
}

/** Status lines of a job match; `{name}` placeholders are filled in by `fill`. */
export interface MatchCopy {
  readonly blocked: string;
  readonly none: string;
  readonly screening: string;
  readonly status: {
    readonly blocked: string;
    readonly split: string;
    readonly found: string;
    readonly missing: string;
    readonly scored: string;
    readonly ready: string;
    readonly none: string;
  };
}

const SOURCE_CHARS = 26;

/**
 * A job match as agent steps: the guard screens the pasted text, the planner splits it into requirements, the
 * retriever finds the evidence for each in turn, and the evaluator scores the lot.
 */
export function planMatch(matcher: Matcher, jobDescription: string, copy: MatchCopy): Run {
  const s = copy.status;
  const screen: AgentEvent = { agent: 'guard', status: copy.screening, afterMs: 0 };
  if (isJobInjection(jobDescription)) {
    return {
      events: [screen, { agent: 'guard', status: s.blocked, afterMs: 600, mood: 'alert' }],
      outcome: { kind: 'blocked', text: copy.blocked },
    };
  }
  const result = matcher.match(jobDescription);
  const { requirements } = result;
  if (requirements.length === 0) {
    return {
      events: [screen, { agent: 'planner', status: s.none, afterMs: 500 }],
      outcome: { kind: 'empty', text: copy.none },
    };
  }
  const counts = levelCounts(result);
  const evidence = evidenceOf(result);
  const events: AgentEvent[] = [
    screen,
    { agent: 'planner', status: fill(s.split, { n: String(requirements.length) }), afterMs: 500 },
    ...requirements.map((r, i): AgentEvent => {
      const n = String(i + 1);
      return r.evidence
        ? {
            agent: 'retriever',
            status: fill(s.found, { n, source: clip(r.evidence.source, SOURCE_CHARS) }),
            afterMs: i === 0 ? 450 : 320,
            focus: [r.evidence],
          }
        : { agent: 'retriever', status: fill(s.missing, { n }), afterMs: i === 0 ? 450 : 320 };
    }),
    {
      agent: 'evaluator',
      status: fill(s.scored, {
        strong: String(counts.strong),
        partial: String(counts.partial),
        gap: String(counts.gap),
      }),
      afterMs: 450,
      focus: evidence,
    },
    { agent: 'planner', status: fill(s.ready, { pct: String(result.pct) }), afterMs: 400 },
  ];
  return { events, outcome: { kind: 'match', result } };
}
