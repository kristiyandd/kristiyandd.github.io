import { describe, expect, it } from 'vitest';
import { splitSentences } from './sentences';

describe('splitSentences', () => {
  it('keeps dotted tokens whole (real copy from the CV)', () => {
    const text =
      'Sole engineer of a platform: Django backend and API, Next.js/React web app, AI content pipeline. The same API powers the mobile app.';
    expect(splitSentences(text)).toEqual([
      'Sole engineer of a platform: Django backend and API, Next.js/React web app, AI content pipeline.',
      'The same API powers the mobile app.',
    ]);
  });

  it('keeps abbreviations and decimals inside the sentence', () => {
    expect(splitSentences('Codes, e.g. store IDs, load in 5.2 s on Node.js. Done.')).toHaveLength(2);
  });

  it('splits at ! and ? and before an opening quote', () => {
    expect(splitSentences('One! Two? “Three” here.')).toEqual(['One!', 'Two?', '“Three” here.']);
  });

  it('splits semicolon clauses only when asked', () => {
    const text = 'Feature engineering; hyperparameter tuning and model selection.';
    expect(splitSentences(text)).toHaveLength(1);
    expect(splitSentences(text, { clauses: true })).toEqual([
      'Feature engineering;',
      'hyperparameter tuning and model selection.',
    ]);
  });

  it('returns nothing for blank text', () => {
    expect(splitSentences('   ')).toEqual([]);
  });
});
