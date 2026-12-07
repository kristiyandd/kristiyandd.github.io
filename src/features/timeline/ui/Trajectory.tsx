import { useState, type CSSProperties } from 'react';
import { StrictIsland } from '@shared/react/StrictIsland';
import type { Row, Tick } from '../domain/rows';

export interface TrajectoryProps {
  readonly rows: readonly Row[];
  readonly ticks: readonly Tick[];
  readonly lanes: readonly { id: string; label: string }[];
  /** `detail` shows the selected role beside the chart; `links` scrolls to the role's card instead. */
  readonly mode: 'detail' | 'links';
  readonly jumpLabel: string;
  readonly lanesLabel: string;
}

function Detail({ row, laneLabel }: { readonly row: Row; readonly laneLabel: string }) {
  return (
    <article className="plate grid content-start gap-3 self-start p-6" aria-live="polite">
      <p className="telemetry m-0 flex items-center gap-2">
        <span className="lane-dot" data-lane={row.lane} aria-hidden="true" />
        {laneLabel}
      </p>
      <h3 className="m-0 text-2xl leading-tight font-semibold">{row.role}</h3>
      <p className="m-0 font-medium text-ice">
        {row.company}
        <span className="telemetry ml-3">
          {row.when}, {row.length}
        </span>
      </p>
      {row.items.length > 0 ? (
        <ul className="m-0 grid list-none gap-2 p-0">
          {row.items.map((item) => (
            <li key={item.text} className="leading-relaxed">
              {item.title ? <b className="font-semibold text-fg">{item.title}: </b> : null}
              {item.text}
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}

function TrajectoryBody({ rows, ticks, lanes, mode, jumpLabel, lanesLabel }: TrajectoryProps) {
  const [selected, setSelected] = useState(rows[0]?.id ?? '');
  const current = rows.find((r) => r.id === selected) ?? rows[0];
  const laneLabel = (id: string) => lanes.find((l) => l.id === id)?.label ?? id;

  const pick = (row: Row) => {
    if (mode === 'links') {
      document.getElementById(row.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    setSelected(row.id);
  };

  return (
    <div className={mode === 'detail' ? 'grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]' : 'grid'}>
      <div className="plate p-5 sm:p-6" style={{ '--years': ticks.length - 1 } as CSSProperties}>
        <ul className="telemetry m-0 mb-5 flex list-none flex-wrap gap-x-5 gap-y-2 p-0" aria-label={lanesLabel}>
          {lanes.map((lane) => (
            <li key={lane.id} className="flex items-center gap-2">
              <span className="lane-dot" data-lane={lane.id} aria-hidden="true" />
              {lane.label}
            </li>
          ))}
        </ul>
        <div className="traj-axis" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t.year} className="traj-tick" data-labelled={t.labelled} style={{ left: `${String(t.at)}%` }}>
              {t.labelled ? t.year : null}
            </span>
          ))}
        </div>
        <ol className="m-0 grid list-none gap-1 p-0">
          {rows.map((row) => (
            <li key={row.id}>
              <button
                type="button"
                className="traj-row"
                aria-pressed={mode === 'detail' ? row.id === current?.id : undefined}
                onClick={() => {
                  pick(row);
                }}
              >
                <span className="traj-label">
                  <b>{row.company}</b>
                  <small>{row.role}</small>
                  {mode === 'links' ? <span className="sr-only">, {jumpLabel}</span> : null}
                </span>
                <span className="traj-track">
                  <i
                    className="traj-comet"
                    data-lane={row.lane}
                    data-live={row.live}
                    style={{ left: `${String(row.left)}%`, width: `${String(row.width)}%` }}
                  />
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      {mode === 'detail' && current ? <Detail row={current} laneLabel={laneLabel(current.lane)} /> : null}
    </div>
  );
}

export function Trajectory(props: TrajectoryProps) {
  return (
    <StrictIsland>
      <TrajectoryBody {...props} />
    </StrictIsland>
  );
}
