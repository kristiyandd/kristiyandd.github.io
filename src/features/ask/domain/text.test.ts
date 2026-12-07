import { describe, expect, it } from 'vitest';
import { equivalentsOf, indexTerms, passageSentences, stemOf, tokenize, trigrams } from './text';

describe('tokenize', () => {
  it('lower-cases, keeps + and -, and drops one-letter words', () => {
    expect(tokenize('A C++ multi-agent RAG, in AWS!')).toEqual(['c++', 'multi-agent', 'rag', 'in', 'aws']);
  });

  it('keeps letters from any script', () => {
    expect(tokenize('Düsseldorf ČEZ')).toEqual(['düsseldorf', 'čez']);
  });

  it('returns nothing for punctuation only', () => {
    expect(tokenize('?!.,')).toEqual([]);
  });
});

describe('indexTerms', () => {
  it('adds the parts of hyphenated words', () => {
    expect(indexTerms('multi-agent workflows')).toEqual(['multi-agent', 'multi', 'agent', 'workflows']);
  });
});

describe('trigrams', () => {
  it('pads both ends the same way', () => {
    expect([...trigrams('ab')]).toEqual(['  a', ' ab', 'ab ', 'b  ']);
  });
});

describe('passageSentences', () => {
  it('keeps "Next.js" inside its sentence and drops short fragments', () => {
    const text = 'Django backend and API, Next.js/React web app, AI content pipeline. Short one.';
    expect(passageSentences(text)).toEqual(['Django backend and API, Next.js/React web app, AI content pipeline.']);
  });
});

describe('stemOf', () => {
  it('takes one common ending off a long word, so related forms match', () => {
    expect(stemOf('evaluate')).toBe('evaluat');
    expect('evaluation'.startsWith(stemOf('evaluate'))).toBe(true);
    expect(stemOf('deployed')).toBe('deploy');
    expect(stemOf('models')).toBe('model');
    expect(stemOf('routes')).toBe('route');
    expect(stemOf('agents')).toBe('agent');
  });

  it('leaves short words and short roots whole', () => {
    expect(stemOf('cases')).toBe('cases');
    expect(stemOf('united')).toBe('united');
    expect(stemOf('yolo')).toBe('yolo');
    expect(stemOf('search')).toBe('search');
    expect(stemOf('production')).toBe('production');
  });
});

describe('equivalentsOf', () => {
  it('lists a word’s equivalents without the word itself', () => {
    expect(equivalentsOf({ production: 'production deployment' }, 'production')).toEqual(['deployment']);
  });

  it('ignores names a plain object answers to, such as constructor', () => {
    expect(equivalentsOf({}, 'constructor')).toEqual([]);
  });
});
