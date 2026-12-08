import { z } from 'astro/zod';

const span = z.tuple([z.number(), z.number()]);

export const neighboursData = z.object({
  seed: z.int(),
  train: z.int().min(10),
  test: z.int().min(10),
  signal: z.object({ low: z.number(), high: z.number(), spread: z.number().positive() }),
  wide: z.object({ min: z.number(), max: z.number() }),
  target: z.number().min(0).max(1),
  k: z.object({ min: z.int().min(1), max: z.int(), step: z.int().positive(), initial: z.int() }),
  initialScaler: z.enum(['none', 'standard', 'minmax']),
  view: z.object({ x: span, y: span, yUnit: z.number().positive(), columns: z.int().min(2), rows: z.int().min(2) }),
  text: z.object({
    k: z.string(),
    scaler: z.string(),
    scalers: z.object({ none: z.string(), standard: z.string(), minmax: z.string() }),
    accuracy: z.string(),
    share: z.string(),
    plot: z.string(),
    xLabel: z.string(),
    yLabel: z.string(),
    legend: z.object({ no: z.string(), yes: z.string(), held: z.string() }),
    note: z.string(),
  }),
});

export type NeighboursData = z.infer<typeof neighboursData>;
