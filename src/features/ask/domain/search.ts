import type { Passage } from './corpus';
import { equivalentsOf, indexTerms, stemOf, tokenize, trigrams } from './text';

export interface SearchConfig {
  readonly synonyms: Readonly<Record<string, string>>;
  readonly stopwords: readonly string[];
}

export interface Hit {
  readonly passage: Passage;
  readonly score: number;
  readonly bm25: number;
}

export type StepName = 'Tokenize' | 'Expand' | 'BM25' | 'Fuse' | 'Rank';

export interface SearchStep {
  readonly name: StepName;
  readonly ms: number;
}

/**
 * What became of a scored passage: the answer, the next best (shown to the retriever, not answered from), ranked
 * out, or too weak to count at all.
 */
export type CandidateFate = 'answer' | 'context' | 'out' | 'weak';

/** One passage as the ranking saw it; `keyword` and `spelling` are its two shares of `score`, which they add up to. */
export interface Candidate {
  readonly passage: Passage;
  readonly keyword: number;
  readonly spelling: number;
  readonly score: number;
  readonly fate: CandidateFate;
}

/** How a query was searched, from the same numbers the ranking used. */
export interface SearchTrace {
  readonly tokens: readonly string[];
  /** Common words left out of the search. */
  readonly dropped: readonly string[];
  /** Equivalents searched for as well, per query word. */
  readonly added: readonly { readonly from: string; readonly to: readonly string[] }[];
  /** The best-scored passages, best first. */
  readonly candidates: readonly Candidate[];
}

export interface SearchResult {
  readonly hits: readonly Hit[];
  readonly steps: readonly SearchStep[];
  readonly terms: readonly string[];
  readonly trace: SearchTrace;
}

export interface SearchIndex {
  search(query: string, now?: () => number): SearchResult;
}

const K1 = 1.2;
const B = 0.75;
const TOP = 3;
/** How many scored passages the trace shows. */
const SHOWN = 6;
const BM25_WEIGHT = 0.75;
/** Below this length a term must match a whole word: "ai" must not match "air". */
const PREFIX_MIN = 4;
/** Share of query trigrams a passage needs to be found by spelling alone, e.g. "langraph". */
const FUZZY_MIN = 0.6;

interface Doc {
  readonly passage: Passage;
  readonly words: readonly string[];
  readonly grams: ReadonlySet<string>;
}

/** How much an equivalent from the synonym table counts against a word the visitor typed. */
const EQUIVALENT_WEIGHT = 0.5;

export function matches(word: string, term: string): boolean {
  return term.length < PREFIX_MIN ? word === term : word.startsWith(stemOf(term));
}

export function createSearchIndex(passages: readonly Passage[], config: SearchConfig): SearchIndex {
  const docs: Doc[] = passages.map((passage) => {
    const text = `${passage.source} ${passage.text}`;
    return { passage, words: indexTerms(text), grams: trigrams(text) };
  });
  const avgLength = docs.reduce((sum, d) => sum + d.words.length, 0) / Math.max(docs.length, 1);
  const stop = new Set(config.stopwords);
  const docFrequency = new Map<string, number>();

  const df = (term: string): number => {
    const known = docFrequency.get(term);
    if (known !== undefined) {
      return known;
    }
    const count = docs.filter((d) => d.words.some((w) => matches(w, term))).length;
    docFrequency.set(term, count);
    return count;
  };

  const bm25 = (doc: Doc, terms: readonly string[], typed: ReadonlySet<string>): number =>
    terms.reduce((sum, term) => {
      const weight = typed.has(term) ? 1 : EQUIVALENT_WEIGHT;
      const tf = doc.words.filter((w) => matches(w, term)).length;
      if (tf === 0) {
        return sum;
      }
      const n = df(term);
      const idf = Math.log(1 + (docs.length - n + 0.5) / (n + 0.5));
      return sum + (weight * idf * tf * (K1 + 1)) / (tf + K1 * (1 - B + (B * doc.words.length) / avgLength));
    }, 0);

  return {
    search(query, now = () => 0) {
      const steps: SearchStep[] = [];
      const timed = <T>(name: StepName, fn: () => T): T => {
        const start = now();
        const value = fn();
        steps.push({ name, ms: now() - start });
        return value;
      };
      const tokens = tokenize(query);
      const base = timed('Tokenize', () => tokens.filter((t) => !stop.has(t)));
      const terms = timed('Expand', () => [...new Set(base.flatMap((t) => [t, ...equivalentsOf(config.synonyms, t)]))]);
      const typed = new Set(base);
      const scores = timed('BM25', () => docs.map((d) => bm25(d, terms, typed)));
      const fused = timed('Fuse', () => fuse(docs, scores, trigrams(base.join(' '))));
      const ranked = timed('Rank', () =>
        fused
          .filter(found)
          .sort((a, b) => b.score - a.score || a.order - b.order)
          .slice(0, TOP),
      );
      const hits = ranked.map(({ passage, score, bm25: raw }) => ({ passage, score, bm25: raw }));
      const trace: SearchTrace = {
        tokens,
        dropped: tokens.filter((t) => stop.has(t)),
        added: [...new Set(base)].flatMap((t) => {
          const to = equivalentsOf(config.synonyms, t);
          return to.length > 0 ? [{ from: t, to }] : [];
        }),
        candidates: candidatesOf(fused, ranked),
      };
      return { hits, steps, terms, trace };
    },
  };
}

interface Fused extends Hit {
  readonly order: number;
  readonly spelling: number;
  readonly keyword: number;
}

const found = (h: Fused): boolean => h.bm25 > 0 || h.spelling >= FUZZY_MIN;

/** The best-scored passages for the trace, each with what became of it. */
function candidatesOf(fused: readonly Fused[], ranked: readonly Fused[]): Candidate[] {
  const fateOf = (h: Fused): CandidateFate => {
    const at = ranked.indexOf(h);
    if (at === 0) {
      return 'answer';
    }
    if (at > 0) {
      return 'context';
    }
    return found(h) ? 'out' : 'weak';
  };
  return fused
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .filter((h, i) => i < SHOWN || ranked.includes(h))
    .map((h) => ({
      passage: h.passage,
      keyword: h.keyword,
      spelling: (1 - BM25_WEIGHT) * h.spelling,
      score: h.score,
      fate: fateOf(h),
    }));
}

function fuse(docs: readonly Doc[], scores: readonly number[], queryGrams: ReadonlySet<string>): Fused[] {
  const max = Math.max(...scores, 0) || 1;
  const size = Math.max(queryGrams.size, 1);
  return docs.map((doc, order) => {
    const bm25 = scores[order] ?? 0;
    const spelling = [...queryGrams].filter((g) => doc.grams.has(g)).length / size;
    const keyword = (BM25_WEIGHT * bm25) / max;
    return { passage: doc.passage, order, bm25, spelling, keyword, score: keyword + (1 - BM25_WEIGHT) * spelling };
  });
}
