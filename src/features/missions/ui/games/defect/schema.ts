import { z } from 'astro/zod';

const text = z.string().min(1);
const count = z.int().positive();
const range = z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]).refine(([lo, hi]) => lo < hi);

/** The power-line grid, how defects and false alarms are drawn, the threshold slider and every label. */
export const defectData = z
  .object({
    seed: z.int().nonnegative(),
    line: z.object({ strings: count, discs: count, x0: z.number(), dx: z.number(), y0: z.number(), dy: z.number() }),
    defects: z.object({
      count,
      confidence: range,
      kinds: z.array(z.object({ id: z.enum(['crack', 'burn', 'shed']), label: text })).min(1),
    }),
    falseAlarms: z.object({ count: z.int().nonnegative(), confidence: range, label: text }),
    clouds: z.int().nonnegative(),
    threshold: z.object({
      min: z.number().min(0),
      max: z.number().max(1),
      step: z.number().positive(),
      start: z.number(),
    }),
    text: z.object({
      scene: text,
      disc: text,
      run: text,
      again: text,
      hintBefore: text,
      hintAfter: text,
      threshold: text,
      thresholdInput: text,
      you: text,
      model: text,
      f1: text,
    }),
  })
  .refine((d) => d.defects.count + d.falseAlarms.count <= d.line.strings * d.line.discs, {
    error: 'More detections than discs',
  })
  .refine((d) => d.falseAlarms.confidence[1] < d.defects.confidence[0], {
    error: 'False alarms must score below every defect, or no threshold reaches F1 = 1',
  });

export type DefectData = z.infer<typeof defectData>;
