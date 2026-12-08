import { createSearchIndex, type Passage } from '@features/ask/search';
import {
  chunkingReport,
  chunkWords,
  meetsGoal,
  spanOf,
  wordsOf,
  type Chunk,
  type ChunkingReport,
  type Question,
} from '../../../domain/chunking';
import type { ChunkingData } from './schema';

type Source = Pick<ChunkingData, 'sections'>;
type Setup = Pick<ChunkingData, 'sections' | 'questions' | 'search' | 'k' | 'target'>;

/** The text that gets chunked: each project's name, then its CV passages word for word. */
export function corpusOf(data: Source): string {
  return data.sections.map((s) => `${s.name}: ${s.parts.join(' ')}`).join(' ');
}

export interface Measured {
  readonly chunks: readonly Chunk[];
  readonly total: number;
  /** Where each question's answer sits in the text, in words. */
  readonly spans: readonly (readonly [number, number] | null)[];
  readonly report: ChunkingReport;
  readonly won: boolean;
}

/** Chunks the text, indexes the chunks with the site's own search and asks every question of them. */
export function measure(data: Setup, size: number, overlap: number): Measured {
  const words = wordsOf(corpusOf(data));
  const chunks = chunkWords(words, size, overlap);
  const passages: Passage[] = chunks.map((c) => ({ source: '', text: c.text, topic: 0 }));
  const index = createSearchIndex(passages, data.search);
  const questions: Question[] = data.questions;
  const retrieved = questions.map((q) =>
    index
      .search(q.ask)
      .hits.slice(0, data.k)
      .map((h) => h.passage.text),
  );
  const report = chunkingReport(chunks, words.length, questions, retrieved);
  return {
    chunks,
    total: words.length,
    spans: questions.map((q) => spanOf(words, q.answer)),
    report,
    won: meetsGoal(report, data.target),
  };
}
