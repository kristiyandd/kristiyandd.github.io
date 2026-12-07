import { describe, expect, it } from 'vitest';
import { bm25, isSolved, normalize, rank, RERANK_TOP, scoreDocuments, tokenize, type SearchSetup } from './search';

const setup: SearchSetup = {
  query: 'family bike trip from munich to venice in one week',
  answer: 'A',
  stopwords: ['from', 'to', 'in', 'the', 'a', 'one', 'by', 'of', 'and'],
  documents: [
    {
      id: 'A',
      text: 'Via Claudia Augusta: seven stages from Bavaria to the Adriatic, kid-friendly, mostly car-free paths.',
      vector: 0.78,
      rerank: 0.95,
    },
    {
      id: 'B',
      text: 'Munich to Venice by train: about 7 hours with one change in Verona.',
      vector: 0.62,
      rerank: 0.21,
    },
    {
      id: 'C',
      text: 'Week-long family cycling holidays in Bavaria and the Dolomites, bike hire included.',
      vector: 0.81,
      rerank: 0.58,
    },
    {
      id: 'D',
      text: 'Brenner cycle path: a gentle Alpine crossing that children can ride.',
      vector: 0.69,
      rerank: 0.64,
    },
    { id: 'E', text: 'Venice hotels near the station: prices for December.', vector: 0.41, rerank: 0.06 },
    { id: 'F', text: 'Which bike size fits a child of 8? A family guide by age.', vector: 0.44, rerank: 0.11 },
  ],
};
const scores = scoreDocuments(setup);
const order = (alpha: number, rerank: boolean) =>
  rank(setup.documents, scores, alpha, rerank)
    .map((r) => r.doc.id)
    .join('');
const steps = Array.from({ length: 21 }, (_, i) => i / 20);

describe('tokenize', () => {
  it('lower-cases, splits on punctuation and drops stopwords', () => {
    expect(tokenize('Munich to Venice: kid-friendly!', new Set(['to']))).toEqual([
      'munich',
      'venice',
      'kid',
      'friendly',
    ]);
  });

  it('returns nothing for an empty or all-stopword text', () => {
    expect(tokenize('', new Set())).toEqual([]);
    expect(tokenize('From the', new Set(['from', 'the']))).toEqual([]);
  });
});

describe('bm25', () => {
  it('scores only passages that share a query word and favours the one with more matches', () => {
    const raw = bm25(
      setup.query,
      setup.documents.map((d) => d.text),
      setup.stopwords,
    );
    expect(raw[0]).toBe(0);
    expect(raw[3]).toBe(0);
    expect(raw[2]).toBeCloseTo(3.5496, 4);
    expect(raw[1]).toBeCloseTo(2.6447, 4);
    expect(Math.max(...raw)).toBe(raw[2]);
  });

  it('gives zero to every text when the query is only stopwords', () => {
    expect(bm25('from the', ['the road', 'from here'], ['from', 'the'])).toEqual([0, 0]);
  });

  it('handles an empty corpus', () => {
    expect(bm25('bike', [], [])).toEqual([]);
  });
});

describe('normalize', () => {
  it('scales to 0..1', () => {
    expect(normalize([2, 4, 6])).toEqual([0, 0.5, 1]);
  });

  it('maps equal values to 0 instead of dividing by zero', () => {
    expect(normalize([0.3, 0.3])).toEqual([0, 0]);
  });
});

describe('rank', () => {
  it('ranks by keywords alone at alpha 0 and never puts A in the top 3', () => {
    expect(order(0, false)).toBe('CBFEAD');
    for (const alpha of steps) {
      expect(order(alpha, false).indexOf('A')).toBeGreaterThan(0);
    }
    expect(order(0, false).slice(0, RERANK_TOP)).not.toContain('A');
  });

  it('pulls A into the top 3 by meaning once vectors weigh enough', () => {
    expect(order(0.45, false).slice(0, RERANK_TOP)).toContain('A');
    expect(order(1, false)).toBe('CADBFE');
  });

  it('reorders only the top 3 by the rerank score and marks them', () => {
    const ranked = rank(setup.documents, scores, 0.5, true);
    expect(ranked.map((r) => r.doc.id).join('')).toBe('ACBDFE');
    expect(ranked.map((r) => r.reranked)).toEqual([true, true, true, false, false, false]);
  });

  it('cannot help when A is outside the top 3', () => {
    expect(order(0.4, true)).toBe('CBFADE');
  });

  it('keeps the fused score between the two normalised inputs', () => {
    for (const r of rank(setup.documents, scores, 0.3, false)) {
      expect(r.score).toBeCloseTo(0.7 * r.keyword + 0.3 * r.vector);
    }
  });

  it('treats missing scores as zero', () => {
    expect(rank(setup.documents.slice(0, 2), { keyword: [], vector: [] }, 0.5, false)).toHaveLength(2);
  });
});

describe('isSolved', () => {
  it('needs the vector weight and the reranker together', () => {
    const solved = (alpha: number, rerank: boolean) => isSolved(rank(setup.documents, scores, alpha, rerank), 'A');
    expect(steps.some((a) => solved(a, false))).toBe(false);
    expect(steps.filter((a) => solved(a, true))).toEqual(steps.filter((a) => a >= 0.45));
  });

  it('is false for an empty ranking', () => {
    expect(isSolved([], 'A')).toBe(false);
  });
});
