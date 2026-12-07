import { describe, expect, it } from 'vitest';
import { countFrame, scrambleFrame } from './textFx';

describe('scrambleFrame', () => {
  const zero = () => 0;

  it('resolves left to right and keeps the spaces', () => {
    expect(scrambleFrame('Ab cd', 0, zero)).toBe('AA AA');
    expect(scrambleFrame('Ab cd', 0.4, zero)).toBe('Ab AA');
    expect(scrambleFrame('Ab cd', 1, zero)).toBe('Ab cd');
  });

  it('never runs past the ends', () => {
    expect(scrambleFrame('Ab', 2, zero)).toBe('Ab');
    expect(scrambleFrame('Ab', -1, zero)).toBe('AA');
  });
});

describe('countFrame', () => {
  it('counts every number up from zero and keeps the rest of the text', () => {
    expect(countFrame('8+ years', 0)).toBe('0+ years');
    expect(countFrame('5–10×', 1)).toBe('5–10×');
    expect(countFrame('90%', 0.5)).toBe('79%');
  });

  it('keeps decimals and leaves text without numbers alone', () => {
    expect(countFrame('2.5 TB', 1)).toBe('2.5 TB');
    expect(countFrame('none', 0.5)).toBe('none');
  });
});
