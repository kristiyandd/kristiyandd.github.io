import { describe, expect, it } from 'vitest';
import type { Candidate } from './search';
import { queryChips, traceRows } from './trace';

const passage = (source: string) => ({ source, text: '', topic: 0 });
const candidates: Candidate[] = [
  { passage: passage('HubKonnect'), keyword: 0.75, spelling: 0.05, score: 0.8, fate: 'answer' },
  { passage: passage('Skills'), keyword: 0.3, spelling: 0.1, score: 0.4, fate: 'context' },
];

describe('traceRows', () => {
  it('draws the best passage full width and the rest in proportion, split into their two shares', () => {
    const [best, next] = traceRows(candidates);
    expect((best?.keywordPct ?? 0) + (best?.spellingPct ?? 0)).toBeCloseTo(100, 5);
    expect(next?.keywordPct).toBeCloseTo(37.5, 5);
    expect(next?.spellingPct).toBeCloseTo(12.5, 5);
    expect(next).toMatchObject({ score: '0.40', fate: 'context' });
  });

  it('keeps rows apart even when two passages share a source', () => {
    const twin: Candidate = { passage: passage('Skills'), keyword: 0.2, spelling: 0, score: 0.2, fate: 'out' };
    const rows = traceRows([...candidates, twin]);
    expect(new Set(rows.map((r) => r.key)).size).toBe(3);
  });

  it('draws nothing when no passage scored', () => {
    expect(traceRows([])).toEqual([]);
  });
});

describe('queryChips', () => {
  it('strikes out common words and adds equivalents once, after the first use of a word', () => {
    const chips = queryChips({
      tokens: ['the', 'cv', 'cv'],
      dropped: ['the'],
      added: [{ from: 'cv', to: ['vision'] }],
      candidates: [],
    });
    expect(chips.map((c) => [c.word, c.dropped, c.added])).toEqual([
      ['the', true, []],
      ['cv', false, ['vision']],
      ['cv', false, []],
    ]);
    expect(new Set(chips.map((c) => c.key)).size).toBe(3);
  });
});
