import { describe, expect, it } from 'vitest';
import { clamp, frameOf, ticks, pathOf } from './plot';

describe('frameOf', () => {
  const f = frameOf({ x: [0, 10], y: [0, 100], width: 400, height: 280 });

  it('maps the data corners to the inner box, with y growing upwards', () => {
    expect(f.x(0)).toBe(f.left);
    expect(f.x(10)).toBe(f.right);
    expect(f.y(0)).toBe(f.bottom);
    expect(f.y(100)).toBe(f.top);
    expect(f.x(5)).toBeCloseTo((f.left + f.right) / 2);
  });

  it('survives an empty range instead of dividing by zero', () => {
    expect(Number.isFinite(frameOf({ x: [3, 3], y: [0, 1] }).x(3))).toBe(true);
  });
});

describe('ticks', () => {
  it('picks round steps of 1, 2 or 5 times a power of ten', () => {
    expect(ticks([0, 10], 5)).toEqual([0, 2, 4, 6, 8, 10]);
    expect(ticks([0, 1], 5)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
    expect(ticks([-3, 7], 2)).toEqual([0, 5]);
  });
});

describe('clamp', () => {
  it('keeps a value inside its bounds', () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
    expect(clamp(2, 0, 3)).toBe(2);
  });
});

describe('pathOf', () => {
  it('moves to the first point and draws lines to the rest, in plot coordinates', () => {
    const frame = frameOf({ x: [0, 1], y: [0, 1], width: 100, height: 100 });
    const d = pathOf(frame, [
      [0, 0],
      [1, 1],
    ]);
    expect(d).toBe(`M${String(frame.x(0))},${String(frame.y(0))} L${String(frame.x(1))},${String(frame.y(1))}`);
  });
});
