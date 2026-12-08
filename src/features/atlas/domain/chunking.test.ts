import { describe, expect, it } from 'vitest';
import {
  chunkingReport,
  chunkWords,
  duplication,
  holds,
  maxOverlap,
  meetsGoal,
  spanOf,
  wordsOf,
  type ChunkingReport,
} from './chunking';

const ten = wordsOf('a b c d e f g h i j');

describe('chunkWords', () => {
  it('cuts back-to-back windows without overlap, the last one shorter', () => {
    const chunks = chunkWords(ten, 4, 0);
    expect(chunks.map((c) => c.text)).toEqual(['a b c d', 'e f g h', 'i j']);
    expect(chunks.map((c) => c.start)).toEqual([0, 4, 8]);
  });

  it('shares `overlap` words between neighbours and stops once the end is covered', () => {
    const chunks = chunkWords(ten, 4, 2);
    expect(chunks.map((c) => c.text)).toEqual(['a b c d', 'c d e f', 'e f g h', 'g h i j']);
  });

  it('never lets overlap exceed half the chunk size', () => {
    expect(maxOverlap(5)).toBe(2);
    expect(chunkWords(ten, 4, 3)).toEqual(chunkWords(ten, 4, 2));
  });

  it('keeps every word in at least one chunk', () => {
    for (const [size, overlap] of [
      [3, 0],
      [3, 1],
      [7, 3],
      [20, 0],
    ] as const) {
      const covered = new Set(chunkWords(ten, size, overlap).flatMap((c) => wordsOf(c.text)));
      expect(covered.size).toBe(ten.length);
    }
  });

  it('gives no chunks for no text', () => {
    expect(chunkWords([], 5, 0)).toEqual([]);
  });
});

describe('duplication', () => {
  it('is 0 without overlap and grows with it', () => {
    expect(duplication(chunkWords(ten, 4, 0), 10)).toBe(0);
    expect(duplication(chunkWords(ten, 4, 2), 10)).toBeCloseTo(6 / 16);
  });
});

describe('holds and spanOf', () => {
  it('needs the whole phrase, in any case and spacing, and accepts trailing punctuation', () => {
    expect(holds('hybrid search (FAISS, Weaviate), LangChain', 'hybrid  search (faiss, weaviate)')).toBe(true);
    expect(holds('hybrid search (FAISS,', 'hybrid search (FAISS, Weaviate)')).toBe(false);
  });

  it('finds the word span of a phrase, or null', () => {
    const words = wordsOf('Search: hybrid search (FAISS, Weaviate), LangChain.');
    expect(spanOf(words, 'hybrid search (FAISS, Weaviate)')).toEqual([1, 5]);
    expect(spanOf(words, 'vector store')).toBeNull();
  });
});

describe('chunkingReport and meetsGoal', () => {
  const chunks = chunkWords(ten, 4, 0);
  const questions = [
    { ask: 'first', answer: 'b c' },
    { ask: 'second', answer: 'd e' },
  ];

  it('counts a question found only when a retrieved chunk holds its whole answer', () => {
    const r = chunkingReport(chunks, 10, questions, [['a b c d'], ['a b c d', 'e f g h']]);
    expect(r.found).toEqual([true, false]);
    expect(r.recall).toBe(0.5);
    expect(r.context).toBe(6);
    expect(r.chunks).toBe(3);
  });

  it('requires recall, the duplication cap and the word budget together', () => {
    const base: ChunkingReport = { chunks: 3, found: [true], recall: 1, duplication: 0.2, context: 100 };
    const goal = { recall: 1, duplication: 0.25, context: 120 };
    expect(meetsGoal(base, goal)).toBe(true);
    expect(meetsGoal({ ...base, recall: 0.9 }, goal)).toBe(false);
    expect(meetsGoal({ ...base, duplication: 0.3 }, goal)).toBe(false);
    expect(meetsGoal({ ...base, context: 121 }, goal)).toBe(false);
  });
});
