import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { z } from 'astro/zod';
import { load } from 'js-yaml';
import { buildPassages, type Passage } from '@features/ask/domain/corpus';
import { createPlanner, type Planner } from '@features/ask/domain/run';
import { createSearchIndex, type SearchConfig } from '@features/ask/domain/search';
import * as schemas from '@shared/content/schemas';

const ROOT = join(import.meta.dirname, '..', '..', 'src', 'content');

function list<S extends z.ZodType>(schema: S, path: string): z.infer<S>[] {
  const rows = load(readFileSync(join(ROOT, path), 'utf8')) as unknown[];
  return rows
    .map((row) => schema.parse(row))
    .sort((a, b) => (a as { order: number }).order - (b as { order: number }).order);
}

/** The passages and search settings the site builds, read straight from the content files. */
/** The planner a visitor's question goes through, built from the same content as the page. */
export function realPlanner(): Planner {
  const { passages, search } = realCorpus();
  const ask = schemas.ask.parse(load(readFileSync(join(ROOT, 'me/ask.yaml'), 'utf8')));
  return createPlanner(createSearchIndex(passages, search), ask.routes, { ...ask.messages, status: ask.status });
}

export function realCorpus(): { readonly passages: readonly Passage[]; readonly search: SearchConfig } {
  const config = schemas.searchConfig.parse(load(readFileSync(join(ROOT, 'me/search/config.yaml'), 'utf8')));
  const passages = buildPassages({
    jobs: list(schemas.job, 'me/jobs.yaml'),
    projects: list(schemas.project, 'me/projects.yaml'),
    moreProjects: list(schemas.moreProject, 'me/more-projects.yaml'),
    skillRows: list(schemas.skillArea, 'me/skills.yaml').flatMap((s) => s.rows),
    extra: list(schemas.searchPassage, 'me/search/extra-passages.yaml'),
    topics: { list: config.topics, fallback: config.fallbackTopic },
  });
  return { passages, search: { synonyms: config.synonyms, stopwords: config.stopwords } };
}
