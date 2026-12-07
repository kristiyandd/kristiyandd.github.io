import type { Outcome } from './run';

/** One alternative a speech recogniser heard, and whether it has settled. */
export interface Heard {
  readonly transcript: string;
  readonly isFinal: boolean;
}

/** What the visitor has said so far: every phrase joined, and whether all of it has settled. */
export function transcriptOf(results: readonly Heard[]): { readonly text: string; readonly final: boolean } {
  const text = results
    .map((r) => r.transcript.trim())
    .filter(Boolean)
    .join(' ');
  return { text, final: results.length > 0 && results.every((r) => r.isFinal) };
}

/** Ends a piece of text as a sentence, so a reader pauses after it and the next part starts on its own. */
function sentence(text: string): string {
  const trimmed = text.trim();
  return /[.!?]$/u.test(trimmed) ? trimmed : `${trimmed}.`;
}

/**
 * The words to read aloud for an outcome: the answer and where it came from, the guard's refusal, or the one-line
 * summary of a job match. Nothing for a jump to a section, which is already on screen.
 */
export function spokenOf(outcome: Outcome, sources: { readonly from: string; readonly match: string }): string | null {
  switch (outcome.kind) {
    case 'answer':
      return `${sentence(outcome.text)} ${sentence(sources.from)}`;
    case 'match':
      return sources.match;
    case 'blocked':
    case 'empty':
      return outcome.text;
    case 'route':
      return null;
  }
}

/** Why listening stopped without a question, as the visitor is told; `aborted` (our own cancel) says nothing. */
export type HearingError = 'blocked' | 'unavailable' | 'silence' | 'noMic' | 'network';

const HEARING_ERRORS: Readonly<Record<string, HearingError>> = {
  'not-allowed': 'blocked',
  'service-not-allowed': 'unavailable',
  'language-not-supported': 'unavailable',
  'no-speech': 'silence',
  'audio-capture': 'noMic',
  network: 'network',
};

export function hearingErrorOf(code: string): HearingError | null {
  return code === 'aborted' ? null : (HEARING_ERRORS[code] ?? 'unavailable');
}

const MAX_LINE = 180;

/**
 * Cuts text into sentences to read one after another: some browsers stop a single long utterance part way through
 * and never say it ended. A sentence longer than `MAX_LINE` is cut at its last space before the limit.
 */
export function linesOf(text: string): readonly string[] {
  const sentences = text.split(/(?<=[.!?])\s+/u).map((s) => s.trim());
  return sentences.flatMap((sentence) => {
    const parts: string[] = [];
    let rest = sentence;
    while (rest.length > MAX_LINE) {
      const cut = rest.lastIndexOf(' ', MAX_LINE);
      const at = cut > 0 ? cut : MAX_LINE;
      parts.push(rest.slice(0, at));
      rest = rest.slice(at).trim();
    }
    return rest ? [...parts, rest] : parts;
  });
}
