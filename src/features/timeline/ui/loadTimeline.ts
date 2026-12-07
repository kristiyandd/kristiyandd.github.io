import { getCollection, getEntry } from 'astro:content';
import { required } from '@shared/content/entries';
import { byOrder } from '@shared/content/order';
import { buildTimeline } from '../domain/rows';
import type { TrajectoryProps } from './Trajectory';

/**
 * Builds the timeline at build time. "present" is resolved to the build month; the deploy workflow rebuilds the
 * site on a schedule so durations stay current.
 */
export async function loadTimeline(mode: TrajectoryProps['mode']): Promise<TrajectoryProps> {
  const [configEntry, jobs] = await Promise.all([getEntry('timeline', 'timeline'), getCollection('jobs')]);
  const config = required(configEntry, 'timeline');
  const now = new Date();
  const { rows, ticks } = buildTimeline(
    jobs.sort(byOrder).map((j) => j.data),
    config.data.firstYear,
    { year: now.getFullYear(), month: now.getMonth() },
  );
  return {
    rows,
    ticks,
    lanes: config.data.lanes,
    mode,
    jumpLabel: config.data.jumpLabel,
    lanesLabel: config.data.lanesLabel,
  };
}
