import { seeded } from '@shared/lib/random';
export interface Star {
  readonly name: string;
  /** Position in a unit box, 0–1 on both axes. */
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

export interface Edge {
  readonly from: number;
  readonly to: number;
}

export interface Constellation {
  readonly stars: readonly Star[];
  readonly edges: readonly Edge[];
}

const GOLDEN_ANGLE = 2.39996;
const RADIUS = 0.36;

/**
 * Lays skills out as a sunflower spiral around the centre, brightest first, and joins every star to the
 * nearest star placed before it, which always yields a connected tree.
 */
export function layoutConstellation(names: readonly string[], seed: number): Constellation {
  const random = seeded(seed);
  const n = Math.max(names.length, 1);
  const stars = names.map((name, i) => {
    const radius = RADIUS * Math.sqrt((i + 0.6) / n);
    const angle = i * GOLDEN_ANGLE + random() * 0.6;
    return {
      name,
      x: 0.5 + Math.cos(angle) * radius,
      y: 0.5 + Math.sin(angle) * radius * 0.75,
      r: i === 0 ? 4.2 : 2.2 + random() * 1.4,
    };
  });
  const edges = stars.slice(1).map((star, k) => {
    const i = k + 1;
    let nearest = 0;
    let best = Number.POSITIVE_INFINITY;
    for (let j = 0; j < i; j += 1) {
      const other = stars[j];
      const d = other ? (star.x - other.x) ** 2 + (star.y - other.y) ** 2 : best;
      if (d < best) {
        best = d;
        nearest = j;
      }
    }
    return { from: nearest, to: i };
  });
  return { stars, edges };
}
