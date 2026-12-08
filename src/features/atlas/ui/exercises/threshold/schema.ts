import { z } from 'astro/zod';

const range = z.object({ min: z.number(), max: z.number(), step: z.number().positive(), initial: z.number() });
const cls = z.object({ count: z.int().min(1), mean: z.number(), spread: z.number().positive() });

export const thresholdData = z.object({
  seed: z.int(),
  negatives: cls,
  positives: cls,
  goal: z.object({ recall: z.number().min(0).max(1), precision: z.number().min(0).max(1) }),
  bins: z.int().min(2),
  threshold: range,
  text: z.object({
    threshold: z.string(),
    plot: z.string(),
    scoreAxis: z.string(),
    shareAxis: z.string(),
    legend: z.object({ negatives: z.string(), positives: z.string(), threshold: z.string() }),
    matrix: z.object({
      caption: z.string(),
      corner: z.string(),
      calledPositive: z.string(),
      calledNegative: z.string(),
      actualPositive: z.string(),
      actualNegative: z.string(),
    }),
    precision: z.string(),
    recall: z.string(),
    f1: z.string(),
    accuracy: z.string(),
    baseline: z.string(),
  }),
});

export type ThresholdData = z.infer<typeof thresholdData>;
