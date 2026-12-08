import { z } from 'astro/zod';

const range = z.object({
  min: z.number().positive(),
  max: z.number(),
  step: z.number().positive(),
  initial: z.number(),
});

export const samplingData = z
  .object({
    prompt: z.string(),
    words: z.array(z.string()).min(2),
    /** Toy logits, one per word. */
    logits: z.array(z.number()).min(2),
    temperature: range,
    topP: range,
    goal: z.object({ top: z.number().min(0).max(1), kept: z.int().min(1) }),
    text: z.object({
      prompt: z.string(),
      toy: z.string(),
      knob: z.string(),
      knobs: z.object({ temperature: z.string(), topP: z.string() }),
      temperature: z.string(),
      topP: z.string(),
      locked: z.string(),
      chart: z.string(),
      top: z.string(),
      kept: z.string(),
      entropy: z.string(),
      parts: z.object({ sharp: z.string(), cut: z.string() }),
      done: z.string(),
      open: z.string(),
    }),
  })
  .refine((d) => d.words.length === d.logits.length, { error: 'one logit per word' });

export type SamplingData = z.infer<typeof samplingData>;
