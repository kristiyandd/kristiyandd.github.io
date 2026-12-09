import { getEntry } from 'astro:content';
import { labelsCopy, required } from '@shared/content/entries';
import type { DeepDiveProps, DeepLabels } from './types';

export interface PipelineView extends DeepDiveProps {
  readonly title: string;
  readonly intro: string;
  readonly where: readonly string[];
  readonly insight?: { title: string; text: string };
}

/** One pipeline from `src/content/lab/pipelines/<id>.yaml`, ready for the stage explorer; `tracePhase` is the phase the trace button walks. */
export async function loadPipeline(
  id: string,
  tracePhase: string,
  labelsFor: (deep: DeepLabels) => DeepLabels = (deep) => deep,
): Promise<PipelineView> {
  const [entry, labels] = await Promise.all([getEntry('pipelines', `pipelines/${id}`), labelsCopy()]);
  const d = required(entry, `pipelines/${id}`).data;
  return {
    stages: d.stages,
    phases: d.phases ?? [{ name: d.name, cadence: '', from: 0, to: d.stages.length, result: '' }],
    glossary: d.glossary ?? [],
    example: d.example ?? '',
    tracePhase,
    labels: labelsFor(labels.deep),
    title: d.title,
    intro: d.intro,
    where: d.where,
    ...(d.insight ? { insight: d.insight } : {}),
  };
}

export function loadDeepDive(): Promise<PipelineView> {
  return loadPipeline('rag', 'Query');
}
