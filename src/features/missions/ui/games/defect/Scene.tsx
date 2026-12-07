import { useId } from 'react';
import { fill } from '@shared/lib/template';
import {
  reported,
  SCENE_HEIGHT as H,
  SCENE_WIDTH as W,
  type Detection,
  type Disc,
  type Scene,
} from '../../../domain/defect';

/** The cropped view: the line and every label, without empty sky at the edges. */
const VIEW = { x: 40, y: 60, w: 710, h: 310 } as const;
const BOX = { w: 64, h: 26 } as const;
const LABEL_CHAR = 6.6;

const HILLS = (() => {
  const points: string[] = [];
  for (let x = 0; x <= W; x += 20) {
    points.push(`L${String(x)} ${(H - 46 - Math.sin(x / 70) * 14 - Math.sin(x / 23) * 4).toFixed(1)}`);
  }
  return `M0 ${String(H)} ${points.join(' ')} L${String(W)} ${String(H)} Z`;
})();

const LATTICE = (() => {
  const parts: string[] = [];
  for (let k = 30; k < W - 30; k += 22) {
    parts.push(`M${String(k)} 85 L${String(k + 11)} 104 L${String(k + 22)} 85`);
  }
  return parts.join(' ');
})();

export interface SceneProps {
  readonly scene: Scene;
  readonly marked: ReadonlySet<number>;
  readonly revealed: boolean;
  readonly threshold: number;
  readonly label: string;
  readonly discLabel: string;
  readonly onToggle: (index: number) => void;
}

const pct = (value: number, size: number) => `${String((value / size) * 100)}%`;
/** Joins SVG path or attribute tokens with spaces. */
const sv = (...parts: readonly (string | number)[]): string => parts.join(' ');

function Damage({ disc, kind, sky }: { readonly disc: Disc; readonly kind: Detection['kind']; readonly sky: string }) {
  const { x, y } = disc;
  if (kind === 'crack') {
    return (
      <g fill="none">
        <path d={sv('M', x - 15, y - 3, 'l7 4l5 -3l7 5l8 -2')} className="stroke-abyss" strokeWidth={1.4} />
        <path d={sv('M', x - 14, y - 2, 'l7 4')} className="stroke-white/35" strokeWidth={0.6} />
      </g>
    );
  }
  if (kind === 'burn') {
    return <ellipse cx={x + 7} cy={y + 1} rx={15} ry={7} fill={`url(#${sky}-burn)`} />;
  }
  if (kind === 'shed') {
    return (
      <g>
        <path
          d={sv('M', x + 8, y - 9, 'H', x + 27, 'V', y + 9, 'H', x + 15, 'L', x + 18, y + 3, 'L', x + 11, y - 1, 'Z')}
          fill={`url(#${sky}-sky)`}
        />
        <path
          d={sv('M', x + 8, y - 8, 'L', x + 11, y - 1, 'L', x + 18, y + 3, 'L', x + 15, y + 8)}
          fill="none"
          className="stroke-abyss/70"
        />
      </g>
    );
  }
  return null;
}

function Insulator({
  disc,
  kind,
  ids,
}: {
  readonly disc: Disc;
  readonly kind: Detection['kind'];
  readonly ids: string;
}) {
  const { x, y } = disc;
  return (
    <g>
      <rect x={x - 5} y={y - 8} width={10} height={7} className="fill-dim" />
      <ellipse cx={x} cy={y} rx={26} ry={8} fill={`url(#${ids}-glass)`} className="stroke-abyss/55" />
      <ellipse
        cx={x - 9}
        cy={y - 3}
        rx={9}
        ry={2}
        transform={`rotate(${sv(-6, x - 9, y - 3)})`}
        className="fill-white/35"
      />
      <Damage disc={disc} kind={kind} sky={ids} />
    </g>
  );
}

function Backdrop({ scene, ids }: { readonly scene: Scene; readonly ids: string }) {
  return (
    <g>
      <rect width={W} height={H} fill={`url(#${ids}-sky)`} />
      {scene.clouds.map((c) => (
        <ellipse key={sv(c.x, c.y)} cx={c.x} cy={c.y} rx={c.r} ry={c.r * 0.35} fill={`url(#${ids}-cloud)`} />
      ))}
      <path d={HILLS} className="fill-ink/35" />
      <rect x={30} y={78} width={W - 60} height={7} className="fill-dim" />
      <rect x={30} y={104} width={W - 60} height={6} className="fill-dim" />
      <path d={LATTICE} fill="none" className="stroke-dim" strokeWidth={2} />
      <path d={sv('M0 352Q', W / 2, 366, W, 352)} fill="none" className="stroke-abyss" strokeWidth={2.5} />
    </g>
  );
}

function Defs({ ids }: { readonly ids: string }) {
  return (
    <defs>
      <linearGradient id={`${ids}-sky`} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={H}>
        <stop offset={0} style={{ stopColor: 'var(--color-sky)' }} />
        <stop offset={0.6} style={{ stopColor: 'var(--color-ice)' }} />
        <stop offset={1} style={{ stopColor: 'var(--color-fg)' }} />
      </linearGradient>
      <radialGradient id={`${ids}-cloud`}>
        <stop offset={0} style={{ stopColor: 'var(--color-white)', stopOpacity: 0.55 }} />
        <stop offset={1} style={{ stopColor: 'var(--color-white)', stopOpacity: 0 }} />
      </radialGradient>
      <linearGradient id={`${ids}-glass`}>
        <stop offset={0} style={{ stopColor: 'var(--color-ink)' }} />
        <stop offset={0.35} style={{ stopColor: 'var(--color-teal)' }} />
        <stop offset={0.55} style={{ stopColor: 'var(--color-ice)' }} />
        <stop offset={1} style={{ stopColor: 'var(--color-ink)' }} />
      </linearGradient>
      <radialGradient id={`${ids}-burn`}>
        <stop offset={0} style={{ stopColor: 'var(--color-abyss)', stopOpacity: 0.95 }} />
        <stop offset={0.6} style={{ stopColor: 'var(--color-ink)', stopOpacity: 0.55 }} />
        <stop offset={1} style={{ stopColor: 'var(--color-ink)', stopOpacity: 0 }} />
      </radialGradient>
    </defs>
  );
}

function ModelBox({ disc, label }: { readonly disc: Disc; readonly label: string | null }) {
  const x = disc.x - BOX.w / 2;
  const y = disc.y - BOX.h / 2;
  if (label === null) {
    return (
      <rect
        x={x}
        y={y}
        width={BOX.w}
        height={BOX.h}
        fill="none"
        className="stroke-white"
        strokeWidth={2}
        strokeDasharray="4 3"
      />
    );
  }
  return (
    <g>
      <rect x={x} y={y} width={BOX.w} height={BOX.h} fill="none" className="stroke-flare" strokeWidth={2} />
      <rect x={x} y={y - 15} width={label.length * LABEL_CHAR + 10} height={15} className="fill-flare" />
      <text x={x + 5} y={y - 4} fontSize={11} className="fill-abyss font-mono font-semibold">
        {label}
      </text>
    </g>
  );
}

function Strings({ scene }: { readonly scene: Scene }) {
  const columns = [...new Set(scene.discs.map((d) => d.x))];
  const ys = scene.discs.map((d) => d.y);
  const top = Math.min(...ys);
  const bottom = Math.max(...ys);
  return columns.map((x) => (
    <g key={x} className="stroke-ink" strokeWidth={3}>
      <path d={sv('M', x, 110, 'V', top - 6)} />
      <path d={sv('M', x, bottom + 6, 'V356')} />
      <rect x={x - 9} y={350} width={18} height={8} className="fill-ink" stroke="none" />
    </g>
  ));
}

function Overlay({ scene, marked, revealed, discLabel, onToggle }: Omit<SceneProps, 'threshold' | 'label'>) {
  return scene.discs.map((disc, index) => (
    <button
      key={sv(disc.x, disc.y)}
      type="button"
      className="absolute cursor-crosshair border-0 bg-transparent p-0 disabled:cursor-default"
      style={{
        left: pct(disc.x - BOX.w / 2 - VIEW.x, VIEW.w),
        top: pct(disc.y - BOX.h / 2 - VIEW.y, VIEW.h),
        width: pct(BOX.w, VIEW.w),
        height: pct(BOX.h, VIEW.h),
      }}
      aria-label={fill(discLabel, { string: String(disc.string), disc: String(disc.disc) })}
      aria-pressed={marked.has(index)}
      disabled={revealed}
      onClick={() => {
        onToggle(index);
      }}
    />
  ));
}

/** The drawn power line; each insulator is a real toggle button laid over the picture. */
export function PowerLine(props: SceneProps) {
  const { scene, marked, revealed, threshold } = props;
  const ids = useId().replace(/[^\w-]/g, '');
  const kinds = new Map(scene.defects.map((d) => [d.index, d.kind]));
  const truth = revealed ? scene.defects : [];
  const boxes = revealed ? reported(scene, threshold) : [];
  return (
    <div className="overflow-x-auto">
      <div role="group" aria-label={props.label} className="relative min-w-[38rem]">
        <svg viewBox={sv(VIEW.x, VIEW.y, VIEW.w, VIEW.h)} className="block h-auto w-full" aria-hidden="true">
          <Defs ids={ids} />
          <Backdrop scene={scene} ids={ids} />
          <Strings scene={scene} />
          {scene.discs.map((disc, i) => (
            <Insulator key={sv(disc.x, disc.y)} disc={disc} kind={kinds.get(i) ?? null} ids={ids} />
          ))}
          {[...marked].map((i) => {
            const d = scene.discs[i];
            return d ? (
              <g key={i} fill="none">
                <circle cx={d.x} cy={d.y} r={15} className="stroke-white" strokeWidth={4} />
                <circle cx={d.x} cy={d.y} r={15} className="stroke-signal" strokeWidth={2} />
              </g>
            ) : null;
          })}
          {truth.map((d) => {
            const disc = scene.discs[d.index];
            return disc ? <ModelBox key={sv('r', d.index)} disc={disc} label={null} /> : null;
          })}
          {boxes.map((d) => {
            const disc = scene.discs[d.index];
            return disc ? (
              <ModelBox key={sv('m', d.index)} disc={disc} label={`${d.label} ${d.conf.toFixed(2)}`} />
            ) : null;
          })}
        </svg>
        <Overlay {...props} />
      </div>
    </div>
  );
}
