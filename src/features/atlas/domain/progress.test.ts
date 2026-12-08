import { describe, expect, it } from 'vitest';
import { countReached, parseReached, withReached } from './progress';

describe('parseReached', () => {
  it('reads a stored list and ignores anything that is not an id', () => {
    expect([...parseReached('["regression",3,"drift"]')]).toEqual(['regression', 'drift']);
  });

  it('treats empty, broken or foreign storage as nothing reached', () => {
    expect(parseReached('').size).toBe(0);
    expect(parseReached('{oops').size).toBe(0);
    expect(parseReached('{"a":1}').size).toBe(0);
  });
});

describe('withReached', () => {
  it('adds an id once, in a stable order', () => {
    expect(withReached(new Set(['drift']), 'clusters')).toEqual(['clusters', 'drift']);
    expect(withReached(new Set(['drift']), 'drift')).toEqual(['drift']);
  });
});

describe('countReached', () => {
  it('counts only the exercises that are on the page', () => {
    expect(countReached(new Set(['drift', 'gone']), ['drift', 'regression'])).toBe(1);
  });
});
