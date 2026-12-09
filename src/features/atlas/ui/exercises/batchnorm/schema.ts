import { z } from 'astro/zod';

const range = z.object({ min: z.number(), max: z.number(), step: z.number().positive(), initial: z.number() });

export const batchnormData = z.object({
  seed: z.int(),
  mean: z.number().positive(),
  sd: z.number().positive(),
  input: z.number(),
  eps: z.number().positive(),
  tolerance: z.number().positive(),
  evalBatches: z.int().min(2),
  batch: range,
  momentum: range,
  burst: z.int().min(2),
  view: z.object({ mean: z.tuple([z.number(), z.number()]), output: z.tuple([z.number(), z.number()]) }),
  text: z.object({
    batch: z.string(),
    momentum: z.string(),
    mode: z.string(),
    modes: z.object({ train: z.string(), eval: z.string() }),
    step: z.string(),
    burst: z.string(),
    reset: z.string(),
    batchMean: z.string(),
    batchVar: z.string(),
    runningMean: z.string(),
    runningVar: z.string(),
    trainOut: z.string(),
    evalOut: z.string(),
    none: z.string(),
    meanChart: z.string(),
    outputChart: z.string(),
    stepAxis: z.string(),
    meanAxis: z.string(),
    outputAxis: z.string(),
    legend: z.object({ running: z.string(), band: z.string(), train: z.string(), eval: z.string() }),
    status: z.object({ warming: z.string(), converged: z.string(), steady: z.string(), reached: z.string() }),
    note: z.string(),
  }),
});

export type BatchnormData = z.infer<typeof batchnormData>;
