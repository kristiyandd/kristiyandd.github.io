import { useState } from 'react';
import { StrictIsland } from '@shared/react/StrictIsland';
import { TabList, TabPanel, useTabIds } from '@shared/react/Tabs';
import type { Constellation } from '../domain/constellation';

export interface ConstellationsProps {
  readonly areas: readonly {
    readonly area: string;
    readonly rows: readonly { name: string; items: readonly string[]; text: string; sky: Constellation }[];
  }[];
  readonly caption: string;
  readonly areasLabel: string;
}

const W = 240;
const H = 190;

function Sky({ sky, onStar }: { readonly sky: Constellation; readonly onStar: (name: string | null) => void }) {
  return (
    <svg viewBox={`0 0 ${String(W)} ${String(H)}`} className="w-full" aria-hidden="true">
      <g className="cs-lines">
        {sky.edges.map((e) => {
          const a = sky.stars[e.from];
          const b = sky.stars[e.to];
          return a && b ? (
            <line key={`${String(e.from)}-${String(e.to)}`} x1={a.x * W} y1={a.y * H} x2={b.x * W} y2={b.y * H} />
          ) : null;
        })}
      </g>
      {sky.stars.map((s) => (
        <circle
          key={s.name}
          className="cs-star"
          cx={s.x * W}
          cy={s.y * H}
          r={s.r}
          onPointerEnter={() => {
            onStar(s.name);
          }}
          onPointerLeave={() => {
            onStar(null);
          }}
        />
      ))}
    </svg>
  );
}

function ConstellationsBody({ areas, caption, areasLabel }: ConstellationsProps) {
  const [area, setArea] = useState(0);
  const tabs = useTabIds();
  const [active, setActive] = useState<number | null>(null);
  const [star, setStar] = useState<string | null>(null);
  const rows = areas[area]?.rows ?? [];
  const focused = active === null ? undefined : rows[active];
  return (
    <div className="plate grid gap-5 p-5 sm:p-7">
      <TabList
        ids={tabs}
        label={areasLabel}
        tabs={areas.map((a) => a.area)}
        selected={area}
        onSelect={(i) => {
          setArea(i);
          setActive(null);
        }}
      />
      <TabPanel ids={tabs} selected={area}>
        <ul className="cs-grid m-0 grid list-none p-0">
          {rows.map((row, i) => (
            <li key={row.name}>
              <button
                type="button"
                className="cs-cell"
                data-state={active === null ? 'idle' : active === i ? 'on' : 'off'}
                aria-label={`${row.name}: ${row.text}`}
                onPointerEnter={() => {
                  setActive(i);
                }}
                onFocus={() => {
                  setActive(i);
                }}
                onClick={() => {
                  setActive(i);
                }}
              >
                <Sky sky={row.sky} onStar={setStar} />
                <span className="font-display font-semibold text-fg">{row.name}</span>
                <span className="telemetry h-4 text-signal">{active === i && star ? star : ''}</span>
              </button>
            </li>
          ))}
        </ul>
      </TabPanel>
      <p className="m-0 min-h-12">
        {focused ? (
          <>
            <b className="mr-2 font-semibold text-signal">{focused.name}</b>
            {focused.text}
          </>
        ) : (
          caption
        )}
      </p>
    </div>
  );
}

export function Constellations(props: ConstellationsProps) {
  return (
    <StrictIsland>
      <ConstellationsBody {...props} />
    </StrictIsland>
  );
}
