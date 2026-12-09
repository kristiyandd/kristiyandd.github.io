import { useId, type ReactNode } from 'react';
import type { Frame } from '../domain/plot';
import { predict, type Line } from '../domain/regression';

/** An SVG chart with its axes and round ticks; the exercise draws its marks inside, in the frame's units. */
export function Plot({
  frame,
  label,
  xLabel,
  yLabel,
  children,
}: {
  readonly frame: Frame;
  readonly label: string;
  readonly xLabel?: string;
  readonly yLabel?: string;
  readonly children: ReactNode;
}) {
  const f = frame;
  return (
    <svg
      viewBox={`0 0 ${String(f.width)} ${String(f.height)}`}
      className="atlas-plot block h-auto w-full"
      role="img"
      aria-label={label}
    >
      <g className="atlas-axis">
        {f.xTicks.map((t) => (
          <g key={`x${String(t)}`}>
            <line x1={f.x(t)} x2={f.x(t)} y1={f.top} y2={f.bottom} className="atlas-grid" />
            <text x={f.x(t)} y={f.bottom + 18} textAnchor="middle">
              {t}
            </text>
          </g>
        ))}
        {f.yTicks.map((t) => (
          <g key={`y${String(t)}`}>
            <line x1={f.left} x2={f.right} y1={f.y(t)} y2={f.y(t)} className="atlas-grid" />
            <text x={f.left - 6} y={f.y(t) + 4} textAnchor="end">
              {t}
            </text>
          </g>
        ))}
        <line x1={f.left} x2={f.right} y1={f.bottom} y2={f.bottom} />
        <line x1={f.left} x2={f.left} y1={f.top} y2={f.bottom} />
        {xLabel ? (
          <text x={f.right} y={f.bottom - 6} textAnchor="end" className="atlas-axis-label">
            {xLabel}
          </text>
        ) : null}
        {yLabel ? (
          <text x={f.left + 6} y={f.top + 12} className="atlas-axis-label">
            {yLabel}
          </text>
        ) : null}
      </g>
      {children}
    </svg>
  );
}

/** Keeps marks such as fitted lines inside the plotting area, however far they run. */
export function ClipArea({ frame, children }: { readonly frame: Frame; readonly children: ReactNode }) {
  const id = useId();
  return (
    <>
      <clipPath id={id}>
        <rect x={frame.left} y={frame.top} width={frame.right - frame.left} height={frame.bottom - frame.top} />
      </clipPath>
      <g clipPath={`url(#${id})`}>{children}</g>
    </>
  );
}

/** A fitted line y = a·x + b drawn from x0 to x1; `kind` is the class that gives it its colour and dash. */
export function FitLine({
  frame,
  line,
  x0,
  x1,
  kind,
}: {
  readonly frame: Frame;
  readonly line: Line;
  readonly x0: number;
  readonly x1: number;
  readonly kind: string;
}) {
  return (
    <line
      x1={frame.x(x0)}
      y1={frame.y(predict(line, x0))}
      x2={frame.x(x1)}
      y2={frame.y(predict(line, x1))}
      className={`atlas-line ${kind}`}
    />
  );
}

export interface LegendItem {
  /** Class of the swatch, which carries the mark's colour and dash. */
  readonly cls: string;
  readonly label: string;
}

export function Legend({ items }: { readonly items: readonly LegendItem[] }) {
  return (
    <ul className="atlas-legend m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-2">
          <span className={`atlas-swatch ${item.cls}`} aria-hidden="true" />
          {item.label}
        </li>
      ))}
    </ul>
  );
}
