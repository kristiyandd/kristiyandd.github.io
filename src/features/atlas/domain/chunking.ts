/** One retrieval unit: a window of consecutive words from the source text. */
export interface Chunk {
  readonly index: number;
  /** Position of the first word in the source text. */
  readonly start: number;
  readonly words: number;
  readonly text: string;
}

export interface Question {
  readonly ask: string;
  /** The exact phrase a chunk must contain, whole, to count as the one that answers the question. */
  readonly answer: string;
}

export function wordsOf(text: string): string[] {
  return text.split(/\s+/).filter((w) => w !== '');
}

/** Overlap may never exceed half the chunk size, the limit OpenAI's file search enforces. */
export function maxOverlap(size: number): number {
  return Math.floor(size / 2);
}

/**
 * Fixed-size chunks of `size` words; each starts `size - overlap` words after the one before, so neighbours share
 * `overlap` words. The last chunk ends at the last word.
 */
export function chunkWords(words: readonly string[], size: number, overlap: number): Chunk[] {
  const width = Math.max(1, Math.floor(size));
  const shared = Math.min(Math.max(0, Math.floor(overlap)), maxOverlap(width));
  const stride = width - shared;
  const chunks: Chunk[] = [];
  for (let start = 0; start < words.length; start += stride) {
    const slice = words.slice(start, start + width);
    chunks.push({ index: chunks.length, start, words: slice.length, text: slice.join(' ') });
    if (start + width >= words.length) {
      break;
    }
  }
  return chunks;
}

/** Share of the indexed words that are copies of words already in another chunk. */
export function duplication(chunks: readonly Chunk[], total: number): number {
  const indexed = chunks.reduce((sum, c) => sum + c.words, 0);
  return indexed === 0 ? 0 : (indexed - total) / indexed;
}

function normal(text: string): string {
  return wordsOf(text.toLowerCase()).join(' ');
}

/** A chunk answers a question only when it holds the whole answer phrase; half a phrase is no answer. */
export function holds(chunk: string, answer: string): boolean {
  return normal(chunk).includes(normal(answer));
}

/** Word positions [start, end) of the first place the phrase occurs in the text, or null when it does not. */
export function spanOf(words: readonly string[], phrase: string): readonly [number, number] | null {
  const text = normal(words.join(' '));
  const target = normal(phrase);
  const at = target === '' ? -1 : text.indexOf(target);
  if (at < 0) {
    return null;
  }
  const start = text.slice(0, at).split(' ').length - 1;
  return [start, start + target.split(' ').length];
}

export interface ChunkingReport {
  readonly chunks: number;
  /** Per question: whether one of the retrieved chunks holds the answer. */
  readonly found: readonly boolean[];
  /** Share of the questions whose answer is in the retrieved chunks. */
  readonly recall: number;
  readonly duplication: number;
  /** Mean words handed to the model per question: the cost side of large chunks. */
  readonly context: number;
}

/**
 * Scores one chunking setting: `retrieved[i]` holds the texts the search returned for question i, best first,
 * already cut to the top k. Each question has exactly one relevant span, so recall@k is the share found.
 */
export function chunkingReport(
  chunks: readonly Chunk[],
  total: number,
  questions: readonly Question[],
  retrieved: readonly (readonly string[])[],
): ChunkingReport {
  const found = questions.map((q, i) => (retrieved[i] ?? []).some((text) => holds(text, q.answer)));
  const words = retrieved.reduce((sum, texts) => sum + texts.reduce((s, t) => s + wordsOf(t).length, 0), 0);
  return {
    chunks: chunks.length,
    found,
    recall: questions.length === 0 ? 0 : found.filter(Boolean).length / questions.length,
    duplication: duplication(chunks, total),
    context: retrieved.length === 0 ? 0 : words / retrieved.length,
  };
}

export interface ChunkingGoal {
  readonly recall: number;
  readonly duplication: number;
  /** Most words the retrieved chunks may hand the model per question. */
  readonly context: number;
}

const EPSILON = 1e-9;

/** Recall alone rewards huge chunks that send the whole text; the goal also caps duplication and words sent. */
export function meetsGoal(report: ChunkingReport, goal: ChunkingGoal): boolean {
  return (
    report.recall >= goal.recall - EPSILON &&
    report.duplication <= goal.duplication + EPSILON &&
    report.context <= goal.context + EPSILON
  );
}
