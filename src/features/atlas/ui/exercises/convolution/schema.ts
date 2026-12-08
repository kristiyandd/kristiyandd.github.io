import { z } from 'astro/zod';

const span = z.tuple([z.int().nonnegative(), z.int().nonnegative()]);
const kernel = z.array(z.array(z.number()).length(3)).length(3);

export const convolutionData = z.object({
  image: z.object({
    size: z.int().min(5),
    rod: span,
    discs: z.array(z.int().nonnegative()).min(1),
    discHeight: z.int().min(1),
    discSpan: span,
    background: z.number().min(0).max(1),
    body: z.number().min(0).max(1),
  }),
  goal: z.object({
    threshold: z.number().positive(),
    minFound: z.number().min(0).max(1),
    maxFalse: z.number().min(0).max(1),
  }),
  initial: kernel,
  /** The weights each kernel cell offers. */
  weights: z.array(z.number()).min(2),
  presets: z.array(z.object({ name: z.string(), kernel })).min(1),
  text: z.object({
    kernel: z.string(),
    weight: z.string(),
    presets: z.string(),
    image: z.string(),
    output: z.string(),
    match: z.string(),
    imageLabel: z.string(),
    outputLabel: z.string(),
    matchLabel: z.string(),
    found: z.string(),
    falseAlarms: z.string(),
    sum: z.string(),
    size: z.string(),
    legend: z.object({ hit: z.string(), missed: z.string(), wrong: z.string() }),
    note: z.string(),
  }),
});

export type ConvolutionData = z.infer<typeof convolutionData>;
