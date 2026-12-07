import { seeded } from '@shared/lib/random';
export type DefectKind = 'crack' | 'burn' | 'shed';

export interface LineConfig {
  readonly line: {
    readonly strings: number;
    readonly discs: number;
    readonly x0: number;
    readonly dx: number;
    readonly y0: number;
    readonly dy: number;
  };
  readonly defects: {
    readonly count: number;
    readonly confidence: readonly [number, number];
    readonly kinds: readonly { readonly id: DefectKind; readonly label: string }[];
  };
  readonly falseAlarms: {
    readonly count: number;
    readonly confidence: readonly [number, number];
    readonly label: string;
  };
  readonly clouds: number;
}

export interface Disc {
  readonly x: number;
  readonly y: number;
  /** 1-based position on the line, for labels. */
  readonly string: number;
  readonly disc: number;
}

export interface Detection {
  readonly index: number;
  readonly conf: number;
  readonly label: string;
  /** The drawn damage; null for a false alarm on a healthy disc. */
  readonly kind: DefectKind | null;
}

export interface Cloud {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

export interface Scene {
  readonly discs: readonly Disc[];
  readonly defects: readonly Detection[];
  readonly falseAlarms: readonly Detection[];
  readonly clouds: readonly Cloud[];
}

export interface Counts {
  readonly tp: number;
  readonly fp: number;
  readonly fn: number;
}

export interface Scores {
  readonly precision: number;
  readonly recall: number;
  readonly f1: number;
}

export const SCENE_WIDTH = 760;
export const SCENE_HEIGHT = 380;

const between = (rand: () => number, [lo, hi]: readonly [number, number]): number => lo + rand() * (hi - lo);
const confidence = (rand: () => number, range: readonly [number, number]): number =>
  Math.round(between(rand, range) * 100) / 100;

function shuffled(count: number, rand: () => number): number[] {
  return Array.from({ length: count }, (_, i) => ({ i, key: rand() }))
    .sort((a, b) => a.key - b.key)
    .map(({ i }) => i);
}

function layout(line: LineConfig['line']): Disc[] {
  return Array.from({ length: line.strings * line.discs }, (_, i) => {
    const s = Math.floor(i / line.discs);
    const d = i % line.discs;
    return { x: line.x0 + s * line.dx, y: line.y0 + d * line.dy, string: s + 1, disc: d + 1 };
  });
}

/** A power line with randomly placed defects and false alarms; the same seed always draws the same line. */
export function generateScene(config: LineConfig, seed: number): Scene {
  const rand = seeded(seed);
  const discs = layout(config.line);
  const order = shuffled(discs.length, rand);
  const { kinds } = config.defects;
  const defects = order.slice(0, config.defects.count).map((index) => {
    const kind = kinds[Math.floor(rand() * kinds.length)];
    return {
      index,
      conf: confidence(rand, config.defects.confidence),
      label: kind?.label ?? '',
      kind: kind?.id ?? null,
    };
  });
  const falseAlarms = order
    .slice(config.defects.count, config.defects.count + config.falseAlarms.count)
    .map((index) => ({
      index,
      conf: confidence(rand, config.falseAlarms.confidence),
      label: config.falseAlarms.label,
      kind: null,
    }));
  const clouds = Array.from({ length: config.clouds }, () => ({
    x: between(rand, [40, SCENE_WIDTH - 40]),
    y: between(rand, [20, 110]),
    r: between(rand, [60, 130]),
  }));
  return { discs, defects, falseAlarms, clouds };
}

/** Precision, recall and F1, each 0 when its denominator is 0. */
export function scores({ tp, fp, fn }: Counts): Scores {
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  return { precision, recall, f1 };
}

/** The model's boxes that count at this threshold. */
export function reported(scene: Scene, threshold: number): Detection[] {
  return [...scene.defects, ...scene.falseAlarms].filter((d) => d.conf >= threshold);
}

export function modelCounts(scene: Scene, threshold: number): Counts {
  const tp = scene.defects.filter((d) => d.conf >= threshold).length;
  const fp = scene.falseAlarms.filter((d) => d.conf >= threshold).length;
  return { tp, fp, fn: scene.defects.length - tp };
}

/** The visitor's marked discs scored against the real defects. */
export function visitorCounts(scene: Scene, marked: ReadonlySet<number>): Counts {
  const tp = scene.defects.filter((d) => marked.has(d.index)).length;
  return { tp, fp: marked.size - tp, fn: scene.defects.length - tp };
}

export function modelWins(scene: Scene, threshold: number): boolean {
  return scores(modelCounts(scene, threshold)).f1 === 1;
}

/** A new set with the disc marked or unmarked; the old set is untouched. */
export function toggleMark(marked: ReadonlySet<number>, index: number): ReadonlySet<number> {
  const next = new Set(marked);
  if (next.has(index)) {
    next.delete(index);
  } else {
    next.add(index);
  }
  return next;
}
