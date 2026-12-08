import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { load } from 'js-yaml';
import { describe, expect, it } from 'vitest';
import { measure } from './measure';
import { chunkingData } from './schema';

const CONTENT = join(import.meta.dirname, '..', '..', '..', '..', '..', 'content');
const read = (...path: string[]): unknown => load(readFileSync(join(CONTENT, ...path), 'utf8'));
const data = chunkingData.parse((read('lab', 'atlas', 'chunking.yaml') as { data: unknown }).data);

function stringsOf(value: unknown): string[] {
  if (typeof value === 'string') {
    return [value];
  }
  if (Array.isArray(value)) {
    return value.flatMap(stringsOf);
  }
  return value !== null && typeof value === 'object' ? Object.values(value).flatMap(stringsOf) : [];
}

const sizes = (from: number, to: number): number[] =>
  Array.from({ length: (to - from) / data.size.step + 1 }, (_, i) => from + i * data.size.step);

describe('the shipped chunking data', () => {
  it('is CV text word for word', () => {
    const cv = ['projects.yaml', 'jobs.yaml', 'more-projects.yaml'].flatMap((f) => stringsOf(read('me', f)));
    for (const part of data.sections.flatMap((s) => s.parts)) {
      expect(cv.some((s) => s.includes(part))).toBe(true);
    }
  });

  it('uses the synonyms and common words of the site search', () => {
    const config = read('me', 'search', 'config.yaml') as { synonyms: unknown; stopwords: unknown };
    expect(data.search.synonyms).toEqual(config.synonyms);
    expect(data.search.stopwords).toEqual(config.stopwords);
  });

  it('has every answer once in the text', () => {
    const m = measure(data, data.size.initial, 0);
    expect(m.spans.every((s) => s !== null)).toBe(true);
    expect(data.questions).toHaveLength(12);
  });
});

describe('the chunking goal', () => {
  it('is not met at the initial settings', () => {
    const m = measure(data, data.size.initial, data.overlap.initial);
    expect(m.report.recall).toBeLessThan(data.target.recall);
    expect(m.won).toBe(false);
  });

  it('is met with 30-word chunks and 5 words of overlap', () => {
    const m = measure(data, 30, 5);
    expect(m.report.recall).toBe(1);
    expect(m.won).toBe(true);
  });

  it('is missed by every size of 15 words or less, whatever the overlap', () => {
    for (const size of sizes(data.size.min, 15)) {
      for (let overlap = 0; overlap <= size / 2; overlap += data.overlap.step) {
        expect(measure(data, size, overlap).report.recall).toBeLessThan(1);
      }
    }
  });

  it('is missed without overlap at every size within the word budget', () => {
    for (const size of sizes(data.size.min, 40)) {
      expect(measure(data, size, 0).won).toBe(false);
    }
  });

  it('is missed by large chunks, which find every answer but send too many words', () => {
    for (const size of sizes(50, data.size.max)) {
      expect(measure(data, size, 0).report.context).toBeGreaterThan(data.target.context);
    }
    const huge = measure(data, data.size.max, 0);
    expect(huge.report.recall).toBe(1);
    expect(huge.won).toBe(false);
  });

  it('is missed when overlap duplicates too much text', () => {
    const m = measure(data, 30, 15);
    expect(m.report.recall).toBe(1);
    expect(m.report.duplication).toBeGreaterThan(data.target.duplication);
    expect(m.won).toBe(false);
  });
});
