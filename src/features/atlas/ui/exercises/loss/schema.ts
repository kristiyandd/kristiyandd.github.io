import { z } from 'astro/zod';

const range = z.object({ min: z.number(), max: z.number(), step: z.number().positive(), initial: z.number() });

export const lossData = z.object({
  seed: z.int(),
  count: z.int().min(5),
  truth: z.object({ slope: z.number(), intercept: z.number() }),
  noise: z.number().positive(),
  xMin: z.number(),
  xMax: z.number(),
  outlierX: z.number(),
  goal: z.object({ minOffset: z.number().positive(), tolerance: z.number().positive() }),
  offset: range,
  delta: range,
  initialLoss: z.enum(['mse', 'mae', 'huber']),
  view: z.object({ y: z.tuple([z.number(), z.number()]) }),
  text: z.object({
    loss: z.string(),
    losses: z.object({ mse: z.string(), mae: z.string(), huber: z.string() }),
    offset: z.string(),
    delta: z.string(),
    slope: z.string(),
    slopeError: z.string(),
    intercept: z.string(),
    value: z.string(),
    plot: z.string(),
    legend: z.object({ fit: z.string(), truth: z.string() }),
    note: z.string(),
  }),
});

export type LossData = z.infer<typeof lossData>;
