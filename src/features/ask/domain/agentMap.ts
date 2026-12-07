import type { Point } from '@shared/lib/svgPath';
import type { AgentId } from './run';

export type { Point };
export type { Mood } from './run';

/** The map is drawn in a square of this many SVG units. */
export const SIZE = 640;
const C = SIZE / 2;
/** Half the side of the core chip. */
export const CORE_HALF = 56;

export interface AgentNode {
  /** Where the agent sits; its trace ends here. */
  readonly at: Point;
  /** The label goes above or below the node. */
  readonly label: 'above' | 'below';
  /** The circuit trace from a pin on the core to the agent, as corner points. */
  readonly trace: readonly Point[];
}

const NODES: Readonly<Record<AgentId, AgentNode>> = {
  planner: {
    at: [130, 150],
    label: 'above',
    trace: [
      [296, 264],
      [296, 206],
      [240, 150],
      [130, 150],
    ],
  },
  vision: {
    at: [510, 130],
    label: 'above',
    trace: [
      [344, 264],
      [344, 196],
      [410, 130],
      [510, 130],
    ],
  },
  retriever: {
    at: [112, 410],
    label: 'below',
    trace: [
      [264, 344],
      [204, 344],
      [138, 410],
      [112, 410],
    ],
  },
  evaluator: {
    at: [528, 390],
    label: 'below',
    trace: [
      [376, 344],
      [448, 344],
      [494, 390],
      [528, 390],
    ],
  },
  guard: {
    at: [320, 560],
    label: 'below',
    trace: [
      [328, 376],
      [328, 552],
      [320, 560],
    ],
  },
};

export function nodeOf(id: AgentId): AgentNode {
  return NODES[id];
}

/** Short dead-end traces off the core: the board around the chip, not agents. */
export const STUBS: readonly (readonly Point[])[] = [
  [
    [264, 296],
    [222, 296],
    [204, 278],
  ],
  [
    [376, 296],
    [418, 296],
    [436, 278],
  ],
  [
    [296, 376],
    [296, 420],
    [278, 438],
  ],
  [
    [344, 376],
    [344, 432],
    [362, 450],
  ],
];

/** Pin offsets along each side of the chip. */
export const PINS = [-40, -24, -8, 8, 24, 40] as const;

/** A small three-layer network drawn inside the chip. */
export const NET_LAYERS: readonly (readonly Point[])[] = [
  [
    [C - 30, C - 24],
    [C - 30, C],
    [C - 30, C + 24],
  ],
  [
    [C, C - 32],
    [C, C - 11],
    [C, C + 11],
    [C, C + 32],
  ],
  [
    [C + 30, C - 24],
    [C + 30, C],
    [C + 30, C + 24],
  ],
];

/** Every link between two neighbouring layers of the chip network. */
export function netLinks(): readonly (readonly [Point, Point])[] {
  return NET_LAYERS.slice(1).flatMap((layer, i) =>
    (NET_LAYERS[i] ?? []).flatMap((from) => layer.map((to) => [from, to] as const)),
  );
}

/** The node position as CSS percentages, so the HTML label lands on the SVG node at any size. */
export function percentOf([x, y]: Point): { readonly left: string; readonly top: string } {
  const pct = (n: number) => `${String(Math.round((n / SIZE) * 10000) / 100)}%`;
  return { left: pct(x), top: pct(y) };
}
