import { describe, expect, it } from 'vitest';
import { currentText, isPublished, runGate, score, toggleFlag, unknownFigures, type Sentence } from './gate';

const known = ['62km', '380m', '14°c', '15:00', '30min'];
const good = (text: string): Sentence => ({ text });
const draft: Sentence[] = [
  good('Stage 3 follows the Adige cycle path for 62 km, almost all of it away from cars.'),
  {
    text: 'Expect about 850 m of climbing, most of it on the last stretch into Trento.',
    bad: 'validator',
    why: '850 m is not in the fact pack (climb = 380 m).',
    fix: 'There is only 380 m of climbing, spread gently along the valley.',
  },
  good('Rain is forecast from mid-afternoon, so an early start keeps you dry.'),
  {
    text: 'In Trento the Castello del Buonconsiglio is open every day, a good reward after the ride.',
    bad: 'reviewer',
    why: 'Contradicts the fact pack: closed on Mondays.',
    fix: 'In Trento the Castello del Buonconsiglio is worth a stop, except on Mondays when it is closed.',
  },
  good('Trains back to Bolzano run every half hour and take bikes.'),
  {
    text: 'Locals call it the most beautiful ride in all of Europe.',
    bad: 'reviewer',
    why: 'Unsupported claim: no source in the fact pack.',
    fix: 'Vineyards line the valley floor for most of the way.',
  },
];
const at = (i: number): Sentence => draft[i] ?? good('');

describe('unknownFigures', () => {
  it('finds a figure that is not in the fact pack', () => {
    expect(unknownFigures(at(1).text, known)).toEqual(['850m']);
  });

  it('accepts known figures written with or without a space and in any case', () => {
    expect(unknownFigures('62 km, 380m, 14 °C and 30  min', known)).toEqual([]);
  });

  it('reports every unknown figure and ignores bare numbers and words that start with a unit', () => {
    expect(unknownFigures('Stage 3: 12 km then 90 min, 8 months, 5 mice', known)).toEqual(['12km', '90min']);
  });

  it('returns nothing for a sentence without figures', () => {
    expect(unknownFigures('', known)).toEqual([]);
  });
});

describe('currentText', () => {
  it('shows the fix only for a repaired bad sentence', () => {
    expect(currentText(at(3), false)).toContain('open every day');
    expect(currentText(at(3), true)).toContain('except on Mondays');
    expect(currentText(at(0), true)).toBe(at(0).text);
  });
});

describe('runGate', () => {
  it('blocks the first draft with one validator and two reviewer failures, in sentence order', () => {
    expect(runGate(draft, false, known)).toEqual([
      { kind: 'validator', sentence: 2, figures: ['850m'] },
      { kind: 'reviewer', sentence: 4, why: 'Contradicts the fact pack: closed on Mondays.' },
      { kind: 'reviewer', sentence: 6, why: 'Unsupported claim: no source in the fact pack.' },
    ]);
  });

  it('passes the repaired draft', () => {
    expect(runGate(draft, true, known)).toEqual([]);
  });

  it('fails closed on a figure even in a sentence nobody planted as bad', () => {
    expect(runGate([good('It is 70 km long.')], true, known)).toEqual([
      { kind: 'validator', sentence: 1, figures: ['70km'] },
    ]);
  });

  it('reports the validator rather than the reviewer when a sentence fails both', () => {
    const both: Sentence = { text: 'A 99 m wall.', bad: 'reviewer', why: 'w', fix: 'Flat.' };
    expect(runGate([both], false, known)).toEqual([{ kind: 'validator', sentence: 1, figures: ['99m'] }]);
  });

  it('passes an empty draft only once repaired', () => {
    expect(isPublished(runGate([], false, known), false)).toBe(false);
    expect(isPublished(runGate([], true, known), true)).toBe(true);
  });
});

describe('score', () => {
  it('counts caught errors out of the planted total and false alarms', () => {
    expect(score(draft, new Set([1, 3, 0]))).toEqual({ caught: 2, total: 3, alarms: 1 });
  });

  it('is zero with no flags', () => {
    expect(score(draft, new Set())).toEqual({ caught: 0, total: 3, alarms: 0 });
  });

  it('counts every sentence flagged', () => {
    expect(score(draft, new Set([0, 1, 2, 3, 4, 5]))).toEqual({ caught: 3, total: 3, alarms: 3 });
  });
});

describe('toggleFlag', () => {
  it('adds and removes without mutating the input', () => {
    const empty = new Set<number>();
    const one = toggleFlag(empty, 2);
    expect([...one]).toEqual([2]);
    expect(empty.size).toBe(0);
    expect(toggleFlag(one, 2).size).toBe(0);
  });
});

describe('isPublished', () => {
  it('publishes only a repaired draft with no failures', () => {
    expect(isPublished([], true)).toBe(true);
    expect(isPublished([], false)).toBe(false);
    expect(isPublished(runGate(draft, false, known), true)).toBe(false);
  });
});
