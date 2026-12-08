import { file, glob } from 'astro/loaders';
import { defineCollection } from 'astro:content';
import { load } from 'js-yaml';
import { atlasCopy, atlasTopic } from '@shared/content/atlas';
import * as s from '@shared/content/schemas';

const BASE = './src/content';
/** Site-wide copy sits at the root; `me/` holds the owner's CV data, `lab/` the AI knowledge behind the AI Lab. */
const one = (pattern: string, dir = '') => glob({ pattern, base: `${BASE}/${dir}` });
const list = (path: string) => file(`${BASE}/${path}`);
/** A YAML list without ids: each entry is keyed by its place in the list, which keeps the file's order. */
const numbered = (path: string) =>
  file(`${BASE}/${path}`, {
    parser: (text) => (load(text) as Record<string, unknown>[]).map((row, i) => ({ ...row, id: String(i + 1) })),
  });

export const collections = {
  profile: defineCollection({ loader: one('profile.yaml', 'me'), schema: s.profile }),
  missions: defineCollection({ loader: one('missions/*.yaml', 'lab'), schema: s.mission }),
  atlas: defineCollection({ loader: one('atlas/*.yaml', 'lab'), schema: atlasTopic }),
  atlasCopy: defineCollection({ loader: one('atlas.yaml', 'lab'), schema: atlasCopy }),
  labels: defineCollection({ loader: one('labels.yaml'), schema: s.labels }),
  timeline: defineCollection({ loader: one('timeline.yaml', 'me'), schema: s.timeline }),
  ask: defineCollection({ loader: one('ask.yaml', 'me'), schema: s.ask }),
  sections: defineCollection({ loader: list('sections.yaml'), schema: s.section }),
  jobs: defineCollection({ loader: list('me/jobs.yaml'), schema: s.job }),
  projects: defineCollection({ loader: list('me/projects.yaml'), schema: s.project }),
  moreProjects: defineCollection({ loader: list('me/more-projects.yaml'), schema: s.moreProject }),
  skills: defineCollection({ loader: list('me/skills.yaml'), schema: s.skillArea }),
  pipelines: defineCollection({ loader: one('pipelines/*.yaml', 'lab'), schema: s.pipeline }),
  lessons: defineCollection({ loader: one('lessons/*.yaml', 'lab'), schema: s.lesson }),
  incidents: defineCollection({ loader: one('incidents/*.yaml', 'lab'), schema: s.incidentRound }),
  alternatives: defineCollection({ loader: one('alternatives/*.yaml', 'lab'), schema: s.alternatives }),
  checklists: defineCollection({ loader: one('checklists/*.yaml', 'lab'), schema: s.checklist }),
  searchPassages: defineCollection({ loader: list('me/search/extra-passages.yaml'), schema: s.searchPassage }),
  searchEvals: defineCollection({ loader: numbered('me/search/evals.yaml'), schema: s.searchEval }),
  searchHoldout: defineCollection({ loader: numbered('me/search/evals-holdout.yaml'), schema: s.searchEval }),
  searchConfig: defineCollection({ loader: one('search/config.yaml', 'me'), schema: s.searchConfig }),
};
