export interface DetailSources {
  /** Pipelines keyed by id ("rag", "agents", …). */
  readonly pipelines: ReadonlyMap<
    string,
    { stages: readonly { name: string; hard: string; did?: string | undefined }[] }
  >;
  /** Incident rounds in order; references are 1-based ("2.1" is round 2, item 1). */
  readonly rounds: readonly {
    items: readonly { symptom: string; parts: readonly { title: string; points: readonly string[] }[] }[];
  }[];
}

export interface DetailLabels {
  readonly hard: string;
  readonly did: string;
  readonly problem: string;
}

export interface Detail {
  readonly title: string;
  readonly text: string;
}

function incidentDetail(ref: string, sources: DetailSources, labels: DetailLabels): Detail[] {
  const [round, item] = ref.slice('inc/'.length).split('.').map(Number);
  const incident = sources.rounds[(round ?? 0) - 1]?.items[(item ?? 0) - 1];
  const first = incident?.parts[0];
  if (!incident || !first) {
    throw new Error(`Unknown incident reference "${ref}"`);
  }
  return [
    { title: labels.problem, text: incident.symptom },
    { title: first.title, text: first.points.join(' ') },
  ];
}

function stageDetail(ref: string, sources: DetailSources, labels: DetailLabels): Detail[] {
  const [pipeline = '', name = ''] = ref.split('/');
  const stage = sources.pipelines.get(pipeline)?.stages.find((s) => s.name === name);
  if (!stage) {
    throw new Error(`Unknown stage reference "${ref}"`);
  }
  return [{ title: labels.hard, text: stage.hard }, ...(stage.did ? [{ title: labels.did, text: stage.did }] : [])];
}

/**
 * Explains one lesson step from the pipeline stage or incident it references ("rag/Retrieve", "inc/2.1").
 * Throws on a reference that points nowhere, so a broken link fails the build instead of rendering empty.
 */
export function resolveDetail(ref: string, sources: DetailSources, labels: DetailLabels): Detail[] {
  return ref.startsWith('inc/') ? incidentDetail(ref, sources, labels) : stageDetail(ref, sources, labels);
}
