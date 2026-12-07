export interface SearchDoc {
  readonly id: string;
  readonly text: string;
  readonly vector: number;
  readonly rerank: number;
}

export interface SearchSetup {
  readonly query: string;
  readonly answer: string;
  readonly stopwords: readonly string[];
  readonly documents: readonly SearchDoc[];
}

export interface Ranked {
  readonly doc: SearchDoc;
  readonly keyword: number;
  readonly vector: number;
  readonly score: number;
  readonly reranked: boolean;
}

export interface Scores {
  readonly keyword: readonly number[];
  readonly vector: readonly number[];
}

/** How many of the fused hits the cross-encoder reads and reorders. */
export const RERANK_TOP = 3;

const K1 = 1.2;
const B = 0.75;

/** Lower-cases, drops punctuation and stopwords: "Munich to Venice!" becomes ["munich", "venice"]. */
export function tokenize(text: string, stopwords: ReadonlySet<string>): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w !== '' && !stopwords.has(w));
}

/** Okapi BM25 of the query against each text, in the texts' order. */
export function bm25(query: string, texts: readonly string[], stopwords: readonly string[]): number[] {
  const stop = new Set(stopwords);
  const docs = texts.map((t) => tokenize(t, stop));
  const avg = docs.reduce((sum, d) => sum + d.length, 0) / Math.max(docs.length, 1);
  const terms = tokenize(query, stop);
  const idf = (term: string): number => {
    const n = docs.filter((d) => d.includes(term)).length;
    return Math.log(1 + (docs.length - n + 0.5) / (n + 0.5));
  };
  return docs.map((words) =>
    terms.reduce((sum, term) => {
      const f = words.filter((w) => w === term).length;
      if (f === 0) {
        return sum;
      }
      return sum + (idf(term) * f * (K1 + 1)) / (f + K1 * (1 - B + (B * words.length) / avg));
    }, 0),
  );
}

/** Min-max scales values to 0..1; equal values all become 0. */
export function normalize(values: readonly number[]): number[] {
  const min = Math.min(...values);
  const max = Math.max(...values);
  return values.map((v) => (max === min ? 0 : (v - min) / (max - min)));
}

/** Both score lists normalised, computed once per mission. */
export function scoreDocuments(setup: SearchSetup): Scores {
  const texts = setup.documents.map((d) => d.text);
  return {
    keyword: normalize(bm25(setup.query, texts, setup.stopwords)),
    vector: normalize(setup.documents.map((d) => d.vector)),
  };
}

/** Fuses keyword and vector scores by alpha (0 = keywords only, 1 = vectors only), optionally reranking the top hits. */
export function rank(documents: readonly SearchDoc[], scores: Scores, alpha: number, rerank: boolean): Ranked[] {
  const fused = documents
    .map((doc, i) => {
      const keyword = scores.keyword[i] ?? 0;
      const vector = scores.vector[i] ?? 0;
      return { doc, keyword, vector, score: (1 - alpha) * keyword + alpha * vector, reranked: false };
    })
    .sort((x, y) => y.score - x.score);
  if (!rerank) {
    return fused;
  }
  const top = fused
    .slice(0, RERANK_TOP)
    .map((r) => ({ ...r, reranked: true }))
    .sort((x, y) => y.doc.rerank - x.doc.rerank);
  return [...top, ...fused.slice(RERANK_TOP)];
}

/** The mission is solved when the answering passage is ranked first. */
export function isSolved(ranked: readonly Ranked[], answer: string): boolean {
  return ranked[0]?.doc.id === answer;
}
