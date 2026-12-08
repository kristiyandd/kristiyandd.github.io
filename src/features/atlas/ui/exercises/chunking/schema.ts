import { z } from 'astro/zod';

const range = z.object({ min: z.int(), max: z.int(), step: z.int().positive(), initial: z.int() });

export const chunkingData = z.object({
  /** The site's search returns at most 3 hits. */
  k: z.int().min(1).max(3),
  target: z.object({
    recall: z.number().min(0).max(1),
    duplication: z.number().min(0).max(1),
    context: z.number().positive(),
  }),
  size: range,
  overlap: range,
  /** Verbatim CV passages, grouped under the name of the project they belong to. */
  sections: z.array(z.object({ name: z.string(), parts: z.array(z.string()).min(1) })).min(1),
  questions: z.array(z.object({ ask: z.string(), answer: z.string() })).min(1),
  /** The synonyms and common words of the site's CV search, copied from me/search/config.yaml. */
  search: z.object({ synonyms: z.record(z.string(), z.string()), stopwords: z.array(z.string()) }),
  text: z.object({
    size: z.string(),
    overlap: z.string(),
    recall: z.string(),
    duplication: z.string(),
    chunks: z.string(),
    context: z.string(),
    found: z.string(),
    missed: z.string(),
    plot: z.string(),
    words: z.string(),
    note: z.string(),
  }),
});

export type ChunkingData = z.infer<typeof chunkingData>;
