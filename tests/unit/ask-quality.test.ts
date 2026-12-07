import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { load } from 'js-yaml';
import { describe, expect, it } from 'vitest';
import { evaluate, visitorPath } from '@features/ask/domain/evaluate';
import * as schemas from '@shared/content/schemas';
import { realCorpus, realPlanner } from './realCorpus';

const SEARCH = join(import.meta.dirname, '..', '..', 'src', 'content', 'me', 'search');
const read = (file: string) => schemas.searchEvals.parse(load(readFileSync(join(SEARCH, file), 'utf8')));
const cases = read('evals.yaml');
const holdout = read('evals-holdout.yaml');
const { passages } = realCorpus();

describe('Ask search quality on the question set', () => {
  it('lists only passage sources that exist in the CV', () => {
    const sources = new Set(passages.map((p) => p.source));
    expect([...cases, ...holdout].flatMap((c) => c.accept.filter((a) => !sources.has(a)))).toEqual([]);
  });

  /**
   * Floors at the levels measured after the last change, on the path a visitor's question takes (guard, planner,
   * search); a change may only keep or raise them.
   */
  it('does not fall below the measured level on either question set', () => {
    const asked = visitorPath(realPlanner());
    const first = evaluate(asked, cases);
    const second = evaluate(asked, holdout);
    expect(first.hitAt1).toBeGreaterThanOrEqual(32 / 34);
    expect(first.hitAtTop).toBe(1);
    expect(second.hitAt1).toBeGreaterThanOrEqual(33 / 34);
    expect(second.hitAtTop).toBe(1);
  });
});
