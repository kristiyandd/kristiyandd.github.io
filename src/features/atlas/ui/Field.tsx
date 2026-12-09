import type { Frame } from '../domain/plot';
import { Plot } from './Plot';
import './field.css';

export interface FieldCell {
  readonly x: number;
  readonly y: number;
  readonly label: number;
}

export interface FieldSample {
  readonly x: readonly number[];
  readonly label: number;
}

const NONE: readonly FieldSample[] = [];

export interface FieldGrid {
  readonly box: { readonly x: readonly [number, number]; readonly y: readonly [number, number] };
  readonly columns: number;
  readonly rows: number;
  /** Data units per plotted unit on y, e.g. 1000 when the axis reads in thousands. */
  readonly unit?: number;
}

export interface FieldText {
  readonly plot: string;
  readonly xLabel: string;
  readonly yLabel: string;
  readonly legend: { readonly no: string; readonly yes: string; readonly held?: string | undefined };
}

/** The predicted class over the plane, one shaded cell per grid square. */
function Regions({ frame, cells, grid }: { frame: Frame; cells: readonly FieldCell[]; grid: FieldGrid }) {
  const unit = grid.unit ?? 1;
  const w = (grid.box.x[1] - grid.box.x[0]) / grid.columns;
  const h = (grid.box.y[1] - grid.box.y[0]) / grid.rows;
  return (
    <g>
      {cells.map((c) => (
        <rect
          key={`${String(c.x)}-${String(c.y)}`}
          x={frame.x(c.x)}
          y={frame.y((c.y + h) / unit)}
          width={frame.x(c.x + w) - frame.x(c.x)}
          height={frame.y(c.y / unit) - frame.y((c.y + h) / unit)}
          className={`fd-cell fd-class-${String(c.label)}`}
        />
      ))}
    </g>
  );
}

/** Samples on the first two features: filled dots for training, rings for held-out ones. */
function Samples({
  frame,
  samples,
  unit,
  held,
}: {
  frame: Frame;
  samples: readonly FieldSample[];
  unit: number;
  held: boolean;
}) {
  const kind = held ? 'fd-held' : 'fd-dot';
  return (
    <g>
      {samples.map((s) => (
        <circle
          key={s.x.join('-')}
          cx={frame.x(s.x[0] ?? 0)}
          cy={frame.y((s.x[1] ?? 0) / unit)}
          r={held ? 3.5 : 3}
          className={`${kind} fd-class-${String(s.label)}`}
        />
      ))}
    </g>
  );
}

function ClassLegend({ legend }: { legend: FieldText['legend'] }) {
  const ring =
    legend.held === undefined ? null : (
      <li className="flex items-center gap-2">
        <span className="fd-swatch fd-ring" aria-hidden="true" />
        {legend.held}
      </li>
    );
  return (
    <ul className="atlas-legend m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0">
      <li className="flex items-center gap-2">
        <span className="fd-swatch fd-class-0" aria-hidden="true" />
        {legend.no}
      </li>
      <li className="flex items-center gap-2">
        <span className="fd-swatch fd-class-1" aria-hidden="true" />
        {legend.yes}
      </li>
      {ring}
    </ul>
  );
}

/** A two-class field: the regions a model assigns, its training samples, optional held-out ones, and a legend. */
export function FieldFigure({
  frame,
  text,
  cells,
  grid,
  train,
  held = NONE,
}: {
  readonly frame: Frame;
  readonly text: FieldText;
  readonly cells: readonly FieldCell[];
  readonly grid: FieldGrid;
  readonly train: readonly FieldSample[];
  readonly held?: readonly FieldSample[];
}) {
  const unit = grid.unit ?? 1;
  return (
    <figure className="m-0 grid gap-2">
      <Plot frame={frame} label={text.plot} xLabel={text.xLabel} yLabel={text.yLabel}>
        <Regions frame={frame} cells={cells} grid={grid} />
        <Samples frame={frame} samples={train} unit={unit} held={false} />
        <Samples frame={frame} samples={held} unit={unit} held />
      </Plot>
      <ClassLegend legend={text.legend} />
    </figure>
  );
}
