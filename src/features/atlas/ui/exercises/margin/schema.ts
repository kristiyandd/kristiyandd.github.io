import { z } from 'astro/zod';

const span = z.tuple([z.number(), z.number()]);
const logRange = z.object({ min: z.number(), max: z.number(), step: z.number().positive(), initial: z.number() });

export const marginData = z.object({
  seed: z.int(),
  train: z.int().min(10),
  validation: z.int().min(10),
  noise: z.number().min(0).max(0.5),
  wave: z.object({ amplitude: z.number(), frequency: z.number() }),
  box: z.object({ x: span, y: span }),
  target: z.number().min(0).max(1),
  /** The largest log₁₀ C that counts toward the goal. */
  maxLogC: z.number(),
  logC: logRange,
  logGamma: logRange,
  initialKernel: z.enum(['linear', 'rbf']),
  view: z.object({ columns: z.int().min(2), rows: z.int().min(2) }),
  text: z.object({
    kernel: z.string(),
    kernels: z.object({ linear: z.string(), rbf: z.string() }),
    c: z.string(),
    gamma: z.string(),
    train: z.string(),
    validation: z.string(),
    support: z.string(),
    width: z.string(),
    none: z.string(),
    plot: z.string(),
    xLabel: z.string(),
    yLabel: z.string(),
    legend: z.object({
      minus: z.string(),
      plus: z.string(),
      held: z.string(),
      support: z.string(),
      boundary: z.string(),
      margin: z.string(),
    }),
    note: z.string(),
  }),
});

export type MarginData = z.infer<typeof marginData>;
