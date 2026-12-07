export interface Ticks {
  readonly gains: number;
  readonly against: number;
  readonly code: boolean;
}

export type Verdict = 'code' | 'empty' | 'single' | 'borderline' | 'pays' | 'weak';

/** Which verdict a set of ticks earns. The wording for each verdict lives in the checklist content. */
export function verdict(t: Ticks): Verdict {
  if (t.code) {
    return 'code';
  }
  if (t.gains === 0 && t.against === 0) {
    return 'empty';
  }
  if (t.against >= 2 || (t.against > 0 && t.gains < 2)) {
    return 'single';
  }
  if (t.against > 0) {
    return 'borderline';
  }
  return t.gains >= 2 ? 'pays' : 'weak';
}

/** True when the visitor ticked both items of a pair that contradict each other, and code is not the answer. */
export function hasConflict(
  ticked: ReadonlySet<string>,
  pair: { gain: string; against: string },
  code: boolean,
): boolean {
  return !code && ticked.has(pair.gain) && ticked.has(pair.against);
}
