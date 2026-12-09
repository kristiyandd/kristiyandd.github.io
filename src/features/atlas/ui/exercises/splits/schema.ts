import { z } from 'astro/zod';

const span = z.tuple([z.number(), z.number()]);

export const splitsData = z.object({
  seed: z.int(),
  houses: z.int().min(10),
  duplicates: z.int().min(0),
  future: z.int().min(10),
  streets: z.int().min(1),
  spread: z.object({ street: z.number().min(0), noise: z.number().positive() }),
  validation: z.number().min(0.05).max(0.5),
  search: z.object({ from: z.number().positive(), to: z.number().positive(), count: z.int().min(2) }),
  tolerance: z.number().positive(),
  testShare: z.object({
    min: z.number().min(0.05),
    max: z.number().max(0.5),
    step: z.number().positive(),
    initial: z.number(),
  }),
  initialDedupe: z.boolean(),
  initialSelect: z.enum(['validation', 'test']),
  view: z.object({ y: span }),
  text: z.object({
    testShare: z.string(),
    dedupe: z.string(),
    select: z.string(),
    selectors: z.object({ validation: z.string(), test: z.string() }),
    train: z.string(),
    validation: z.string(),
    reported: z.string(),
    future: z.string(),
    gap: z.string(),
    plot: z.string(),
    xLabel: z.string(),
    yLabel: z.string(),
    legend: z.object({ validation: z.string(), test: z.string(), future: z.string(), chosen: z.string() }),
    peeked: z.string(),
    note: z.string(),
  }),
});

export type SplitsData = z.infer<typeof splitsData>;
