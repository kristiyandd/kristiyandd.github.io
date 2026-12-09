import type { AtlasCopy } from '@shared/content/atlas';

export type ExerciseId =
  | 'regression'
  | 'capacity'
  | 'threshold'
  | 'roc'
  | 'neighbours'
  | 'clusters'
  | 'leakage'
  | 'descent'
  | 'convolution'
  | 'sampling'
  | 'chunking'
  | 'drift'
  | 'logistic'
  | 'tree'
  | 'forest'
  | 'margin'
  | 'pca'
  | 'splits'
  | 'minibatch'
  | 'loss'
  | 'neuron'
  | 'activation'
  | 'backprop'
  | 'batchnorm';

export const EXERCISE_IDS: readonly ExerciseId[] = [
  'regression',
  'capacity',
  'threshold',
  'roc',
  'neighbours',
  'clusters',
  'leakage',
  'descent',
  'convolution',
  'sampling',
  'chunking',
  'drift',
  'logistic',
  'tree',
  'forest',
  'margin',
  'pca',
  'splits',
  'minibatch',
  'loss',
  'neuron',
  'activation',
  'backprop',
  'batchnorm',
];

/** Every exercise receives its own validated data and reports reaching its goal; the win text is a content template. */
export interface ExerciseProps<T> {
  readonly data: T;
  readonly onWin: (values?: Readonly<Record<string, string>>) => void;
}

export interface TopicView {
  readonly id: ExerciseId;
  readonly theme: string;
  readonly title: string;
  readonly blurb: string;
  readonly idea: string;
  readonly practice: readonly { readonly text: string; readonly source: string; readonly url: string }[];
  readonly mistake: string;
  readonly measure: string;
  readonly used?: string | undefined;
  readonly goal: string;
  readonly win: string;
  readonly data: unknown;
}

export type AtlasLabels = AtlasCopy['labels'];

export interface ThemeView {
  readonly id: string;
  readonly name: string;
  readonly topics: readonly TopicView[];
}
