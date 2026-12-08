/** A greyscale image or feature map, row by row. */
export type Grid = readonly (readonly number[])[];

/** A 3×3 kernel, row by row. */
export type Kernel = readonly (readonly number[])[];

export interface InsulatorSpec {
  readonly size: number;
  /** Columns of the rod, inclusive. */
  readonly rod: readonly [number, number];
  /** First row of each disc. */
  readonly discs: readonly number[];
  readonly discHeight: number;
  /** Columns of every disc, inclusive. */
  readonly discSpan: readonly [number, number];
  readonly background: number;
  readonly body: number;
}

function inside(value: number, [lo, hi]: readonly [number, number]): boolean {
  return value >= lo && value <= hi;
}

function onInsulator(spec: InsulatorSpec, row: number, col: number): boolean {
  const onDisc = spec.discs.some((top) => row >= top && row < top + spec.discHeight);
  return inside(col, spec.rod) || (onDisc && inside(col, spec.discSpan));
}

/** A string of discs on a vertical rod, drawn as a square greyscale grid. */
export function insulator(spec: InsulatorSpec): Grid {
  return Array.from({ length: spec.size }, (_, row) =>
    Array.from({ length: spec.size }, (_, col) => (onInsulator(spec, row, col) ? spec.body : spec.background)),
  );
}

export interface ConvLayer {
  readonly padding?: number;
  readonly stride?: number;
  readonly dilation?: number;
}

/** Output side for one axis: ⌊(n + 2p − d(k − 1) − 1) / s + 1⌋, the PyTorch Conv2d formula. */
export function outputSize(n: number, k: number, layer: ConvLayer = {}): number {
  const { padding = 0, stride = 1, dilation = 1 } = layer;
  return Math.floor((n + 2 * padding - dilation * (k - 1) - 1) / stride + 1);
}

function at(grid: Grid, row: number, col: number): number {
  return grid[row]?.[col] ?? 0;
}

/**
 * Valid cross-correlation at stride 1 without padding: the kernel slides unflipped, as PyTorch Conv2d computes it,
 * so each output is smaller by k − 1 on each side.
 */
export function correlate(image: Grid, kernel: Kernel): number[][] {
  const k = kernel.length;
  const rows = outputSize(image.length, k);
  const cols = outputSize(image[0]?.length ?? 0, k);
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      let sum = 0;
      kernel.forEach((line, i) => {
        line.forEach((w, j) => {
          sum += w * at(image, r + i, c + j);
        });
      });
      return sum;
    }),
  );
}

/** The reference edges, on the same grid as a 3×3 output: a pixel is an edge when its 3×3 window is not uniform. */
export function edgeMask(image: Grid): boolean[][] {
  const rows = outputSize(image.length, 3);
  const cols = outputSize(image[0]?.length ?? 0, 3);
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      const centre = at(image, r + 1, c + 1);
      for (let i = 0; i < 3; i += 1) {
        for (let j = 0; j < 3; j += 1) {
          if (at(image, r + i, c + j) !== centre) {
            return true;
          }
        }
      }
      return false;
    }),
  );
}

export function kernelSum(kernel: Kernel): number {
  return kernel.flat().reduce((sum, w) => sum + w, 0);
}

export interface EdgeReport {
  readonly output: readonly (readonly number[])[];
  readonly edges: readonly (readonly boolean[])[];
  /** Share of reference edge pixels whose |response| reaches the threshold. */
  readonly found: number;
  /** Share of flat pixels whose |response| reaches the threshold. */
  readonly falseAlarms: number;
  readonly sum: number;
  readonly outSize: number;
  readonly met: boolean;
}

export interface EdgeGoal {
  readonly threshold: number;
  readonly minFound: number;
  readonly maxFalse: number;
}

/** Scores a kernel against the reference edges of the image. */
export function edgeReport(image: Grid, kernel: Kernel, goal: EdgeGoal): EdgeReport {
  const output = correlate(image, kernel);
  const edges = edgeMask(image);
  let edgeCount = 0;
  let edgeHits = 0;
  let flatCount = 0;
  let flatHits = 0;
  output.forEach((line, r) => {
    line.forEach((value, c) => {
      const hit = Math.abs(value) >= goal.threshold - 1e-9;
      if (edges[r]?.[c] === true) {
        edgeCount += 1;
        edgeHits += hit ? 1 : 0;
      } else {
        flatCount += 1;
        flatHits += hit ? 1 : 0;
      }
    });
  });
  const found = edgeCount === 0 ? 0 : edgeHits / edgeCount;
  const falseAlarms = flatCount === 0 ? 0 : flatHits / flatCount;
  return {
    output,
    edges,
    found,
    falseAlarms,
    sum: kernelSum(kernel),
    outSize: output.length,
    met: found >= goal.minFound && falseAlarms <= goal.maxFalse,
  };
}

/** A copy of the kernel with one weight replaced. */
export function withWeight(kernel: Kernel, row: number, col: number, value: number): number[][] {
  return kernel.map((line, i) => line.map((w, j) => (i === row && j === col ? value : w)));
}
