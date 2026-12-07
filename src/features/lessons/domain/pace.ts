export const MIN_CARD_MS = 8000;
export const MS_PER_WORD = 300;

export function wordCount(parts: readonly string[]): number {
  return parts.join(' ').split(/\s+/).filter(Boolean).length;
}

/** How long a card stays before auto-advance: enough time to read it, never less than the minimum. */
export function cardDuration(parts: readonly string[]): number {
  return Math.max(MIN_CARD_MS, wordCount(parts) * MS_PER_WORD);
}

export interface Position {
  readonly lesson: number;
  readonly card: number;
}

/**
 * Moves one card forward or back, crossing into the next or previous lesson and wrapping at both ends.
 * Every lesson must have at least one card.
 */
export function step(position: Position, delta: 1 | -1, cardsPerLesson: readonly number[]): Position {
  if (cardsPerLesson.length === 0 || cardsPerLesson.some((n) => n < 1)) {
    throw new Error('Every lesson needs at least one card');
  }
  const lessons = cardsPerLesson.length;
  const lesson = ((position.lesson % lessons) + lessons) % lessons;
  const card = position.card + delta;
  if (card >= (cardsPerLesson[lesson] ?? 1)) {
    return { lesson: (lesson + 1) % lessons, card: 0 };
  }
  if (card < 0) {
    const previous = (lesson - 1 + lessons) % lessons;
    return { lesson: previous, card: (cardsPerLesson[previous] ?? 1) - 1 };
  }
  return { lesson, card };
}
