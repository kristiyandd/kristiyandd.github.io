import { describe, expect, it } from 'vitest';
import { seeded } from '@shared/lib/random';
import {
  centroids,
  eigen,
  fitPca,
  fitScaling,
  nearest,
  pcaData,
  pcaReport,
  project,
  scaled,
  type PcaSpec,
  type Sample,
} from './pca';

/** The numbers shipped in src/content/lab/atlas/pca.yaml. */
const shipped: PcaSpec = {
  train: 120,
  validation: 90,
  features: [
    { centres: [10, 12, 11], spread: 1 },
    { centres: [3, 4, 4.8], spread: 0.5 },
    { centres: [40, 36.4, 43.6], spread: 2 },
    { centres: [2000, 2000, 2000], spread: 400 },
  ],
};
const sets = pcaData(shipped, seeded(3));
const GOAL = { target: 0.9, maxKeep: 2 };
const KEEPS = [1, 2, 3, 4];

describe('eigen', () => {
  it('finds the eigenpairs of a symmetric matrix, largest first', () => {
    const [a, b] = eigen([
      [2, 1],
      [1, 2],
    ]);
    expect(a?.variance).toBeCloseTo(3);
    expect(b?.variance).toBeCloseTo(1);
    expect(a?.direction[0]).toBeCloseTo(Math.SQRT1_2);
    expect(a?.direction[1]).toBeCloseTo(Math.SQRT1_2);
  });

  it('turns every direction so its largest entry is positive', () => {
    const [a, b] = eigen([
      [1, -1],
      [-1, 3],
    ]);
    expect(a?.direction[0]).toBeCloseTo(-Math.sin(Math.PI / 8));
    expect(a?.direction[1]).toBeCloseTo(Math.cos(Math.PI / 8));
    expect(b?.direction[0]).toBeCloseTo(Math.cos(Math.PI / 8));
    expect(b?.direction[1]).toBeCloseTo(Math.sin(Math.PI / 8));
  });

  it('flips a direction whose rotations leave its largest entry negative', () => {
    const m = [
      [4, 3, 2],
      [3, 3, 2],
      [2, 2, 1],
    ];
    for (const { variance, direction } of eigen(m)) {
      const top = direction.reduce((best, x) => (Math.abs(x) > Math.abs(best) ? x : best), 0);
      expect(top).toBeGreaterThan(0);
      m.forEach((row, i) => {
        const mv = row.reduce((sum, v, j) => sum + v * (direction[j] ?? 0), 0);
        expect(mv).toBeCloseTo(variance * (direction[i] ?? 0), 9);
      });
    }
  });

  it('returns orthonormal directions for a 4 × 4 covariance', () => {
    const { components } = fitPca(sets.train, true);
    for (const c of components) {
      for (const d of components) {
        const dot = c.direction.reduce((s, v, j) => s + v * (d.direction[j] ?? 0), 0);
        expect(dot).toBeCloseTo(c === d ? 1 : 0, 9);
      }
    }
  });
});

describe('fitScaling and project', () => {
  const tiny: Sample[] = [
    { x: [0, 10], label: 0 },
    { x: [2, 30], label: 1 },
  ];

  it('centres always and divides by the population standard deviation only when standardising', () => {
    expect(scaled(fitScaling(tiny, true), [0, 10])).toEqual([-1, -1]);
    expect(scaled(fitScaling(tiny, false), [0, 10])).toEqual([-1, -10]);
  });

  it('divides a constant feature by 1 instead of its zero standard deviation', () => {
    const flat: Sample[] = [
      { x: [5, 0], label: 0 },
      { x: [5, 2], label: 1 },
    ];
    expect(fitScaling(flat, true)).toEqual({ shift: [5, 1], scale: [1, 1] });
  });

  it('fits nothing on an empty training set', () => {
    expect(fitScaling([], true)).toEqual({ shift: [], scale: [] });
    expect(fitPca([], true)).toMatchObject({ components: [], ratios: [] });
  });

  it('keeps the first `keep` coordinates', () => {
    const fit = fitPca(sets.train, true);
    expect(project(fit, sets.train[0]?.x ?? [], 2)).toHaveLength(2);
  });

  it('classifies by the nearest centroid', () => {
    const points = [
      { label: 0, at: [0, 0] },
      { label: 1, at: [4, 0] },
    ];
    expect(nearest(points, [1, 1])).toBe(0);
    expect(nearest(points, [3, -1])).toBe(1);
    expect(nearest([], [3, -1])).toBe(0);
  });
});

describe('the shipped dataset', () => {
  it('is the same for the same seed', () => {
    expect(pcaData(shipped, seeded(3))).toEqual(sets);
  });

  it('gives the explained-variance ratios that sum to 1, with PC1 all but the whole when unscaled', () => {
    const raw = fitPca(sets.train, false).ratios;
    const standard = fitPca(sets.train, true).ratios;
    expect(raw.reduce((s, r) => s + r, 0)).toBeCloseTo(1);
    expect(standard.reduce((s, r) => s + r, 0)).toBeCloseTo(1);
    expect(raw[0]).toBeGreaterThan(0.999);
    expect(standard[0]).toBeLessThan(0.4);
  });

  it('does not meet the goal at the initial setting, unscaled with all 4 components, nor after standardising alone', () => {
    expect(pcaReport(sets, { standardise: false, keep: 4 }, GOAL).reached).toBe(false);
    const all = pcaReport(sets, { standardise: true, keep: 4 }, GOAL);
    expect(all.accuracy).toBeGreaterThanOrEqual(0.9);
    expect(all.reached).toBe(false);
  });

  it('stays near chance without standardising, however many components are kept', () => {
    for (const keep of KEEPS) {
      expect(pcaReport(sets, { standardise: false, keep }, GOAL).accuracy).toBeLessThan(0.45);
    }
  });

  it('meets the goal with standardising and 2 components', () => {
    const r = pcaReport(sets, { standardise: true, keep: 2 }, GOAL);
    expect(r.reached).toBe(true);
    expect(r.accuracy).toBeCloseTo(0.9667, 3);
    expect(r.kept).toBeGreaterThan(0.6);
  });

  it('misses the goal with 1 standardised component, which cannot hold three classes apart', () => {
    expect(pcaReport(sets, { standardise: true, keep: 1 }, GOAL).accuracy).toBeLessThan(0.8);
  });

  it('does not count 3 or more components, whatever the accuracy', () => {
    for (const keep of [3, 4]) {
      expect(pcaReport(sets, { standardise: true, keep }, GOAL).reached).toBe(false);
    }
  });
});

describe('centroids', () => {
  it('has one centroid per class with one coordinate per kept component', () => {
    const fit = fitPca(sets.train, true);
    const points = centroids(fit, sets.train, 2);
    expect(points.map((p) => p.label)).toEqual([0, 1, 2]);
    expect(points.every((p) => p.at.length === 2)).toBe(true);
  });
});

describe('edge cases', () => {
  it('draws empty samples of class 0 from a spec without features', () => {
    expect(pcaData({ train: 2, validation: 0, features: [] }, seeded(1)).train).toEqual([
      { x: [], label: 0 },
      { x: [], label: 0 },
    ]);
  });

  it('scores 0 on an empty validation set', () => {
    expect(pcaReport({ train: sets.train, validation: [] }, { standardise: true, keep: 2 }, GOAL).accuracy).toBe(0);
  });
});
