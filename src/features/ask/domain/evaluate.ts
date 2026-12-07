import type { Outcome } from './run';
import type { Hit } from './search';

/** What a question finds, best first; empty when it is answered some other way or not at all. */
export type Retrieve = (question: string) => readonly Hit[];

/** A question and the passage sources that would answer it well; any one of them counts. */
export interface EvalCase {
  readonly q: string;
  readonly accept: readonly string[];
}

export interface CaseResult {
  readonly q: string;
  /** Where the first acceptable passage came in the top hits (1 is best); null when none did. */
  readonly rank: number | null;
  /** The source of the passage the answer came from, or null when nothing was found. */
  readonly answeredFrom: string | null;
}

export interface EvalReport {
  readonly cases: readonly CaseResult[];
  /** Share of questions answered from an acceptable passage. */
  readonly hitAt1: number;
  /** Share with an acceptable passage anywhere in the top hits the retriever returns. */
  readonly hitAtTop: number;
  /** Mean reciprocal rank of the first acceptable passage (0 when none). */
  readonly mrr: number;
}

/** Runs every question through `retrieve` and scores where the acceptable passages land. */
export function evaluate(retrieve: Retrieve, cases: readonly EvalCase[]): EvalReport {
  const results = cases.map((c): CaseResult => {
    const hits = retrieve(c.q);
    const at = hits.findIndex((h) => c.accept.includes(h.passage.source));
    return { q: c.q, rank: at < 0 ? null : at + 1, answeredFrom: hits[0]?.passage.source ?? null };
  });
  const n = Math.max(results.length, 1);
  const share = (ok: (r: CaseResult) => boolean) => results.filter(ok).length / n;
  return {
    cases: results,
    hitAt1: share((r) => r.rank === 1),
    hitAtTop: share((r) => r.rank !== null),
    mrr: results.reduce((sum, r) => sum + (r.rank === null ? 0 : 1 / r.rank), 0) / n,
  };
}

/**
 * The hits a visitor actually gets for a question: through the planner, so a question the guard blocks or the
 * planner turns into a jump to a section counts as finding nothing.
 */
export function visitorPath(planner: { plan(query: string): { readonly outcome: Outcome } }): Retrieve {
  return (question) => {
    const { outcome } = planner.plan(question);
    return outcome.kind === 'answer' ? outcome.hits : [];
  };
}
