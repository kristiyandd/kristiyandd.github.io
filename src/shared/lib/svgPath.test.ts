import { describe, expect, it } from 'vitest';
import { pathOf } from './svgPath';

describe('pathOf', () => {
  it('moves to the first point and draws lines through the rest', () => {
    expect(
      pathOf([
        [1, 2],
        [3, 4],
        [5, 6],
      ]),
    ).toBe('M1 2 L3 4 L5 6');
  });
});
