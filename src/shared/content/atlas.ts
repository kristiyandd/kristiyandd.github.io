import { z } from 'astro/zod';

const text = z.string().trim().min(1);

/** One exercise of the ML Atlas: the idea, the practice with its sources, and a goal the visitor can reach. */
export const atlasTopic = z.object({
  order: z.int().min(1),
  /** Id of a theme listed in the atlas copy. */
  theme: text,
  title: text,
  blurb: text,
  idea: text,
  practice: z.array(z.object({ text, source: text, url: z.url() })).min(1),
  mistake: text,
  measure: text,
  /** Only where the CV supports it. */
  used: text.optional(),
  /** May mark emphasis with **double asterisks**. */
  goal: text,
  win: text,
  /** Exercise-specific data, validated by the exercise's own schema in features/atlas. */
  data: z.unknown(),
});

export const atlasCopy = z.object({
  kicker: text,
  title: text,
  intro: text,
  description: text,
  /** The teaser on the AI Lab page that leads here. */
  teaser: z.object({ title: text, text, button: text }),
  themes: z.array(z.object({ id: text, name: text })).min(1),
  labels: z.object({
    idea: text,
    practice: text,
    mistake: text,
    measure: text,
    used: text,
    goal: text,
    done: text,
    pick: text,
    /** "{done} of {n} goals reached". */
    progress: text,
    reached: text,
    back: text,
  }),
});

export type AtlasTopic = z.infer<typeof atlasTopic>;
export type AtlasCopy = z.infer<typeof atlasCopy>;
