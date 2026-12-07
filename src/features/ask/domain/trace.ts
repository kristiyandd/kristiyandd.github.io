import type { Candidate, CandidateFate, SearchTrace } from './search';

/** One scored passage as the trace draws it: its two shares as widths against the best score, and its score. */
export interface TraceRow {
  readonly key: string;
  readonly source: string;
  readonly keywordPct: number;
  readonly spellingPct: number;
  readonly keyword: string;
  readonly spelling: string;
  readonly score: string;
  readonly fate: CandidateFate;
}

const pct = (part: number, best: number) => (part / best) * 100;

/** The candidates as rows, the best one's bar full width and every other in proportion to it. */
export function traceRows(candidates: readonly Candidate[]): readonly TraceRow[] {
  const best = candidates[0]?.score ?? 0;
  if (best <= 0) {
    return [];
  }
  return candidates.map((c, i) => ({
    key: `${String(i)}-${c.passage.source}`,
    source: c.passage.source,
    keywordPct: pct(c.keyword, best),
    spellingPct: pct(c.spelling, best),
    keyword: c.keyword.toFixed(2),
    spelling: c.spelling.toFixed(2),
    score: c.score.toFixed(2),
    fate: c.fate,
  }));
}

/** One word of the question as the trace shows it, with the equivalents searched for after its first use. */
export interface QueryChip {
  readonly key: string;
  readonly word: string;
  readonly dropped: boolean;
  readonly added: readonly string[];
}

/** The question word by word; a repeated word gets its equivalents once, as the search expanded it once. */
export function queryChips(trace: SearchTrace): readonly QueryChip[] {
  const dropped = new Set(trace.dropped);
  const seen = new Set<string>();
  return trace.tokens.map((word, i) => {
    const first = !seen.has(word);
    seen.add(word);
    const added = first ? (trace.added.find((a) => a.from === word)?.to ?? []) : [];
    return { key: `${String(i)}-${word}`, word, dropped: dropped.has(word), added };
  });
}
