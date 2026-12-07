import { z } from 'astro/zod';

const fact = z.object({ key: z.string().min(1), value: z.string().min(1) });

const goodSentence = z.object({ text: z.string().min(1) }).strict();

const badSentence = z.object({
  text: z.string().min(1),
  bad: z.enum(['validator', 'reviewer']),
  why: z.string().min(1),
  fix: z.string().min(1),
});

/** Fact pack, the writer's draft with its planted errors and repairs, the known figures and the game's captions. */
export const gateData = z.object({
  facts: z.array(fact).min(1),
  known: z.array(z.string().regex(/^\S+$/)),
  draft: z
    .array(z.union([badSentence, goodSentence]))
    .min(1)
    .refine((d) => d.some((s) => 'bad' in s), { error: 'the draft needs at least one bad sentence' }),
  labels: z.object({
    facts: z.string(),
    draft: z.string(),
    check: z.string(),
    repair: z.string(),
    gate: z.string(),
    waiting: z.string(),
    repaired: z.string(),
    blocked: z.string(),
    passed: z.string(),
    passedNote: z.string(),
    validator: z.string(),
    reviewer: z.string(),
    validatorLine: z.string().includes('{figures}'),
    reviewerLine: z.string().includes('{why}'),
    caughtIt: z.string(),
    missedIt: z.string(),
    falseAlarm: z.string(),
    rewritten: z.string(),
    score: z.string().includes('{caught}'),
    alarmOne: z.string(),
    alarmMany: z.string(),
  }),
});
