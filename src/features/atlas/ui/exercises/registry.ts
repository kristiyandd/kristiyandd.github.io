import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { ExerciseId, ExerciseProps } from '../types';

type AnyExercise = LazyExoticComponent<ComponentType<ExerciseProps<never>>>;

/** Each exercise is its own chunk, loaded only when the visitor opens it. */
export const EXERCISES: Readonly<Record<ExerciseId, AnyExercise>> = {
  regression: lazy(() => import('./regression/Exercise')),
  capacity: lazy(() => import('./capacity/Exercise')),
  threshold: lazy(() => import('./threshold/Exercise')),
  roc: lazy(() => import('./roc/Exercise')),
  neighbours: lazy(() => import('./neighbours/Exercise')),
  clusters: lazy(() => import('./clusters/Exercise')),
  leakage: lazy(() => import('./leakage/Exercise')),
  descent: lazy(() => import('./descent/Exercise')),
  convolution: lazy(() => import('./convolution/Exercise')),
  sampling: lazy(() => import('./sampling/Exercise')),
  chunking: lazy(() => import('./chunking/Exercise')),
  drift: lazy(() => import('./drift/Exercise')),
  logistic: lazy(() => import('./logistic/Exercise')),
  tree: lazy(() => import('./tree/Exercise')),
  forest: lazy(() => import('./forest/Exercise')),
  margin: lazy(() => import('./margin/Exercise')),
  pca: lazy(() => import('./pca/Exercise')),
  splits: lazy(() => import('./splits/Exercise')),
  minibatch: lazy(() => import('./minibatch/Exercise')),
  loss: lazy(() => import('./loss/Exercise')),
  neuron: lazy(() => import('./neuron/Exercise')),
  activation: lazy(() => import('./activation/Exercise')),
  backprop: lazy(() => import('./backprop/Exercise')),
  batchnorm: lazy(() => import('./batchnorm/Exercise')),
};
