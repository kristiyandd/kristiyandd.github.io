import { describe, expect, it } from 'vitest';
import { arrange, next, parseProgress, posOf, record, refOf, score } from './incidents';

const sizes = [5, 5, 5, 5];

describe('refOf and posOf', () => {
  it('convert between 0-based positions and 1-based references', () => {
    expect(refOf({ round: 1, item: 0 })).toBe('2.1');
    expect(posOf('2.1', sizes)).toEqual({ round: 1, item: 0 });
  });

  it.each(['0.1', '5.1', '1.0', '1.6', 'x', '1.2.3', ''])('rejects "%s"', (ref) => {
    expect(posOf(ref, sizes)).toBeNull();
  });
});

describe('arrange', () => {
  const options = arrange('right', ['wrong a', 'wrong b'], 3);

  it('keeps every option exactly once', () => {
    expect([...options].sort()).toEqual(['right', 'wrong a', 'wrong b']);
  });

  it('orders the same way for the same seed', () => {
    expect(arrange('right', ['wrong a', 'wrong b'], 3)).toEqual(options);
  });

  it('does not always put the right answer first', () => {
    const firsts = Array.from({ length: 20 }, (_, seed) => arrange('right', ['a', 'b'], seed)[0]);
    expect(new Set(firsts).size).toBeGreaterThan(1);
  });
});

describe('record and score', () => {
  it('keeps the first result for a problem', () => {
    const after = record(record({}, '1.1', false), '1.1', true);
    expect(after).toEqual({ '1.1': 2 });
  });

  it('counts solved problems and first-try solves', () => {
    expect(score({ '1.1': 1, '1.2': 2, '2.1': 1 })).toEqual({ solved: 3, first: 2 });
    expect(score({})).toEqual({ solved: 0, first: 0 });
  });
});

describe('next', () => {
  it('moves within a round, then into the next, then wraps', () => {
    expect(next({ round: 0, item: 1 }, sizes)).toEqual({ round: 0, item: 2 });
    expect(next({ round: 0, item: 4 }, sizes)).toEqual({ round: 1, item: 0 });
    expect(next({ round: 3, item: 4 }, sizes)).toEqual({ round: 0, item: 0 });
  });
});

describe('parseProgress', () => {
  it('reads valid stored progress', () => {
    expect(parseProgress('{"1.1":1,"2.3":2}')).toEqual({ '1.1': 1, '2.3': 2 });
  });

  it('drops invalid entries and survives garbage', () => {
    expect(parseProgress('{"1.1":3,"x":1,"2.2":2}')).toEqual({ '2.2': 2 });
    expect(parseProgress('not json')).toEqual({});
    expect(parseProgress('[1,2]')).toEqual({});
    expect(parseProgress(null)).toEqual({});
  });
});
