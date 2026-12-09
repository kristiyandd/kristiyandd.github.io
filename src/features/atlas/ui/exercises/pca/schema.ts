import { z } from 'astro/zod';

export const pcaData = z
  .object({
    seed: z.int(),
    train: z.int().min(10),
    validation: z.int().min(10),
    /** One entry per feature, each with one centre per class. */
    features: z.array(z.object({ centres: z.array(z.number()).length(3), spread: z.number().positive() })).min(2),
    target: z.number().min(0).max(1),
    /** The most components a winning setting may keep. */
    maxKeep: z.int().min(1),
    keep: z.object({ min: z.int().min(1), max: z.int(), step: z.int().positive(), initial: z.int() }),
    initialStandardise: z.boolean(),
    text: z.object({
      standardise: z.string(),
      keep: z.string(),
      accuracy: z.string(),
      kept: z.string(),
      first: z.string(),
      plot: z.string(),
      xLabel: z.string(),
      yLabel: z.string(),
      bars: z.string(),
      barsX: z.string(),
      barsY: z.string(),
      legend: z.object({
        classes: z.tuple([z.string(), z.string(), z.string()]),
        held: z.string(),
        centroid: z.string(),
        kept: z.string(),
        dropped: z.string(),
      }),
      note: z.string(),
    }),
  })
  .refine((d) => d.keep.max <= d.features.length && d.maxKeep <= d.features.length, {
    error: 'cannot keep more components than there are features',
  });

export type PcaData = z.infer<typeof pcaData>;
