import { describe, expect, it } from 'vitest';
import { fill } from './template';

describe('fill', () => {
  it('replaces every known placeholder, numbers included', () => {
    expect(fill('{n} of {total} solved', { n: 3, total: 20 })).toBe('3 of 20 solved');
  });

  it('keeps unknown placeholders visible', () => {
    expect(fill('{a} and {b}', { a: '1' })).toBe('1 and {b}');
  });

  it('returns the template unchanged without values', () => {
    expect(fill('No placeholders here.')).toBe('No placeholders here.');
    expect(fill('{x}')).toBe('{x}');
  });

  it('replaces a placeholder used twice', () => {
    expect(fill('{x}/{x}', { x: 2 })).toBe('2/2');
  });
});
