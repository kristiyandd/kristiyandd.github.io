import { shuffled } from '@shared/lib/random';
export interface Pos {
  readonly round: number;
  readonly item: number;
}

/** 1 = solved on the first try, 2 = solved after a wrong pick. Keyed by the 1-based "round.item" reference. */
export type Progress = Readonly<Record<string, 1 | 2>>;

export function refOf(pos: Pos): string {
  return `${String(pos.round + 1)}.${String(pos.item + 1)}`;
}

export function posOf(ref: string, sizes: readonly number[]): Pos | null {
  if (!/^\d+\.\d+$/.test(ref)) {
    return null;
  }
  const [round = 0, item = 0] = ref.split('.').map(Number);
  const size = sizes[round - 1];
  return size !== undefined && item >= 1 && item <= size ? { round: round - 1, item: item - 1 } : null;
}

/** Orders the right answer and the distractors the same way on every visit, so the right one is not always first. */
export function arrange(right: string, wrong: readonly string[], seed: number): string[] {
  return shuffled([right, ...wrong], seed);
}

export function record(progress: Progress, ref: string, right: boolean): Progress {
  return progress[ref] ? progress : { ...progress, [ref]: right ? 1 : 2 };
}

export function score(progress: Progress): { solved: number; first: number } {
  const values = Object.values(progress);
  return { solved: values.length, first: values.filter((v) => v === 1).length };
}

/** The next problem, moving into the next round after the last one and wrapping around at the end. */
export function next(pos: Pos, sizes: readonly number[]): Pos {
  const size = sizes[pos.round] ?? 0;
  if (pos.item + 1 < size) {
    return { round: pos.round, item: pos.item + 1 };
  }
  return { round: (pos.round + 1) % Math.max(sizes.length, 1), item: 0 };
}

/** Reads stored progress, ignoring anything that is not a valid record. */
export function parseProgress(raw: string | null): Progress {
  if (!raw) {
    return {};
  }
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) {
      return {};
    }
    return Object.fromEntries(Object.entries(value).filter(([k, v]) => /^\d+\.\d+$/.test(k) && (v === 1 || v === 2)));
  } catch (_err) {
    return {};
  }
}
