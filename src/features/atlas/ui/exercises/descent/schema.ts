import { z } from 'astro/zod';

const pair = z.tuple([z.number(), z.number()]);
const range = z.object({
  min: z.number().positive(),
  max: z.number(),
  step: z.number().positive(),
  initial: z.number(),
});

export const descentData = z.object({
  /** Curvature along θ₁ and θ₂ of L = ½(a·θ₁² + b·θ₂²). */
  curvature: z.tuple([z.number().positive(), z.number().positive()]),
  start: pair,
  budget: z.int().min(1),
  target: z.number().positive(),
  rate: range,
  /** The θ₁ and θ₂ ranges of the path chart. */
  view: z.object({ x: pair, y: pair }),
  /** The log₁₀ loss range of the loss chart. */
  logRange: pair,
  /** Loss levels drawn as contours. */
  levels: z.array(z.number().positive()).min(1),
  text: z.object({
    rate: z.string(),
    path: z.string(),
    curve: z.string(),
    theta1: z.string(),
    theta2: z.string(),
    stepAxis: z.string(),
    lossAxis: z.string(),
    final: z.string(),
    reached: z.string(),
    never: z.string(),
    factor: z.string(),
    outcome: z.object({ reached: z.string(), crawling: z.string(), diverging: z.string() }),
    zigzag: z.string(),
  }),
});

export type DescentData = z.infer<typeof descentData>;
