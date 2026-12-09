import { z } from 'astro/zod';

const range = z.object({ min: z.int().min(1), max: z.int(), step: z.int().positive(), initial: z.int() });

export const treeData = z.object({
  seed: z.int(),
  train: z.int().min(10),
  validation: z.int().min(10),
  size: z.number().positive(),
  radius: z.number().positive(),
  flip: z.number().min(0).max(0.5),
  goal: z.object({ accuracy: z.number().min(0).max(1), gap: z.number().min(0).max(1) }),
  depth: range,
  minLeaf: range,
  view: z.object({ columns: z.int().min(2), rows: z.int().min(2) }),
  text: z.object({
    legend: z.object({ no: z.string(), yes: z.string(), held: z.string() }),
    plot: z.string(),
    xLabel: z.string(),
    yLabel: z.string(),
    depth: z.string(),
    minLeaf: z.string(),
    train: z.string(),
    validation: z.string(),
    gap: z.string(),
    leaves: z.string(),
    note: z.string(),
  }),
});

export type TreeData = z.infer<typeof treeData>;
