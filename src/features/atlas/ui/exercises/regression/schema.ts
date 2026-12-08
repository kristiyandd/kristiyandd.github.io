import { z } from 'astro/zod';

const range = z.object({ min: z.number(), max: z.number(), step: z.number().positive(), initial: z.number() });
const line = z.object({ slope: z.number(), intercept: z.number() });

export const regressionData = z.object({
  seed: z.int(),
  count: z.int().min(3),
  truth: line,
  noise: z.number().nonnegative(),
  xMin: z.number(),
  xMax: z.number(),
  yMax: z.number(),
  outlier: z.tuple([z.number(), z.number()]),
  tolerance: z.number().positive(),
  slope: range,
  intercept: range,
  text: z.object({
    slope: z.string(),
    intercept: z.string(),
    outlier: z.string(),
    yours: z.string(),
    best: z.string(),
    r2: z.string(),
    reveal: z.string(),
    plot: z.string(),
    legend: z.object({ yours: z.string(), squares: z.string(), absolute: z.string() }),
    shift: z.string(),
  }),
});

export type RegressionData = z.infer<typeof regressionData>;
