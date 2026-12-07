import { describe, expect, it } from 'vitest';
import { GLYPH_HEIGHT, GLYPH_WIDTH, glyphNodes } from './flowGlyph';

describe('flow glyph', () => {
  it('has one node per flow step, left to right, inside the box', () => {
    const nodes = glyphNodes(7);
    expect(nodes).toHaveLength(7);
    const xs = nodes.map(([x]) => x);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    for (const [x, y] of nodes) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(GLYPH_WIDTH);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(GLYPH_HEIGHT);
    }
  });

  it('zig-zags between two rows', () => {
    expect(new Set(glyphNodes(5).map(([, y]) => y)).size).toBe(2);
  });
});
