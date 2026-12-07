export const GLYPH_WIDTH = 96;
export const GLYPH_HEIGHT = 48;
const PAD = 6;

/** One node per flow step, zig-zagging left to right, so the glyph is the project's own pipeline in miniature. */
export function glyphNodes(steps: number): readonly (readonly [number, number])[] {
  const span = GLYPH_WIDTH - PAD * 2;
  return Array.from({ length: steps }, (_, k) => [
    Math.round((PAD + (steps > 1 ? (k * span) / (steps - 1) : span / 2)) * 100) / 100,
    k % 2 === 0 ? GLYPH_HEIGHT - PAD * 2 : PAD * 2,
  ]);
}
