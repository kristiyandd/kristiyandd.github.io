import { describe, expect, it } from 'vitest';
import { pointerPercent } from './pointer';

const box = { left: 100, top: 50, width: 200, height: 100 };

describe('pointerPercent', () => {
  it('maps a point inside the box to percentages', () => {
    expect(pointerPercent(200, 75, box)).toEqual({ x: 50, y: 25 });
  });

  it('clamps a point outside the box to its edges', () => {
    expect(pointerPercent(0, 500, box)).toEqual({ x: 0, y: 100 });
  });

  it('centres the light in a box with no size', () => {
    expect(pointerPercent(10, 10, { left: 0, top: 0, width: 0, height: 0 })).toEqual({ x: 50, y: 50 });
  });
});
