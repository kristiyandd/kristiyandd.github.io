export interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Where a pointer sits inside a box, as percentages clamped to 0–100 so a light never leaves its panel. */
export function pointerPercent(x: number, y: number, box: Box): { readonly x: number; readonly y: number } {
  const pct = (value: number, start: number, size: number) =>
    size > 0 ? Math.min(100, Math.max(0, ((value - start) / size) * 100)) : 50;
  return { x: pct(x, box.left, box.width), y: pct(y, box.top, box.height) };
}
