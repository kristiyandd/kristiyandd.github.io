import type { GlossaryEntry } from '../domain/glossary';

export interface Stage {
  readonly name: string;
  readonly how?: string | undefined;
  readonly hard: string;
  readonly did?: string | undefined;
  readonly mission?: string | undefined;
  readonly example?: string | undefined;
}

export interface Phase {
  readonly name: string;
  readonly cadence: string;
  readonly from: number;
  readonly to: number;
  readonly result: string;
}

export interface DeepLabels {
  readonly hint: string;
  readonly trace: string;
  readonly stop: string;
  readonly stageOf: string;
  readonly how: string;
  readonly example: string;
  readonly hard: string;
  readonly did: string;
  readonly terms: string;
  readonly mission: string;
  readonly play: string;
  readonly stages: string;
  readonly missionMark: string;
}

export interface DeepDiveProps {
  readonly stages: readonly Stage[];
  readonly phases: readonly Phase[];
  readonly glossary: readonly GlossaryEntry[];
  readonly example: string;
  readonly tracePhase: string;
  readonly labels: DeepLabels;
}
