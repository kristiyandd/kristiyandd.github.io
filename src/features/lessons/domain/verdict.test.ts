import { describe, expect, it } from 'vitest';
import { hasConflict, verdict } from './verdict';

const t = (gains: number, against: number, code = false) => ({ gains, against, code });

describe('verdict', () => {
  it.each([
    ['code wins over everything', t(5, 3, true), 'code'],
    ['nothing ticked', t(0, 0), 'empty'],
    ['one reason against and nothing gained', t(0, 1), 'single'],
    ['two reasons against', t(5, 2), 'single'],
    ['one reason against and one gain', t(1, 1), 'single'],
    ['one reason against and two gains', t(2, 1), 'borderline'],
    ['two gains, nothing against', t(2, 0), 'pays'],
    ['a single gain', t(1, 0), 'weak'],
  ] as const)('%s', (_name, ticks, expected) => {
    expect(verdict(ticks)).toBe(expected);
  });
});

describe('hasConflict', () => {
  const pair = { gain: 'parallel', against: 'sequential' };

  it('is true only when both items of the pair are ticked', () => {
    expect(hasConflict(new Set(['parallel', 'sequential']), pair, false)).toBe(true);
    expect(hasConflict(new Set(['parallel']), pair, false)).toBe(false);
  });

  it('is false when code is the answer', () => {
    expect(hasConflict(new Set(['parallel', 'sequential']), pair, true)).toBe(false);
  });
});
