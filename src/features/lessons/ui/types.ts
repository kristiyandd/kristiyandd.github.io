import type { Detail } from '../domain/details';

export interface StepView {
  readonly text: string;
  readonly details?: readonly Detail[];
}

export interface AlternativesView {
  readonly byData: readonly { data: string; choice: string }[];
  readonly howIDecide: string;
  readonly groups: readonly {
    name: string;
    items: readonly { tool: string; used: boolean; useWhen: string; skipWhen: string }[];
  }[];
}

export interface ChecklistView {
  readonly title: string;
  readonly gains: readonly string[];
  readonly against: readonly string[];
  readonly codeItem: string;
  readonly conflict: { readonly gain: string; readonly against: string; readonly note: string };
  readonly verdicts: Readonly<Record<'code' | 'empty' | 'single' | 'borderline' | 'pays' | 'weak', string>>;
}

export interface CardView {
  readonly title: string;
  readonly problem: string;
  readonly steps: readonly StepView[];
  readonly whereLabel?: string | undefined;
  readonly where: string;
  readonly mission?: string | undefined;
  readonly incident?: string | undefined;
  readonly alternatives?: AlternativesView | undefined;
  readonly checklist?: ChecklistView | undefined;
  readonly source?: { readonly name: string; readonly url: string } | undefined;
}

export interface LessonView {
  readonly name: string;
  readonly cards: readonly CardView[];
}

export interface LessonLabels {
  readonly lesson: string;
  readonly cards: string;
  readonly brand: string;
  readonly kicker: string;
  readonly whereDefault: string;
  readonly footerLeft: string;
  readonly footerRight: string;
  readonly play: string;
  readonly incident: string;
  readonly previous: string;
  readonly next: string;
  readonly storyLabel: string;
  readonly stop: string;
  readonly roledescription: string;
  readonly alternatives: { summary: string; byData: string; useWhen: string; skipWhen: string; used: string };
  readonly checklist: { gains: string; against: string };
}

export interface LessonsProps {
  readonly lessons: readonly LessonView[];
  readonly labels: LessonLabels;
}
