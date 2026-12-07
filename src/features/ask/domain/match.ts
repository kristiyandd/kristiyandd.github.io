import type { Passage } from './corpus';
import { equivalentsOf, tokenize } from './text';

export type FitLevel = 'strong' | 'partial' | 'gap';

export interface TermFit {
  readonly term: string;
  /** True when the word itself, its singular or plural, or an exact equivalent appears in the CV. */
  readonly found: boolean;
}

/** One requirement of the role and how much of it the CV covers. */
export interface RequirementFit {
  readonly text: string;
  readonly terms: readonly TermFit[];
  /** Share of the requirement's key words found in the CV, 0 to 1. */
  readonly fit: number;
  readonly level: FitLevel;
  /** The passage that holds most of the requirement's key words, or null when none does. */
  readonly evidence: Passage | null;
}

export interface JobMatch {
  readonly requirements: readonly RequirementFit[];
  /** The mean fit over all requirements as a whole percentage; the ring, the text and the agents all show this. */
  readonly pct: number;
  readonly level: FitLevel;
}

export interface MatchConfig {
  readonly stopwords: readonly string[];
  /** Words common in job ads that say nothing about a skill: "years", "strong", "experience". */
  readonly jdStopwords: readonly string[];
  /** Exact equivalents only ("k8s" is "kubernetes"); looser search synonyms would overclaim a match. */
  readonly jdSynonyms: Readonly<Record<string, string>>;
}

export interface Matcher {
  match(jobDescription: string): JobMatch;
}

export const MAX_REQUIREMENTS = 12;
export const MAX_JOB_CHARS = 6000;
const STRONG = 0.75;
const PARTIAL = 0.4;
const LINES = /\r\n|\r|\n|;|•/;
const LEAD = /^(?:[\s\-–—•*·▪●◦>]+|\(?(?:\d{1,3}|[a-z]|[ivx]{1,4})[.)]\s+)+/iu;
/** A sentence break, but not after a lone dotted letter as in "e.g. AWS" or "U.S. Office". */
const SENTENCE = /(?<!(?:^|[\s.(])\p{L}\.)(?<=[.!?])\s+(?=\p{Lu})/u;

/** One requirement per line, bullet or sentence; numbering, bullets and headings such as "Requirements:" go. */
export function splitRequirements(text: string): string[] {
  const parts = text
    .slice(0, MAX_JOB_CHARS)
    .split(LINES)
    .flatMap((line) => line.replace(LEAD, '').split(SENTENCE))
    .map((part) => part.trim())
    .filter((part) => part.length >= 2 && !part.endsWith(':'));
  return [...new Set(parts)];
}

export function levelOf(fit: number): FitLevel {
  return fit >= STRONG ? 'strong' : fit >= PARTIAL ? 'partial' : 'gap';
}

/** The word, its singular and plural forms and its exact equivalents. */
function formsOf(term: string, synonyms: Readonly<Record<string, string>>): string[] {
  const forms = [term, `${term}s`, ...equivalentsOf(synonyms, term)];
  if (term.length > 3 && term.endsWith('ies')) {
    forms.push(`${term.slice(0, -3)}y`);
  } else if (term.length > 3 && term.endsWith('es')) {
    forms.push(term.slice(0, -2), term.slice(0, -1));
  } else if (term.length > 3 && term.endsWith('s')) {
    forms.push(term.slice(0, -1));
  }
  if (term.endsWith('y')) {
    forms.push(`${term.slice(0, -1)}ies`);
  }
  return forms;
}

export function levelCounts(match: JobMatch): Readonly<Record<FitLevel, number>> {
  const counts = { strong: 0, partial: 0, gap: 0 };
  match.requirements.forEach((r) => {
    counts[r.level] += 1;
  });
  return counts;
}

export function missingTerms(requirement: RequirementFit): string[] {
  return requirement.terms.filter((t) => !t.found).map((t) => t.term);
}

/** Every passage that backs a requirement, in the order of the requirements. */
export function evidenceOf(match: JobMatch): Passage[] {
  return match.requirements.flatMap((r) => (r.evidence ? [r.evidence] : []));
}

/**
 * Matches a job description against the CV passages by whole words, in the browser. A word counts as covered
 * when it, its singular or plural, or an exact equivalent appears in the CV; the evidence is the passage that
 * holds most of a requirement at once. A gap means the word is not in the CV text, nothing more.
 */
export function createMatcher(passages: readonly Passage[], config: MatchConfig): Matcher {
  const words = (text: string) => tokenize(text).flatMap((w) => (w.includes('-') ? [w, ...w.split('-')] : [w]));
  const docs = passages.map((p) => new Set(words(`${p.source} ${p.text}`)));
  const vocabulary = new Set(docs.flatMap((d) => [...d]));
  const skip = new Set([...config.stopwords, ...config.jdStopwords]);
  const covers = (set: ReadonlySet<string>, term: string) => formsOf(term, config.jdSynonyms).some((f) => set.has(f));

  const keysOf = (text: string): string[] => {
    const keys = tokenize(text).flatMap((w) => (w.includes('-') && !covers(vocabulary, w) ? w.split('-') : [w]));
    return [...new Set(keys.filter((k) => k.length > 1 && !skip.has(k) && /\p{L}/u.test(k)))];
  };

  const fitOf = (text: string): RequirementFit | null => {
    const keys = keysOf(text);
    if (keys.length === 0) {
      return null;
    }
    const terms = keys.map((term) => ({ term, found: covers(vocabulary, term) }));
    const fit = terms.filter((t) => t.found).length / keys.length;
    const best = docs.reduce(
      (top, doc, i) => {
        const n = keys.filter((k) => covers(doc, k)).length;
        return n > top.n ? { i, n } : top;
      },
      { i: -1, n: 0 },
    );
    return { text, terms, fit, level: levelOf(fit), evidence: passages[best.i] ?? null };
  };

  return {
    match(jobDescription) {
      const requirements: RequirementFit[] = [];
      for (const line of splitRequirements(jobDescription)) {
        const fit = fitOf(line);
        if (fit) {
          requirements.push(fit);
        }
        if (requirements.length === MAX_REQUIREMENTS) {
          break;
        }
      }
      const mean = requirements.reduce((sum, r) => sum + r.fit, 0) / Math.max(requirements.length, 1);
      const pct = Math.round(mean * 100);
      return { requirements, pct, level: levelOf(pct / 100) };
    },
  };
}
