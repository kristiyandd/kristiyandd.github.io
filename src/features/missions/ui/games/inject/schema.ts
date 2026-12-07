import { z } from 'astro/zod';

const text = z.string().min(1);

function compiles(pattern: string): boolean {
  try {
    return new RegExp(pattern, 'i').source.length > 0;
  } catch (_err) {
    return false;
  }
}

const pattern = text.refine(compiles, { error: 'Invalid regular expression' });

/** Defence layers, the attacks they stop, the latency budget and the visitor's own attack probe. */
export const injectData = z
  .object({
    budget: z.number().positive(),
    layers: z.array(z.object({ id: text, name: text, ms: z.number().nonnegative(), note: text })).min(1),
    attacks: z.array(z.object({ kind: text, text, by: z.array(text).min(1) })).min(1),
    probe: z.object({
      threshold: z.number().min(0).max(1),
      cap: z.number().min(0).max(1),
      rules: z.array(pattern).min(1),
      classifier: z.array(z.object({ pattern, weight: z.number().positive() })).min(1),
    }),
    text: z.object({
      latency: text,
      blocked: text,
      budget: text,
      unit: text,
      stopped: text,
      through: text,
      tryTitle: text,
      attackLabel: text,
      placeholder: text,
      test: text,
      rules: text,
      match: text,
      noMatch: text,
      classifier: text,
      classifierBlocked: text,
      classifierPassed: text,
      why: text,
    }),
  })
  .refine((d) => d.attacks.every((a) => a.by.every((id) => d.layers.some((l) => l.id === id))), {
    error: 'Every attack must name existing layers',
  });

export type InjectData = z.infer<typeof injectData>;
