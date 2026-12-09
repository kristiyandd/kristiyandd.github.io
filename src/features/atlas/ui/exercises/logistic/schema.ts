import { z } from 'astro/zod';

const span = z.tuple([z.number(), z.number()]);
const group = z.object({ count: z.int().min(10), mean: z.number(), spread: z.number().positive() });

export const logisticData = z.object({
  seed: z.int(),
  negatives: group,
  positives: group,
  costs: z.object({ falsePositive: z.number().positive(), falseNegative: z.number().positive() }),
  /** How far above the lowest possible cost still counts, as a share of it. */
  tolerance: z.number().min(0).max(1),
  threshold: z.object({ min: z.number(), max: z.number(), step: z.number().positive(), initial: z.number() }),
  bins: z.int().min(5),
  view: z.object({ x: span, cost: span }),
  text: z.object({
    threshold: z.string(),
    cost: z.string(),
    lowest: z.string(),
    excess: z.string(),
    missed: z.string(),
    needless: z.string(),
    model: z.string(),
    xLabel: z.string(),
    pLabel: z.string(),
    modelLegend: z.object({ sigmoid: z.string(), healthy: z.string(), failing: z.string(), cut: z.string() }),
    curve: z.string(),
    thresholdAxis: z.string(),
    costAxis: z.string(),
    curveLegend: z.object({ cost: z.string(), band: z.string() }),
    note: z.string(),
  }),
});

export type LogisticData = z.infer<typeof logisticData>;
