import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { load } from 'js-yaml';
import { describe, expect, it } from 'vitest';
import { seeded } from '@shared/lib/random';
import { alarmOf, binOf, draws, driftReport, histogram, psiTerms, scaled, type DriftSetup } from './drift';

const FILE = join(import.meta.dirname, '..', '..', '..', 'content', 'lab', 'atlas', 'drift.yaml');
const { data } = load(readFileSync(FILE, 'utf8')) as {
  data: DriftSetup & {
    seeds: { reference: number; live: number };
    count: number;
    reference: { mean: number; spread: number };
    mean: { initial: number };
    spread: { initial: number };
  };
};
const reference = scaled(draws(data.count, seeded(data.seeds.reference)), data.reference.mean, data.reference.spread);
const z = draws(data.count, seeded(data.seeds.live));
const at = (mean: number, spread: number) => driftReport(reference, scaled(z, mean, spread), data);

const bins = { min: 0, max: 10, count: 5 };

describe('histogram', () => {
  it('puts values outside the range into the outer bins and sums to 1', () => {
    expect(binOf(-3, bins)).toBe(0);
    expect(binOf(10, bins)).toBe(4);
    expect(binOf(4.5, bins)).toBe(2);
    const h = histogram([-1, 1, 3, 5, 7, 9, 99, 2], bins);
    expect(h).toEqual([2 / 8, 2 / 8, 1 / 8, 1 / 8, 2 / 8]);
    expect(h.reduce((s, v) => s + v, 0)).toBeCloseTo(1);
  });
});

describe('psiTerms', () => {
  it('is 0 for identical shares and positive in every bin that moved', () => {
    expect(psiTerms([0.5, 0.5], [0.5, 0.5], 1e-4)).toEqual([0, 0]);
    const terms = psiTerms([0.5, 0.3, 0.2], [0.2, 0.3, 0.5], 1e-4);
    expect(terms[0]).toBeGreaterThan(0);
    expect(terms[1]).toBe(0);
    expect(terms.reduce((s, v) => s + v, 0)).toBeCloseTo(2 * 0.3 * Math.log(2.5));
  });

  it('stays finite when a bin is empty, thanks to the floor', () => {
    expect(Number.isFinite(psiTerms([0.5, 0.5], [1, 0], 1e-4).reduce((s, v) => s + v, 0))).toBe(true);
  });
});

describe('alarmOf', () => {
  it('reads PSI against the two customary lines', () => {
    expect(alarmOf(0.05, 0.1, 0.25)).toBe('calm');
    expect(alarmOf(0.1, 0.1, 0.25)).toBe('watch');
    expect(alarmOf(0.25, 0.1, 0.25)).toBe('alert');
  });
});

describe('the shipped drift data', () => {
  it('is the same for the same seeds', () => {
    expect(draws(5, seeded(data.seeds.live))).toEqual(z.slice(0, 5));
  });

  it('starts calm, with a small PSI from sampling noise alone', () => {
    const r = at(data.mean.initial, data.spread.initial);
    expect(r.psi).toBeGreaterThan(0);
    expect(r.psi).toBeLessThan(data.watch);
    expect(r.crossed).toBe(false);
  });

  it('grows as the live mean moves away', () => {
    const psi = [50, 52, 54, 56, 58].map((m) => at(m, data.spread.initial).psi);
    psi.slice(1).forEach((v, i) => {
      expect(v).toBeGreaterThan(psi[i] ?? Infinity);
    });
  });

  it('crosses the alert line within the band at a reachable mean shift, either way', () => {
    expect(at(55, 10).crossed).toBe(false);
    expect(at(55.5, 10).crossed).toBe(true);
    expect(at(45, 10).crossed).toBe(true);
  });

  it('crosses it with a wider spread alone, the mean unchanged', () => {
    expect(at(50, 14.5).crossed).toBe(false);
    expect(at(50, 15).crossed).toBe(true);
  });

  it('does not count a shift far past the line as finding the crossing', () => {
    const r = at(60, 10);
    expect(r.alarm).toBe('alert');
    expect(r.crossed).toBe(false);
  });
});
