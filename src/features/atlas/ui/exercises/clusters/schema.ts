import { z } from 'astro/zod';

const pair = z.tuple([z.number(), z.number()]);

export const clustersData = z.object({
  seed: z.int(),
  k: z.int().min(2).max(8),
  blobs: z.array(z.object({ centre: pair, spread: pair, count: z.int().min(1) })).min(2),
  tol: z.number().positive(),
  maxIter: z.int().min(1),
  starts: z.int().min(1),
  within: z.number().positive(),
  initialInit: z.enum(['random', 'kmeans++']),
  view: z.object({ x: pair, y: pair }),
  text: z.object({
    init: z.string(),
    inits: z.object({ random: z.string(), plusPlus: z.string() }),
    assign: z.string(),
    update: z.string(),
    finish: z.string(),
    restart: z.string(),
    phase: z.object({ assign: z.string(), update: z.string(), done: z.string() }),
    start: z.string(),
    iteration: z.string(),
    inertia: z.string(),
    best: z.string(),
    plot: z.string(),
    history: z.string(),
    historyX: z.string(),
    tally: z.string(),
  }),
});

export type ClustersData = z.infer<typeof clustersData>;
