import { splitSentences } from '@shared/lib/sentences';

const NON_WORD = /[^\p{L}\p{N}+ -]/gu;
const MIN_PASSAGE = 29;

/** Lower-cased words of two or more characters; letters from any script are kept. */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(NON_WORD, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 1);
}

/** Words plus the parts of hyphenated words, so "multi-agent" is also found as "agent". */
export function indexTerms(text: string): string[] {
  return tokenize(text).flatMap((word) =>
    word.includes('-') ? [word, ...word.split('-').filter((part) => part.length > 1)] : [word],
  );
}

export function trigrams(text: string): Set<string> {
  const padded = `  ${text.toLowerCase()}  `;
  const grams = new Set<string>();
  for (let i = 0; i < padded.length - 2; i += 1) {
    grams.add(padded.slice(i, i + 3));
  }
  return grams;
}

/** Sentences long enough to stand alone as a search passage. */
export function passageSentences(text: string): string[] {
  return splitSentences(text, { clauses: true }).filter((s) => s.length >= MIN_PASSAGE);
}

/**
 * The equivalents listed for a word, never including the word itself. Only the table's own entries count: a
 * plain object also answers to "constructor" or "toString", which are not synonyms.
 */
export function equivalentsOf(synonyms: Readonly<Record<string, string>>, word: string): readonly string[] {
  const listed = Object.hasOwn(synonyms, word) ? synonyms[word] : undefined;
  return typeof listed === 'string' ? listed.split(' ').filter((w) => w !== '' && w !== word) : [];
}

/** Only grammatical endings; "-ion" is kept, so "production" never stems to "product" and finds "products". */
const SUFFIXES = ['ing', 'ed', 'es', 'e', 's'] as const;
const STEM_MIN = 6;
const ROOT_MIN = 5;

/**
 * A light stem of a query word, so "evaluate" also finds "evaluation": one grammatical ending is taken off
 * a word of six letters or more, as long as five letters remain. Short words are left whole.
 */
export function stemOf(term: string): string {
  if (term.length < STEM_MIN) {
    return term;
  }
  const ending = SUFFIXES.find((s) => term.endsWith(s) && term.length - s.length >= ROOT_MIN);
  return ending ? term.slice(0, -ending.length) : term;
}
