import { z } from 'astro/zod';

export const leakageData = z.object({
  seed: z.int(),
  bias: z.number(),
  train: z.int().min(10),
  test: z.int().min(10),
  future: z.int().min(10),
  slip: z.number().min(0).max(1),
  features: z
    .array(z.object({ id: z.string(), label: z.string(), weight: z.number(), after: z.boolean().optional() }))
    .min(2),
  goal: z.object({ floor: z.number().min(0).max(1), gap: z.number().positive() }),
  text: z.object({
    features: z.string(),
    test: z.string(),
    future: z.string(),
    gap: z.string(),
    plot: z.string(),
    note: z.string(),
  }),
});

export type LeakageData = z.infer<typeof leakageData>;
