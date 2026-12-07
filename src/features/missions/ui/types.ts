export type MissionId = 'search' | 'inject' | 'defect' | 'gate' | 'neuron';

export const MISSION_IDS: readonly MissionId[] = ['search', 'inject', 'defect', 'gate', 'neuron'];

/**
 * Every game receives its own validated data and reports a win once. The win message is a template in content;
 * the game passes the live values it needs, such as the threshold that won.
 */
export interface GameProps<T> {
  readonly data: T;
  readonly onWin: (values?: Readonly<Record<string, string>>) => void;
}

export interface MissionView {
  readonly id: MissionId;
  readonly n: string;
  readonly concept: string;
  readonly title: string;
  readonly time: string;
  readonly project: string;
  readonly blurb: string;
  readonly idea: string;
  readonly steps: readonly string[];
  readonly used: string;
  readonly goal: string;
  readonly win: string;
  readonly data: unknown;
}

export interface MissionLabels {
  readonly mission: string;
  readonly idea: string;
  readonly how: string;
  readonly used: string;
  readonly goal: string;
  readonly done: string;
  readonly pick: string;
}
