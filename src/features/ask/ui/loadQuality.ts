import { getCollection, getEntry } from 'astro:content';
import { required } from '@shared/content/entries';
import type { Passage } from '../domain/corpus';
import { evaluate, visitorPath, type EvalCase, type EvalReport } from '../domain/evaluate';
import { createPlanner, type Copy, type Route } from '../domain/run';
import { createSearchIndex, type SearchConfig } from '../domain/search';

export interface QualitySet {
  readonly name: string;
  readonly report: EvalReport;
}

/**
 * Runs both question sets the way a visitor's question goes, through the guard, the planner and the search the
 * page ships, at build time, so the numbers are never stale.
 */
export async function loadQuality(
  passages: readonly Passage[],
  search: SearchConfig,
  routes: readonly Route[],
  ask: Copy,
) {
  const [askEntry, tuned, held] = await Promise.all([
    getEntry('ask', 'ask'),
    getCollection('searchEvals'),
    getCollection('searchHoldout'),
  ]);
  const copy = required(askEntry, 'ask').data.quality;
  const asked = visitorPath(createPlanner(createSearchIndex(passages, search), routes, ask));
  const run = (entries: readonly { readonly id: string; readonly data: EvalCase }[]) =>
    evaluate(
      asked,
      [...entries].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true })).map((e) => e.data),
    );
  const sets: QualitySet[] = [
    { name: copy.sets.tuned, report: run(tuned) },
    { name: copy.sets.held, report: run(held) },
  ];
  return { copy, sets };
}
