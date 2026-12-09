/** A data range drawn into a box: `x` and `y` map data values to SVG units, with y growing upwards. */
export interface Frame {
  readonly width: number;
  readonly height: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  readonly x: (value: number) => number;
  readonly y: (value: number) => number;
  readonly xTicks: readonly number[];
  readonly yTicks: readonly number[];
}

export interface FrameSpec {
  readonly x: readonly [number, number];
  readonly y: readonly [number, number];
  readonly width?: number;
  readonly height?: number;
  readonly ticks?: number;
}

const PAD = { left: 40, right: 20, top: 10, bottom: 28 };

function scale([d0, d1]: readonly [number, number], r0: number, r1: number): (value: number) => number {
  const span = d1 - d0 || 1;
  return (value) => r0 + ((value - d0) / span) * (r1 - r0);
}

/** Round tick values covering a range, about `count` of them, on steps of 1, 2 or 5 times a power of ten. */
export function ticks([d0, d1]: readonly [number, number], count: number): number[] {
  const raw = (d1 - d0) / Math.max(count, 1);
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? raw;
  const first = Math.ceil(d0 / step) * step;
  const out: number[] = [];
  for (let v = first; v <= d1 + step * 1e-9; v += step) {
    out.push(Number(v.toFixed(10)));
  }
  return out;
}

export function frameOf(spec: FrameSpec): Frame {
  const width = spec.width ?? 400;
  const height = spec.height ?? 280;
  const left = PAD.left;
  const right = width - PAD.right;
  const top = PAD.top;
  const bottom = height - PAD.bottom;
  const count = spec.ticks ?? 5;
  return {
    width,
    height,
    left,
    right,
    top,
    bottom,
    x: scale(spec.x, left, right),
    y: scale(spec.y, bottom, top),
    xTicks: ticks(spec.x, count),
    yTicks: ticks(spec.y, count),
  };
}

/** Clips a value into [min, max]. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** An SVG path through the points, in plot coordinates. */
export function pathOf(frame: Frame, points: readonly (readonly [number, number])[]): string {
  return points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${String(frame.x(x))},${String(frame.y(y))}`).join(' ');
}
