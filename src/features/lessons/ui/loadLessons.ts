import { getCollection } from 'astro:content';
import { labelsCopy } from '@shared/content/entries';
import { resolveDetail } from '../domain/details';
import type { LessonsProps } from './types';

/** Resolves every step reference, comparison and checklist at build time, so the island gets plain data. */
export async function loadLessons(): Promise<LessonsProps> {
  const [lessons, pipelines, rounds, alternatives, checklists, labelsEntry] = await Promise.all([
    getCollection('lessons'),
    getCollection('pipelines'),
    getCollection('incidents'),
    getCollection('alternatives'),
    getCollection('checklists'),
    labelsCopy(),
  ]);
  const labels = labelsEntry;
  const sources = {
    pipelines: new Map(pipelines.map((p) => [p.id.replace('pipelines/', ''), p.data])),
    rounds: rounds.map((r) => r.data).sort((a, b) => a.order - b.order),
  };
  const byId = <T>(list: readonly { id: string; data: T }[], dir: string) =>
    new Map(list.map((e) => [e.id.replace(`${dir}/`, ''), e.data]));
  const alts = byId(alternatives, 'alternatives');
  const checks = byId(checklists, 'checklists');

  return {
    lessons: lessons
      .map((l) => l.data)
      .sort((a, b) => a.order - b.order)
      .map((l) => ({
        name: l.name,
        cards: l.cards.map((c) => ({
          ...c,
          steps: c.steps.map((s) =>
            s.ref ? { text: s.text, details: resolveDetail(s.ref, sources, labels.lessons) } : { text: s.text },
          ),
          alternatives: c.alternatives ? alts.get(c.alternatives) : undefined,
          checklist: c.checklist ? checks.get(c.checklist) : undefined,
        })),
      })),
    labels: { ...labels.lessons, alternatives: labels.alternatives, checklist: labels.checklist },
  };
}
