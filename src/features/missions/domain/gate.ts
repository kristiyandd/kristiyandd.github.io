export type CheckKind = 'validator' | 'reviewer';

export interface Sentence {
  readonly text: string;
  readonly bad?: CheckKind;
  readonly why?: string;
  readonly fix?: string;
}

export type GateFailure =
  | { readonly kind: 'validator'; readonly sentence: number; readonly figures: readonly string[] }
  | { readonly kind: 'reviewer'; readonly sentence: number; readonly why: string };

export interface Score {
  readonly caught: number;
  readonly total: number;
  readonly alarms: number;
}

const UNIT_GAP = /\s+(km|m|°c|min)\b/g;
const FIGURE = /\d+(?:km|m|°c|min)\b/g;

/** Figures with a unit ("850 m", "14 °C") that are not in the known list, written without the space: "850m". */
export function unknownFigures(text: string, known: readonly string[]): string[] {
  const figures = text.toLowerCase().replace(UNIT_GAP, '$1').match(FIGURE) ?? [];
  return figures.filter((f) => !known.includes(f));
}

/** The sentence as it reads now: a planted error shows its fix once the draft is repaired. */
export function currentText(sentence: Sentence, repaired: boolean): string {
  return repaired && sentence.fix !== undefined ? sentence.fix : sentence.text;
}

function check(sentence: Sentence, index: number, repaired: boolean, known: readonly string[]): GateFailure | null {
  const figures = unknownFigures(currentText(sentence, repaired), known);
  if (figures.length > 0) {
    return { kind: 'validator', sentence: index + 1, figures };
  }
  if (sentence.bad === 'reviewer' && !repaired) {
    return { kind: 'reviewer', sentence: index + 1, why: sentence.why ?? '' };
  }
  return null;
}

/** Every failed check in sentence order; the gate fails closed, so any entry blocks publishing. */
export function runGate(draft: readonly Sentence[], repaired: boolean, known: readonly string[]): GateFailure[] {
  return draft.flatMap((s, i) => {
    const failure = check(s, i, repaired, known);
    return failure ? [failure] : [];
  });
}

/** How many planted errors the visitor flagged, out of how many, and how many correct sentences they flagged. */
export function score(draft: readonly Sentence[], flags: ReadonlySet<number>): Score {
  const bad = draft.map((s) => s.bad !== undefined);
  return {
    caught: bad.filter((b, i) => b && flags.has(i)).length,
    total: bad.filter(Boolean).length,
    alarms: bad.filter((b, i) => !b && flags.has(i)).length,
  };
}

/** Adds or removes one flag, leaving the original set untouched. */
export function toggleFlag(flags: ReadonlySet<number>, index: number): Set<number> {
  const next = new Set(flags);
  if (next.has(index)) {
    next.delete(index);
  } else {
    next.add(index);
  }
  return next;
}

/** The mission is won when a repaired draft passes the gate. */
export function isPublished(failures: readonly GateFailure[], repaired: boolean): boolean {
  return repaired && failures.length === 0;
}
