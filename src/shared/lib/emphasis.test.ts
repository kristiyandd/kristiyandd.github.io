import { describe, expect, it } from 'vitest';
import { emphasis } from './emphasis';

describe('emphasis', () => {
  it('marks **wrapped** text as strong and keeps the rest plain', () => {
    expect(emphasis('Put passage **A** at rank **#1**.')).toEqual([
      { text: 'Put passage ', strong: false },
      { text: 'A', strong: true },
      { text: ' at rank ', strong: false },
      { text: '#1', strong: true },
      { text: '.', strong: false },
    ]);
  });

  it('leaves text without markers as one plain segment', () => {
    expect(emphasis('Plain goal')).toEqual([{ text: 'Plain goal', strong: false }]);
  });

  it('treats an unclosed marker as plain text', () => {
    expect(emphasis('A **broken marker')).toEqual([{ text: 'A **broken marker', strong: false }]);
  });

  it('returns nothing for empty text', () => {
    expect(emphasis('')).toEqual([]);
  });
});
