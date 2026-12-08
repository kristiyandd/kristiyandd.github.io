import { z } from 'astro/zod';

const range = z.object({ min: z.number(), max: z.number(), step: z.number().positive(), initial: z.number() });
const share = z.number().positive();

export const driftData = z.object({
  seeds: z.object({ reference: z.int(), live: z.int() }),
  count: z.int().min(10),
  reference: z.object({ mean: z.number(), spread: z.number().positive() }),
  bins: z.object({ min: z.number(), max: z.number(), count: z.int().min(2) }),
  floor: share,
  watch: share,
  alert: share,
  band: share,
  yMax: share,
  mean: range,
  spread: range,
  text: z.object({
    mean: z.string(),
    spread: z.string(),
    psi: z.string(),
    alarm: z.string(),
    alarms: z.object({ calm: z.string(), watch: z.string(), alert: z.string() }),
    histogram: z.string(),
    terms: z.string(),
    gauge: z.string(),
    share: z.string(),
    feature: z.string(),
    contribution: z.string(),
    legend: z.object({ reference: z.string(), live: z.string() }),
    noise: z.string(),
  }),
});

export type DriftData = z.infer<typeof driftData>;
