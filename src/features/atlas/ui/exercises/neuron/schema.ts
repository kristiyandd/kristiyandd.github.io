import { z } from 'astro/zod';

export const neuronData = z.object({
  /** The range of all three sliders: w₁, w₂ and b. */
  weights: z.object({ min: z.number(), max: z.number(), step: z.number().positive() }),
  initial: z.object({ w1: z.number(), w2: z.number(), b: z.number() }),
  initialGate: z.enum(['and', 'or', 'xor']),
  /** A gate is solved at 4/4 with a mean log loss below this. */
  maxLoss: z.number().positive(),
  text: z.object({
    gate: z.string(),
    gates: z.object({ and: z.string(), or: z.string(), xor: z.string() }),
    w1: z.string(),
    w2: z.string(),
    b: z.string(),
    correct: z.string(),
    loss: z.string(),
    solved: z.string(),
    /** "{n} of {total}". */
    solvedValue: z.string(),
    table: z.object({
      caption: z.string(),
      x1: z.string(),
      x2: z.string(),
      target: z.string(),
      z: z.string(),
      output: z.string(),
    }),
    plot: z.string(),
    xLabel: z.string(),
    yLabel: z.string(),
    legend: z.object({ zero: z.string(), one: z.string(), line: z.string() }),
    xor: z.string(),
    note: z.string(),
  }),
});

export type NeuronData = z.infer<typeof neuronData>;
