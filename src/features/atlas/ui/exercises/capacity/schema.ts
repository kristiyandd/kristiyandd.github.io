import { z } from 'astro/zod';

const range = z.object({ min: z.number(), max: z.number(), step: z.number().positive(), initial: z.number() });
const legend = z.object({ train: z.string(), validation: z.string(), truth: z.string(), fit: z.string() });

export const capacityData = z.object({
  seed: z.int(),
  train: z.int().min(3),
  validation: z.int().min(3),
  noise: z.number().nonnegative(),
  degree: range,
  /** The fit chart's y range. */
  yRange: z.tuple([z.number(), z.number()]),
  /** The error chart's y range, in log10 of the MSE. */
  logRange: z.tuple([z.number(), z.number()]),
  text: z.object({
    degree: z.string(),
    train: z.string(),
    validation: z.string(),
    gap: z.string(),
    fitPlot: z.string(),
    errorPlot: z.string(),
    errorAxis: z.string(),
    degreeAxis: z.string(),
    tried: z.string(),
    legend,
  }),
});

export type CapacityData = z.infer<typeof capacityData>;
