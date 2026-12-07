import type { EvalReport } from './evaluate';

/** Every question of every set together: how many were answered from the right passage, and how many had it ranked. */
export function totals(reports: readonly EvalReport[]): {
  readonly n: number;
  readonly hits: number;
  readonly top: number;
} {
  const cases = reports.flatMap((r) => r.cases);
  return {
    n: cases.length,
    hits: cases.filter((c) => c.rank === 1).length,
    top: cases.filter((c) => c.rank !== null).length,
  };
}

/** The words for where the right passage came: first, second or third, or that it was missed. */
export function rankLabel(rank: number | null, ranks: readonly string[], missed: string): string {
  return rank === null ? missed : (ranks[rank - 1] ?? missed);
}
