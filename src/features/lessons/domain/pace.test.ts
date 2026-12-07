import { describe, expect, it } from 'vitest';
import { MIN_CARD_MS, MS_PER_WORD, cardDuration, step, wordCount } from './pace';

describe('wordCount', () => {
  it('counts words across all parts and ignores extra spaces', () => {
    expect(wordCount(['  two words ', 'and three more'])).toBe(5);
  });
});

describe('cardDuration', () => {
  it('never goes below the minimum', () => {
    expect(cardDuration(['Short card'])).toBe(MIN_CARD_MS);
  });

  it('grows with the number of words', () => {
    const words = Array.from({ length: 60 }, () => 'word');
    expect(cardDuration([words.join(' ')])).toBe(60 * MS_PER_WORD);
  });
});

describe('step', () => {
  const cards = [3, 2];

  it('moves within a lesson', () => {
    expect(step({ lesson: 0, card: 0 }, 1, cards)).toEqual({ lesson: 0, card: 1 });
    expect(step({ lesson: 0, card: 2 }, -1, cards)).toEqual({ lesson: 0, card: 1 });
  });

  it('moves to the next lesson after the last card, and wraps around', () => {
    expect(step({ lesson: 0, card: 2 }, 1, cards)).toEqual({ lesson: 1, card: 0 });
    expect(step({ lesson: 1, card: 1 }, 1, cards)).toEqual({ lesson: 0, card: 0 });
  });

  it('moves back to the last card of the previous lesson', () => {
    expect(step({ lesson: 1, card: 0 }, -1, cards)).toEqual({ lesson: 0, card: 2 });
    expect(step({ lesson: 0, card: 0 }, -1, cards)).toEqual({ lesson: 1, card: 1 });
  });

  it('works with a single one-card lesson', () => {
    expect(step({ lesson: 0, card: 0 }, 1, [1])).toEqual({ lesson: 0, card: 0 });
    expect(step({ lesson: 0, card: 0 }, -1, [1])).toEqual({ lesson: 0, card: 0 });
  });

  it('normalises an out-of-range lesson', () => {
    expect(step({ lesson: 5, card: 0 }, 1, cards)).toEqual({ lesson: 1, card: 1 });
  });

  it('rejects no lessons or a lesson without cards', () => {
    expect(() => step({ lesson: 0, card: 0 }, 1, [])).toThrow('at least one card');
    expect(() => step({ lesson: 0, card: 0 }, 1, [2, 0])).toThrow('at least one card');
  });
});
