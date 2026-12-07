import type { z } from 'astro/zod';
import type { MissionId } from '../types';
import { defectData } from './defect/schema';
import { gateData } from './gate/schema';
import { injectData } from './inject/schema';
import { neuronData } from './neuron/schema';
import { searchData } from './search/schema';

/** Build-time validation of each game's data block; a malformed mission fails the build. */
export const GAME_SCHEMAS: Readonly<Record<MissionId, z.ZodType>> = {
  search: searchData,
  inject: injectData,
  defect: defectData,
  gate: gateData,
  neuron: neuronData,
};
