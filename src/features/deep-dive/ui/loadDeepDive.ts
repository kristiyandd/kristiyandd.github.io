import { getEntry } from 'astro:content';
import { labelsCopy, required } from '@shared/content/entries';
import type { DeepDiveProps } from './types';

const TRACE_PHASE = 'Query';

export async function loadDeepDive(): Promise<
  DeepDiveProps & { intro: string; where: readonly string[]; insight?: { title: string; text: string } }
> {
  const [ragEntry, labels] = await Promise.all([getEntry('pipelines', 'pipelines/rag'), labelsCopy()]);
  const rag = required(ragEntry, 'pipelines/rag');
  const d = rag.data;
  return {
    stages: d.stages,
    phases: d.phases ?? [{ name: d.name, cadence: '', from: 0, to: d.stages.length, result: '' }],
    glossary: d.glossary ?? [],
    example: d.example ?? '',
    tracePhase: TRACE_PHASE,
    labels: labels.deep,
    intro: d.intro,
    where: d.where,
    ...(d.insight ? { insight: d.insight } : {}),
  };
}
