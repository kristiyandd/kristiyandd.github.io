import { describe, expect, it } from 'vitest';
import type { EvalReport } from './evaluate';
import { rankLabel, totals } from './quality';

const report = (ranks: (number | null)[]): EvalReport => ({
  cases: ranks.map((rank, i) => ({ q: String(i), rank, answeredFrom: null })),
  hitAt1: 0,
  hitAtTop: 0,
  mrr: 0,
});

describe('totals', () => {
  it('adds up the questions of every set', () => {
    expect(totals([report([1, 2, null]), report([1, 1])])).toEqual({ n: 5, hits: 3, top: 4 });
  });
});

describe('rankLabel', () => {
  it('names the place of the right passage, or says it was missed', () => {
    const ranks = ['first', 'second', 'third'];
    expect(rankLabel(2, ranks, 'missed')).toBe('second');
    expect(rankLabel(null, ranks, 'missed')).toBe('missed');
    expect(rankLabel(4, ranks, 'missed')).toBe('missed');
  });
});
