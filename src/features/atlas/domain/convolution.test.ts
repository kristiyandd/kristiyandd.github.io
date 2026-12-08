import { describe, expect, it } from 'vitest';
import {
  correlate,
  edgeMask,
  edgeReport,
  insulator,
  kernelSum,
  outputSize,
  withWeight,
  type InsulatorSpec,
  type Kernel,
} from './convolution';

/** The same numbers as src/content/lab/atlas/convolution.yaml. */
const spec: InsulatorSpec = {
  size: 20,
  rod: [9, 10],
  discs: [3, 8, 13],
  discHeight: 3,
  discSpan: [4, 15],
  background: 0.1,
  body: 0.9,
};
const goal = { threshold: 0.5, minFound: 0.9, maxFalse: 0.05 };
const image = insulator(spec);

const identity: Kernel = [
  [0, 0, 0],
  [0, 1, 0],
  [0, 0, 0],
];
const laplace4: Kernel = [
  [0, 1, 0],
  [1, -4, 1],
  [0, 1, 0],
];

describe('outputSize', () => {
  it('follows the PyTorch formula: 5×5 with a 3×3 kernel gives 3, padding 1 keeps 5, stride 2 halves', () => {
    expect(outputSize(5, 3)).toBe(3);
    expect(outputSize(5, 3, { padding: 1 })).toBe(5);
    expect(outputSize(20, 3)).toBe(18);
    expect(outputSize(7, 3, { stride: 2 })).toBe(3);
  });
});

describe('insulator', () => {
  it('draws discs across the rod and the rod alone between them', () => {
    expect(image).toHaveLength(20);
    expect(image[4]?.[4]).toBe(0.9);
    expect(image[6]?.[4]).toBe(0.1);
    expect(image[6]?.[9]).toBe(0.9);
    expect(image[0]?.[0]).toBe(0.1);
  });
});

describe('correlate', () => {
  it('slides the kernel without flipping it', () => {
    const ramp = [
      [0, 1, 2],
      [0, 1, 2],
      [0, 1, 2],
    ];
    const right: Kernel = [
      [0, 0, 0],
      [0, 0, 1],
      [0, 0, 0],
    ];
    expect(correlate(ramp, right)).toEqual([[2]]);
  });

  it('returns the image inside the border for the identity kernel', () => {
    const out = correlate(image, identity);
    expect(out).toHaveLength(18);
    expect(out[3]?.[3]).toBe(image[4]?.[4]);
  });
});

describe('edgeMask', () => {
  it('marks both sides of a boundary and leaves flat areas out', () => {
    const edges = edgeMask(image);
    expect(edges[0]?.[0]).toBe(false);
    expect(edges[2]?.[3]).toBe(true);
    expect(edges[3]?.[3]).toBe(true);
  });
});

describe('edgeReport', () => {
  it('fails the goal with the shipped initial kernel, the identity', () => {
    const r = edgeReport(image, identity, goal);
    expect(r.met).toBe(false);
    expect(r.found).toBeCloseTo(0.5);
    expect(r.sum).toBe(1);
    expect(r.outSize).toBe(18);
  });

  it('fails with every preset the exercise offers', () => {
    const sharpen = [
      [0, -1, 0],
      [-1, 5, -1],
      [0, -1, 0],
    ];
    const sobel = [
      [-1, -2, -1],
      [0, 0, 0],
      [1, 2, 1],
    ];
    const sobelV = [
      [-1, 0, 1],
      [-2, 0, 2],
      [-1, 0, 1],
    ];
    for (const k of [identity, sharpen, sobel, sobelV, laplace4]) {
      expect(edgeReport(image, k, goal).met).toBe(false);
    }
  });

  it('meets the goal once the corners of the 4-neighbour Laplacian are 1 and its centre is -8', () => {
    let k: Kernel = laplace4;
    for (const [r, c] of [
      [0, 0],
      [0, 2],
      [2, 0],
      [2, 2],
    ] as const) {
      k = withWeight(k, r, c, 1);
    }
    k = withWeight(k, 1, 1, -8);
    expect(kernelSum(k)).toBe(0);
    const r = edgeReport(image, k, goal);
    expect(r.found).toBe(1);
    expect(r.falseAlarms).toBe(0);
    expect(r.met).toBe(true);
  });

  it('flags every pixel with a kernel that does not sum to zero', () => {
    const blur = [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1],
    ];
    expect(edgeReport(image, blur, goal).falseAlarms).toBe(1);
  });
});
