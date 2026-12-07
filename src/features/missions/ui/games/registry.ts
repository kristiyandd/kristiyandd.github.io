import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { GameProps, MissionId } from '../types';

type AnyGame = LazyExoticComponent<ComponentType<GameProps<never>>>;

/** Each game is its own chunk, loaded only when the visitor starts that mission. */
export const GAMES: Readonly<Record<MissionId, AnyGame>> = {
  search: lazy(() => import('./search/Game')),
  inject: lazy(() => import('./inject/Game')),
  defect: lazy(() => import('./defect/Game')),
  gate: lazy(() => import('./gate/Game')),
  neuron: lazy(() => import('./neuron/Game')),
};
