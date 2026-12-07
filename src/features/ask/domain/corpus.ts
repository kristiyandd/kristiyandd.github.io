import { passageSentences, tokenize } from './text';

export interface Passage {
  readonly source: string;
  readonly text: string;
  readonly topic: number;
}

export interface Topics {
  readonly list: readonly { name: string; words: readonly string[] }[];
  /** Name of the topic given to a passage that matches no topic words. */
  readonly fallback: string;
}

export interface CorpusInput {
  readonly jobs: readonly { company: string; items: readonly { title?: string | undefined; text: string }[] }[];
  readonly projects: readonly { name: string; summary: string; highlight: string }[];
  readonly moreProjects: readonly { name: string; summary: string }[];
  readonly skillRows: readonly { name: string; text: string }[];
  readonly extra: readonly { source: string; text: string }[];
  readonly topics: Topics;
}

type Raw = readonly [source: string, text: string];

export function topicOf(text: string, topics: Topics): number {
  const fallback = topics.list.findIndex((t) => t.name === topics.fallback);
  if (fallback < 0) {
    throw new Error(`Fallback topic "${topics.fallback}" is not in the topic list`);
  }
  const words = tokenize(text);
  let best = fallback;
  let bestScore = 0;
  topics.list.forEach((topic, index) => {
    const keys = new Set(topic.words);
    const score = words.filter((w) => keys.has(w)).length;
    if (score > bestScore) {
      bestScore = score;
      best = index;
    }
  });
  return best;
}

export function buildPassages(input: CorpusInput): Passage[] {
  const raw: Raw[] = [
    ...input.jobs.flatMap((job) =>
      job.items.map((item): Raw => [item.title ? `${item.title}, ${job.company}` : job.company, item.text]),
    ),
    ...input.projects.flatMap((p) => passageSentences(`${p.summary} ${p.highlight}`).map((s): Raw => [p.name, s])),
    ...input.moreProjects.map((p): Raw => [p.name, p.summary]),
    ...input.skillRows.map((row): Raw => [`Skills, ${row.name}`, row.text]),
    ...input.extra.map((e): Raw => [e.source, e.text]),
  ];
  return raw.map(([source, text]) => ({ source, text, topic: topicOf(`${source} ${text}`, input.topics) }));
}
