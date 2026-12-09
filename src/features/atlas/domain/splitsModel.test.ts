import { describe, expect, it } from 'vitest';
import type { House } from './splits';
import { fitStreets, logSpaced, meanAbsoluteError, predictPrice, solveLinear } from './splitsModel';

function listing(size: number, street: number, price: number): House {
  return { x: [size, 2 + (size % 3), size % 7], street, price, group: size };
}

describe('solveLinear', () => {
  it('solves a small system, pivoting past a zero lead', () => {
    expect(
      solveLinear(
        [
          [0, 1],
          [2, 0],
        ],
        [3, 4],
      ),
    ).toEqual([2, 3]);
  });
});

describe('fitStreets', () => {
  const rows = Array.from({ length: 40 }, (_, i) => listing(50 + i * 3, i % 4, 100 + 2 * (50 + i * 3) + (i % 4) * 10));

  it('recovers a linear price with per-street offsets when λ is small', () => {
    const model = fitStreets(rows, 1e-6);
    expect(meanAbsoluteError(model, rows)).toBeLessThan(1e-6);
  });

  it('shrinks street effects toward zero as λ grows', () => {
    const loose = fitStreets(rows, 0.01);
    const tight = fitStreets(rows, 1e6);
    const spread = (m: ReturnType<typeof fitStreets>) =>
      Math.max(...m.streets.values()) - Math.min(...m.streets.values());
    expect(spread(tight)).toBeLessThan(0.01);
    expect(spread(loose)).toBeGreaterThan(20);
  });

  it('gives an unseen street no effect', () => {
    const model = fitStreets(rows, 1);
    const seen = listing(80, 0, 0);
    const unseen = { ...seen, street: 99 };
    expect(predictPrice(model, unseen)).toBeCloseTo(predictPrice(model, seen) - (model.streets.get(0) ?? 0));
  });

  it('scores an empty set as 0', () => {
    expect(meanAbsoluteError(fitStreets(rows, 1), [])).toBe(0);
  });
});

describe('logSpaced', () => {
  it('spaces values evenly on a log scale', () => {
    const v = logSpaced(0.01, 100, 5);
    expect(v.map((x) => Math.log10(x))).toEqual(
      [-2, -1, 0, 1, 2].map((x) => expect.closeTo(x, 10) as unknown as number),
    );
    expect(logSpaced(3, 9, 1)).toEqual([3]);
  });
});
