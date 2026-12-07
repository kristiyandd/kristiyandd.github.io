export type Point = readonly [number, number];

/** An SVG path through the points, with straight segments. */
export function pathOf(points: readonly Point[]): string {
  return points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${String(x)} ${String(y)}`).join(' ');
}
