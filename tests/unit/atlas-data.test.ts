import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { load } from 'js-yaml';
import { describe, expect, it } from 'vitest';
import { EXERCISE_SCHEMAS } from '@features/atlas/ui/exercises/schemas';
import type { ExerciseId } from '@features/atlas/ui/types';

const DIR = join(import.meta.dirname, '..', '..', 'src', 'content', 'lab', 'atlas');

function dataOf(id: ExerciseId): Record<string, unknown> {
  const entry = load(readFileSync(join(DIR, `${id}.yaml`), 'utf8')) as { data: Record<string, unknown> };
  return entry.data;
}

describe('atlas exercise data', () => {
  it('every shipped exercise passes its schema', () => {
    const ids = readdirSync(DIR)
      .filter((f) => f.endsWith('.yaml'))
      .map((f) => basename(f, '.yaml') as ExerciseId);
    expect(ids).toHaveLength(Object.keys(EXERCISE_SCHEMAS).length);
    const failing = ids.filter((id) => !EXERCISE_SCHEMAS[id].safeParse(dataOf(id)).success);
    expect(failing).toEqual([]);
  });

  it('PCA cannot keep more components than there are features', () => {
    const pca = dataOf('pca');
    const keep = pca.keep as Record<string, number>;
    const tooMany = { ...pca, keep: { ...keep, max: (pca.features as unknown[]).length + 1 } };
    expect(EXERCISE_SCHEMAS.pca.safeParse(tooMany).success).toBe(false);
  });

  it('the initial mini-batch size is one of the buttons', () => {
    const minibatch = { ...dataOf('minibatch'), initialBatch: 7 };
    expect(EXERCISE_SCHEMAS.minibatch.safeParse(minibatch).success).toBe(false);
  });
});
