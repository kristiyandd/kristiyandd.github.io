import { z } from 'astro/zod';

const range = z.object({ min: z.number(), max: z.number(), step: z.number().positive(), initial: z.number() });

export const rocData = z.object({
  seed: z.int(),
  count: z.int().min(2),
  goal: z.object({
    auc: z.number().min(0).max(1),
    maxFpr: z.number().min(0).max(1),
    minTpr: z.number().min(0).max(1),
  }),
  separation: range,
  threshold: range,
  bins: z.int().min(2),
  /** The score range of the distribution chart. */
  scoreRange: z.tuple([z.number(), z.number()]),
  text: z.object({
    separation: z.string(),
    threshold: z.string(),
    rocPlot: z.string(),
    scorePlot: z.string(),
    fprAxis: z.string(),
    tprAxis: z.string(),
    scoreAxis: z.string(),
    legend: z.object({
      curve: z.string(),
      chance: z.string(),
      point: z.string(),
      negatives: z.string(),
      positives: z.string(),
    }),
    auc: z.string(),
    population: z.string(),
    fpr: z.string(),
    tpr: z.string(),
  }),
});

export type RocData = z.infer<typeof rocData>;
