import { describe, expect, it } from 'vitest';
import { seeded } from '@shared/lib/random';
import {
  assign,
  bestInertia,
  blobs,
  finalInertia,
  hits,
  inertia,
  initialCentres,
  reachedBest,
  runToEnd,
  startRun,
  step,
  tolerance,
  update,
  type Blob,
  type Vec,
} from './clusters';

/** The numbers shipped in src/content/lab/atlas/clusters.yaml. */
const SEED = 1;
const K = 5;
const WITHIN = 0.01;
const shipped: Blob[] = [
  { centre: [2.5, 7.5], spread: [0.6, 0.6], count: 60 },
  { centre: [7.5, 8], spread: [0.5, 0.5], count: 20 },
  { centre: [5, 4.5], spread: [0.5, 0.5], count: 20 },
  { centre: [2, 2], spread: [0.5, 0.5], count: 20 },
  { centre: [8, 2.5], spread: [1.1, 0.4], count: 40 },
];
const points = blobs(shipped, seeded(SEED));
const limits = { tol: tolerance(points, 1e-4), maxIter: 300 };
const best = bestInertia(points, { k: K, init: 'kmeans++', starts: 50, seed: SEED }, limits);

const square: Vec[] = [
  [0, 0],
  [0, 2],
  [10, 0],
  [10, 2],
];

describe('one Lloyd iteration', () => {
  it('assigns each point to its nearest centre and moves each centre to its mean', () => {
    const labels = assign(square, [
      [1, 1],
      [9, 1],
    ]);
    expect(labels).toEqual([0, 0, 1, 1]);
    const centres = update(square, labels, [
      [1, 1],
      [9, 1],
    ]);
    expect(centres).toEqual([
      [0, 1],
      [10, 1],
    ]);
    expect(inertia(square, labels, centres)).toBe(4);
  });

  it('leaves a centre with no points where it is', () => {
    expect(
      update(
        square,
        [0, 0, 0, 0],
        [
          [5, 1],
          [50, 50],
        ],
      )[1],
    ).toEqual([50, 50]);
  });
});

describe('step', () => {
  it('alternates assign and update, records inertia after each update, and never lets it rise', () => {
    let s = startRun(initialCentres(points, { k: K, init: 'random', start: 1, seed: SEED }));
    s = step(points, s, limits);
    expect(s.next).toBe('update');
    expect(s.history).toHaveLength(0);
    s = runToEnd(points, s, limits);
    expect(s.done).toBe(true);
    s.history.slice(1).forEach((v, i) => {
      expect(v).toBeLessThanOrEqual((s.history[i] ?? Infinity) + 1e-9);
    });
    expect(step(points, s, limits)).toBe(s);
  });

  it('stops at max_iter', () => {
    const s = runToEnd(points, startRun(initialCentres(points, { k: K, init: 'random', start: 1, seed: SEED })), {
      tol: -1,
      maxIter: 2,
    });
    expect(s.history).toHaveLength(2);
  });
});

describe('initialCentres', () => {
  it('is the same for the same start and picks k data points', () => {
    const a = initialCentres(points, { k: K, init: 'kmeans++', start: 3, seed: SEED });
    expect(a).toEqual(initialCentres(points, { k: K, init: 'kmeans++', start: 3, seed: SEED }));
    expect(a).toHaveLength(K);
    for (const c of a) {
      expect(points).toContainEqual(c);
    }
    expect(new Set(initialCentres(points, { k: K, init: 'random', start: 3, seed: SEED })).size).toBe(K);
  });
});

describe('the shipped dataset', () => {
  it('starts the visitor on a random start that ends in a worse local minimum', () => {
    const end = runToEnd(
      points,
      startRun(initialCentres(points, { k: K, init: 'random', start: 1, seed: SEED })),
      limits,
    );
    expect(reachedBest(end, best, WITHIN)).toBe(false);
    expect(end.history.at(-1)).toBeGreaterThan(3 * best);
    expect(
      reachedBest(startRun(initialCentres(points, { k: K, init: 'random', start: 1, seed: SEED })), best, WITHIN),
    ).toBe(false);
  });

  it('reaches the best with the first k-means++ start, run to the end', () => {
    const end = runToEnd(
      points,
      startRun(initialCentres(points, { k: K, init: 'kmeans++', start: 1, seed: SEED })),
      limits,
    );
    expect(reachedBest(end, best, WITHIN)).toBe(true);
    expect(
      finalInertia(points, initialCentres(points, { k: K, init: 'kmeans++', start: 1, seed: SEED }), limits),
    ).toBeLessThanOrEqual(best * (1 + WITHIN));
  });

  it('reaches the best more often from k-means++ starts than from random ones', () => {
    const target = best * (1 + WITHIN);
    const random = hits(points, { k: K, init: 'random', starts: 50, seed: SEED }, limits, target);
    const plusPlus = hits(points, { k: K, init: 'kmeans++', starts: 50, seed: SEED }, limits, target);
    expect(plusPlus).toBeGreaterThan(random);
  });
});
