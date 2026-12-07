import { z } from 'astro/zod';

const score = z.number().min(0).max(1);

const searchDocument = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  vector: score,
  rerank: score,
});

/** Query, sample passages with their fixed vector and rerank scores, and the game's captions. */
export const searchData = z
  .object({
    query: z.string().min(1),
    answer: z.string().min(1),
    stopwords: z.array(z.string().min(1)),
    documents: z.array(searchDocument).min(4),
    labels: z.object({
      query: z.string(),
      keyword: z.string(),
      vector: z.string(),
      slider: z.string(),
      weight: z.string(),
      rerank: z.string(),
      results: z.string(),
      legend: z.string(),
    }),
  })
  .refine((d) => d.documents.some((doc) => doc.id === d.answer), { error: 'answer must name a document id' })
  .refine((d) => new Set(d.documents.map((doc) => doc.id)).size === d.documents.length, {
    error: 'document ids must be unique',
  });
