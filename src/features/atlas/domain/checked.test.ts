import { describe, expect, it } from 'vitest';
import { at, cell } from './checked';

const square = [
  [1, 2],
  [3, 4],
];

describe('at', () => {
  it('reads an index inside the array, typed arrays included', () => {
    expect(at([3, 4, 5], 2)).toBe(5);
    expect(at(new Float64Array([0.5, 0]), 1)).toBe(0);
    expect(cell(square, 1, 0)).toBe(3);
  });

  it('throws on an index outside the array', () => {
    expect(() => at([3, 4], 2)).toThrow(RangeError);
    expect(() => at(new Int32Array(0), 0)).toThrow('index 0 is outside 0..-1');
    expect(() => cell(square, 0, 2)).toThrow(RangeError);
  });
});
