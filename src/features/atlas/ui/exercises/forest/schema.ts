import { z } from 'astro/zod';

const range = z.object({ min: z.int().min(1), max: z.int(), step: z.int().positive(), initial: z.int() });

export const forestData = z.object({
  seed: z.int(),
  train: z.int().min(10),
  test: z.int().min(10),
  size: z.number().positive(),
  radius: z.number().positive(),
  flip: z.number().min(0).max(0.5),
  /** Features that carry no class information, on top of the two that do. */
  extra: z.int().min(0),
  /** The forest is regrown from `reseeds` seeds in a row, starting at `firstSeed`. */
  firstSeed: z.int(),
  reseeds: z.int().min(2),
  goal: z.object({ margin: z.number().min(0).max(1), spread: z.number().min(0).max(1) }),
  trees: range,
  maxFeatures: range,
  view: z.object({ columns: z.int().min(2), rows: z.int().min(2), accuracy: z.tuple([z.number(), z.number()]) }),
  text: z.object({
    trees: z.string(),
    maxFeatures: z.string(),
    mean: z.string(),
    spread: z.string(),
    single: z.string(),
    oob: z.string(),
    plot: z.string(),
    xLabel: z.string(),
    yLabel: z.string(),
    legend: z.object({ no: z.string(), yes: z.string() }),
    curve: z.string(),
    treesAxis: z.string(),
    accuracyAxis: z.string(),
    curveLegend: z.object({ forest: z.string(), single: z.string(), target: z.string() }),
    note: z.string(),
  }),
});

export type ForestData = z.infer<typeof forestData>;
