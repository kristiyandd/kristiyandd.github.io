import { z } from 'astro/zod';

export const activationData = z.object({
  seed: z.int(),
  initSeed: z.int(),
  train: z.int().min(10),
  test: z.int().min(10),
  radii: z.tuple([z.number().positive(), z.number().positive()]),
  noise: z.number().positive(),
  sizes: z.array(z.int().min(1)).min(2),
  steps: z.int().min(1).max(2000),
  target: z.number().min(0).max(1),
  logRate: z.object({ min: z.number(), max: z.number(), step: z.number().positive(), initial: z.number() }),
  initialActivation: z.enum(['none', 'sigmoid', 'tanh', 'relu']),
  view: z.object({ half: z.number().positive(), cells: z.int().min(2).max(60) }),
  text: z.object({
    activation: z.string(),
    activations: z.object({ none: z.string(), sigmoid: z.string(), tanh: z.string(), relu: z.string() }),
    rate: z.string(),
    accuracy: z.string(),
    dead: z.string(),
    notRelu: z.string(),
    loss: z.string(),
    plot: z.string(),
    xLabel: z.string(),
    yLabel: z.string(),
    legend: z.object({ inner: z.string(), outer: z.string(), held: z.string() }),
    note: z.string(),
  }),
});

export type ActivationData = z.infer<typeof activationData>;
