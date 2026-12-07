import { describe, expect, it } from 'vitest';
import { createGlossary } from './glossary';

const glossary = createGlossary([
  { term: 'BM25', text: 'A keyword score.', match: '\\bBM25\\b', flags: '' },
  { term: 'Token', text: 'A unit of text.', match: '\\btokens?\\b|tokenizer', flags: 'i' },
  { term: 'Fusion', text: 'Merging two lists.', match: '\\bfuse\\b|fusion', flags: 'i' },
]);
const terms = (text: string) => glossary.termsIn(text).map((g) => g.term);

describe('createGlossary', () => {
  it('returns the terms used in the text, in glossary order (real stage copy)', () => {
    const how = 'The keyword index is an inverted index scored with BM25, sized in tokens with the tokenizer.';
    expect(terms(how)).toEqual(['BM25', 'Token']);
  });

  it('respects word boundaries', () => {
    expect(terms('BM250 is not a thing; confused is not fused')).toEqual([]);
  });

  it('matches case-insensitive patterns only when flagged', () => {
    expect(terms('bm25 and FUSION')).toEqual(['Fusion']);
  });

  it('returns nothing for text without terms', () => {
    expect(terms('Connectors pull new documents.')).toEqual([]);
  });
});
