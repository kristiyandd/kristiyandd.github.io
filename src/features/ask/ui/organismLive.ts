import { SIZE, type Mood, type Point } from '../domain/agentMap';
import {
  MATCH_SECONDS,
  RIPPLE_SECONDS,
  directionTo,
  fitArcAt,
  listenStrength,
  orbitsAt,
  packetProgress,
  packetRoute,
  rippleAt,
  shieldPresence,
  sweepAngle,
  type Ripple,
} from '../domain/boardFx';
import type { FitLevel } from '../domain/match';
import { INTRUDERS_SECONDS, intrudersAt, wavesAt, wavesDone, type Intruder, type Wave } from '../domain/organism';
import type { Effects, Palette } from './drawEffects';

/** How a question ended, as the board shows it: an answer travelling out, or a job match circling the core. */
export type BoardResult =
  | { readonly kind: 'answer'; readonly from: Point; readonly via: readonly Point[] }
  | { readonly kind: 'match'; readonly levels: readonly FitLevel[]; readonly pct: number; readonly level: FitLevel };

/** Which traces matter right now, as indices into the trace list (-1 for none), and what the board reacts to. */
export interface OrganismState {
  /** The agent at work; a change from one agent to another sends a hand-off along the arc between them. */
  readonly active: number;
  /** The trace that runs hot: the working agent's, or the one the visitor points at. */
  readonly hot: number;
  /** The guard's trace while it holds a question; every other trace dims. */
  readonly gate: number;
  readonly mood: Mood;
  /** True while the retriever searches the memory ring. */
  readonly searching: boolean;
  /** Keystrokes typed into the console so far; each new one makes the board listen. */
  readonly typed: number;
  readonly result: BoardResult | null;
}

export interface Live extends OrganismState {
  color: string;
  palette: Palette;
  spread: number;
  /** When the core began to answer (ms), and after how many seconds it stopped; null when no ring is out. */
  waveFrom: number | null;
  waveStop: number;
  handoffs: readonly { from: Point; to: Point; start: number }[];
  /** When the last attack landed (ms); null once its streaks have all broken on the shield. */
  alertFrom: number | null;
  /** When the visitor last typed (ms), the keystrokes still rippling out, and the side the console is on. */
  typedAt: number | null;
  keys: readonly number[];
  /** Words read aloud so far, and when each recent one left the core as a ring (ms). */
  words: number;
  beats: readonly number[];
  towards: Point;
  searchFrom: number | null;
  resultFrom: number | null;
  /** The way the current answer travels, out of the core towards the console. */
  route: readonly Point[] | null;
}

export function freshLive(): Live {
  return {
    active: -1,
    hot: -1,
    gate: -1,
    mood: 'idle',
    searching: false,
    typed: 0,
    words: 0,
    result: null,
    color: '',
    palette: { strong: '', partial: '', gap: '', alert: '' },
    spread: 1,
    waveFrom: null,
    waveStop: Number.POSITIVE_INFINITY,
    handoffs: [],
    alertFrom: null,
    typedAt: null,
    keys: [],
    beats: [],
    towards: [0, 0],
    searchFrom: null,
    resultFrom: null,
    route: null,
  };
}

/** The side of the board the console sits on, from the page layout; [0, 0] when there is no console. */
export function consoleSide(canvas: HTMLCanvasElement): Point {
  const target = document.querySelector('[data-console]')?.getBoundingClientRect();
  const board = canvas.getBoundingClientRect();
  if (!target || board.width === 0) {
    return [0, 0];
  }
  const x = ((target.left + target.width / 2 - board.left) / board.width) * SIZE;
  const y = ((target.top + target.height / 2 - board.top) / board.height) * SIZE;
  return directionTo([x, y]);
}

/** The attack's streaks at `now`; forgets the attack once the last one has flashed out. */
export function attackOf(l: Live, now: number): readonly Intruder[] {
  if (l.alertFrom === null) {
    return [];
  }
  const elapsed = Math.max(now - l.alertFrom, 0) / 1000;
  if (elapsed >= INTRUDERS_SECONDS + 1) {
    l.alertFrom = null;
    return [];
  }
  return elapsed < INTRUDERS_SECONDS ? intrudersAt(elapsed) : [];
}

/** The answer rings out at `now`; forgets the answer once its last ring has faded. */
export function ringsOf(l: Live, now: number): readonly Wave[] {
  if (l.waveFrom === null) {
    return [];
  }
  const elapsed = (now - l.waveFrom) / 1000;
  if (wavesDone(elapsed, l.waveStop)) {
    l.waveFrom = null;
    return [];
  }
  return wavesAt(elapsed, l.waveStop);
}

/** Sends work along the arc when a different agent takes over. */
export function noteHandoff(l: Live, traces: readonly (readonly Point[])[], active: number, now: number): void {
  const from = traces[l.active]?.at(-1);
  const to = traces[active]?.at(-1);
  if (from && to && l.active !== active) {
    l.handoffs = [...l.handoffs, { from, to, start: now }];
  }
}

/** Starts the answer rings when the core begins to answer, and stops new ones when it is done. */
export function noteWaves(l: Live, mood: Mood, now: number): void {
  if (mood === 'speak' && l.mood !== 'speak') {
    l.waveFrom = now;
    l.waveStop = Number.POSITIVE_INFINITY;
  } else if (mood !== 'speak' && l.mood === 'speak' && l.waveFrom !== null) {
    l.waveStop = (now - l.waveFrom) / 1000;
  }
}

function noteResult(l: Live, result: BoardResult | null, now: number, side: () => Point): void {
  l.resultFrom = result ? now : null;
  if (result) {
    l.towards = side();
  }
  l.route = result?.kind === 'answer' ? packetRoute(result.from, result.via, l.towards) : null;
}

/** Notes what changed since the last render: a keystroke, a search starting, a new result, an attack. */
export function noteChanges(l: Live, next: OrganismState, now: number, side: () => Point): void {
  if (next.typed !== l.typed && next.typed > 0) {
    if (listening(l, now) === 0) {
      l.towards = side();
    }
    l.typedAt = now;
    l.keys = [...l.keys.filter((k) => now - k < RIPPLE_SECONDS * 1000), now];
  }
  if (!next.searching) {
    l.searchFrom = null;
  } else if (!l.searching) {
    l.searchFrom = now;
  }
  if (next.result !== l.result) {
    noteResult(l, next.result, now, side);
  }
  if (next.mood === 'alert' && l.mood !== 'alert') {
    l.alertFrom = now;
  }
}

/** The answer packet and the job match orbits, `since` seconds after the result came in. */
function resultFx(l: Live, since: number): Pick<Effects, 'packet' | 'orbits' | 'arc'> {
  const result = since >= 0 ? l.result : null;
  if (result?.kind === 'answer') {
    const t = packetProgress(since);
    return { packet: l.route && t !== null ? { route: l.route, t } : null, orbits: [], arc: null };
  }
  if (result?.kind !== 'match' || since >= MATCH_SECONDS) {
    return { packet: null, orbits: [], arc: null };
  }
  const arc = fitArcAt(result.pct, since);
  return { packet: null, orbits: orbitsAt(result.levels, since), arc: arc ? { ...arc, level: result.level } : null };
}

/** Everything the board shows on top of its everyday life at `now`, given where the memory dots are. */
export function effectsOf(l: Live, now: number, dots: readonly Point[]): Effects {
  const seconds = (from: number | null) => (from === null ? -1 : (now - from) / 1000);
  const attack = seconds(l.alertFrom);
  const search = seconds(l.searchFrom);
  return {
    towards: l.towards,
    ripples: l.keys.map((k) => rippleAt((now - k) / 1000)).filter((r): r is Ripple => r !== null),
    beats: l.beats.map((b) => rippleAt((now - b) / 1000)).filter((r): r is Ripple => r !== null),
    radar: search >= 0 ? sweepAngle(search) : null,
    dots,
    shield: attack >= 0 ? { presence: shieldPresence(attack, INTRUDERS_SECONDS), intruders: attackOf(l, now) } : null,
    palette: l.palette,
    ...resultFx(l, seconds(l.resultFrom)),
  };
}

/** Sends a ring out of the core for each new word read aloud; read from a ref each frame, not from props. */
export function noteWords(l: Live, words: number, now: number): void {
  if (words !== l.words) {
    l.words = words;
    l.beats = [...l.beats.filter((b) => now - b < RIPPLE_SECONDS * 1000), now];
  }
}

/** How hard the cloud leans towards the console right now. */
export function listening(l: Live, now: number): number {
  return l.typedAt === null ? 0 : listenStrength((now - l.typedAt) / 1000);
}
