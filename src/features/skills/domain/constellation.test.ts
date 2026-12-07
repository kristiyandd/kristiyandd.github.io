import { describe, expect, it } from 'vitest';
import { layoutConstellation } from './constellation';

const names = [
  'Python',
  'TypeScript',
  'JavaScript',
  'Java',
  'Go',
  'Rust',
  'SQL',
  'Bash',
  'C++',
  'Kotlin',
  'Swift',
  'Ruby',
];

describe('layoutConstellation', () => {
  const sky = layoutConstellation(names, 11);

  it('places one star per skill, keeping the names in order', () => {
    expect(sky.stars.map((s) => s.name)).toEqual(names);
  });

  it('keeps every star inside the unit box', () => {
    for (const s of sky.stars) {
      expect(s.x).toBeGreaterThan(0);
      expect(s.x).toBeLessThan(1);
      expect(s.y).toBeGreaterThan(0);
      expect(s.y).toBeLessThan(1);
    }
  });

  it('makes the first skill the brightest star', () => {
    const [first, ...rest] = sky.stars;
    expect(rest.every((s) => s.r < (first?.r ?? 0))).toBe(true);
  });

  it('joins the stars into one connected tree', () => {
    expect(sky.edges).toHaveLength(names.length - 1);
    const reached = new Set([0]);
    for (const e of sky.edges) {
      expect(reached.has(e.from)).toBe(true);
      reached.add(e.to);
    }
    expect(reached.size).toBe(names.length);
  });

  it('draws the same sky for the same seed', () => {
    expect(layoutConstellation(names, 11)).toEqual(sky);
  });

  it('handles a single skill and no skills', () => {
    expect(layoutConstellation(['Only'], 1).edges).toEqual([]);
    expect(layoutConstellation([], 1)).toEqual({ stars: [], edges: [] });
  });
});
