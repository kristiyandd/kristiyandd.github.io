import { z } from 'astro/zod';

const pair = z.tuple([z.number(), z.number()]);

export const minibatchData = z
  .object({
    seed: z.int(),
    train: z.int().min(10),
    validation: z.int().min(10),
    centres: z.tuple([pair, pair]),
    spread: pair,
    epochs: z.int().min(1),
    checks: z.int().min(2),
    factor: z.number().min(1),
    batches: z.array(z.int().min(1)).min(2),
    initialBatch: z.int().min(1),
    /** The slider moves log₁₀ η. */
    rate: z.object({ min: z.number(), max: z.number(), step: z.number().positive(), initial: z.number() }),
    view: z.object({ y: pair }),
    text: z.object({
      batch: z.string(),
      rate: z.string(),
      perEpoch: z.string(),
      updates: z.string(),
      final: z.string(),
      target: z.string(),
      plot: z.string(),
      xLabel: z.string(),
      yLabel: z.string(),
      legend: z.object({ run: z.string(), target: z.string() }),
      note: z.string(),
    }),
  })
  .refine((d) => d.batches.includes(d.initialBatch), { error: 'the initial batch size is one of the buttons' });

export type MinibatchData = z.infer<typeof minibatchData>;
