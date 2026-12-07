import type { CSSProperties } from 'react';
import { pathOf } from '@shared/lib/svgPath';
import { CORE_HALF, NET_LAYERS, PINS, SIZE, STUBS, netLinks, nodeOf, type Point } from '../domain/agentMap';
import { passageDots } from '../domain/organism';
import type { AgentId } from '../domain/run';

const C = SIZE / 2;
const LINKS = netLinks();
const NEURONS = NET_LAYERS.flatMap((layer, l) => layer.map((point) => ({ point, l })));

/** The AI core: a chip with pins and a small network inside, firing layer by layer. */
export function Chip() {
  const lo = C - CORE_HALF;
  const hi = C + CORE_HALF;
  return (
    <g className="chip">
      <circle className="chip-glow" cx={C} cy={C} r={CORE_HALF * 2.2} />
      {PINS.map((d) => (
        <g key={d} className="chip-pin">
          <line x1={C + d} y1={lo - 10} x2={C + d} y2={lo} />
          <line x1={C + d} y1={hi} x2={C + d} y2={hi + 10} />
          <line x1={lo - 10} y1={C + d} x2={lo} y2={C + d} />
          <line x1={hi} y1={C + d} x2={hi + 10} y2={C + d} />
        </g>
      ))}
      <rect className="chip-body" x={lo} y={lo} width={CORE_HALF * 2} height={CORE_HALF * 2} rx={10} />
      <rect
        className="chip-die"
        x={lo + 12}
        y={lo + 12}
        width={CORE_HALF * 2 - 24}
        height={CORE_HALF * 2 - 24}
        rx={4}
      />
      {LINKS.map(([[x1, y1], [x2, y2]], i) => (
        <g
          key={`${String(x1)}-${String(y1)}-${String(x2)}-${String(y2)}`}
          className="chip-link"
          style={{ '--l': x1 < C ? 0 : 1, '--j': i % 3 } as CSSProperties}
        >
          <line x1={x1} y1={y1} x2={x2} y2={y2} />
          <line className="chip-spark" x1={x1} y1={y1} x2={x2} y2={y2} pathLength={100} />
        </g>
      ))}
      {NEURONS.map(({ point: [x, y], l }) => (
        <circle
          key={`${String(x)}-${String(y)}`}
          className="chip-neuron"
          cx={x}
          cy={y}
          r={3.2}
          style={{ '--l': l } as CSSProperties}
        />
      ))}
      <line className="chip-scan" x1={lo + 14} y1={lo + 14} x2={hi - 14} y2={lo + 14} />
    </g>
  );
}

/** The CV passages in play: memory dots by index, flowing to an agent or into the core. */
export interface BoardFocus {
  readonly dots: readonly number[];
  readonly to: AgentId | 'core';
}

/** Lines from the passages in play to whoever reads them. Keyed on the focus, so each new focus draws afresh. */
function Beams({ dots, focus }: { readonly dots: readonly Point[]; readonly focus: BoardFocus }) {
  const [tx, ty] = focus.to === 'core' ? ([C, C] as const) : nodeOf(focus.to).at;
  return (
    <g className="beams" data-to={focus.to}>
      {focus.dots.map((i, k) => {
        const [x, y] = dots[i] ?? [C, C];
        return (
          <line
            key={i}
            className="beam"
            x1={x}
            y1={y}
            x2={tx}
            y2={ty}
            pathLength={100}
            style={{ '--k': k } as CSSProperties}
          />
        );
      })}
    </g>
  );
}

/**
 * The board round the chip: its rings, the CV passages as a ring of memory, and the dead-end stubs. The passages
 * in play stand out, joined by beams to the agent reading them or to the core they answer through.
 */
export function Board({ passages, focus }: { readonly passages: number; readonly focus: BoardFocus | null }) {
  const dots = passageDots(passages);
  const lit = new Set(focus?.dots);
  return (
    <>
      <circle className="board-ring" cx={C} cy={C} r={290} />
      <circle className="board-sweep" cx={C} cy={C} r={290} pathLength={100} />
      <circle className="board-ring board-ring-inner" cx={C} cy={C} r={150} />
      {focus ? <Beams key={`${focus.dots.join(',')}>${focus.to}`} dots={dots} focus={focus} /> : null}
      <g className="memory">
        {dots.map(([x, y], i) => (
          <circle
            key={`${String(x)}-${String(y)}`}
            className="passage"
            cx={x}
            cy={y}
            r={lit.has(i) ? 4.5 : 2}
            data-focus={lit.has(i)}
            style={{ '--i': i } as CSSProperties}
          />
        ))}
      </g>
      {STUBS.map((stub) => {
        const [x, y] = stub.at(-1) ?? [C, C];
        return (
          <g key={pathOf(stub)} className="stub">
            <path d={pathOf(stub)} />
            <circle cx={x} cy={y} r={3.5} />
          </g>
        );
      })}
    </>
  );
}
