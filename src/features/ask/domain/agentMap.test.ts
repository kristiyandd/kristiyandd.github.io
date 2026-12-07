import { describe, expect, it } from 'vitest';
import { CORE_HALF, NET_LAYERS, PINS, SIZE, STUBS, netLinks, nodeOf, percentOf, type Point } from './agentMap';
import type { AgentId } from './run';

const IDS: readonly AgentId[] = ['planner', 'guard', 'retriever', 'evaluator', 'vision'];
const C = SIZE / 2;

function onCoreEdge([x, y]: Point): boolean {
  const dx = Math.abs(x - C);
  const dy = Math.abs(y - C);
  return Math.max(dx, dy) === CORE_HALF && Math.min(dx, dy) < CORE_HALF;
}

/** The point sits where a pin leaves the chip, so the trace reads as wired to it. */
function onPin([x, y]: Point): boolean {
  const along = Math.abs(x - C) === CORE_HALF ? y - C : x - C;
  return (PINS as readonly number[]).includes(along);
}

describe('agent map', () => {
  it('every agent trace starts on a core pin and ends on its node', () => {
    for (const id of IDS) {
      const node = nodeOf(id);
      expect(onCoreEdge(node.trace[0] ?? [0, 0]), id).toBe(true);
      expect(onPin(node.trace[0] ?? [0, 0]), id).toBe(true);
      expect(node.trace.at(-1), id).toEqual(node.at);
    }
  });

  it('traces run straight or at 45 degrees, like a circuit board', () => {
    for (const trace of [...IDS.map((id) => nodeOf(id).trace), ...STUBS]) {
      trace.slice(1).forEach(([x, y], i) => {
        const [px, py] = trace[i] ?? [x, y];
        const dx = Math.abs(x - px);
        const dy = Math.abs(y - py);
        expect(dx === 0 || dy === 0 || dx === dy).toBe(true);
      });
    }
  });

  it('nodes stay inside the square with room for a label', () => {
    for (const id of IDS) {
      const [x, y] = nodeOf(id).at;
      expect(x).toBeGreaterThanOrEqual(96);
      expect(x).toBeLessThanOrEqual(SIZE - 96);
      expect(y).toBeGreaterThan(40);
      expect(y).toBeLessThan(SIZE - 40);
    }
  });

  it('links each neighbouring pair of network layers fully', () => {
    const [a = [], b = [], c = []] = NET_LAYERS;
    expect(netLinks()).toHaveLength(a.length * b.length + b.length * c.length);
  });

  it('prints label positions as percentages', () => {
    expect(percentOf([320, 160])).toEqual({ left: '50%', top: '25%' });
  });
});
