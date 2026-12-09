import { z } from 'astro/zod';

const param = z.number();

export const backpropData = z.object({
  weights: z.object({
    w11: param,
    w12: param,
    w21: param,
    w22: param,
    b1: param,
    b2: param,
    v1: param,
    v2: param,
    c: param,
  }),
  input: z.tuple([z.number(), z.number()]),
  target: z.number(),
  goal: z.number().positive(),
  logH: z.object({ min: z.number(), max: z.number(), step: z.number().positive(), initial: z.number() }),
  /** Spacing of the sweep chart, finer than the slider. */
  sweepStep: z.number().positive(),
  text: z.object({
    pass: z.string(),
    passes: z.object({ forward: z.string(), backward: z.string() }),
    h: z.string(),
    worst: z.string(),
    loss: z.string(),
    table: z.object({
      caption: z.string(),
      param: z.string(),
      analytic: z.string(),
      numeric: z.string(),
      error: z.string(),
    }),
    diagram: z.string(),
    sweep: z.string(),
    hAxis: z.string(),
    errorAxis: z.string(),
    legend: z.object({ sweep: z.string(), goal: z.string(), now: z.string() }),
    zones: z.object({ truncation: z.string(), roundoff: z.string(), pass: z.string() }),
    note: z.string(),
  }),
});

export type BackpropData = z.infer<typeof backpropData>;
