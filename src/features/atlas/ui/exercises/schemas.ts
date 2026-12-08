import type { z } from 'astro/zod';
import type { ExerciseId } from '../types';
import { capacityData } from './capacity/schema';
import { chunkingData } from './chunking/schema';
import { clustersData } from './clusters/schema';
import { convolutionData } from './convolution/schema';
import { descentData } from './descent/schema';
import { driftData } from './drift/schema';
import { leakageData } from './leakage/schema';
import { neighboursData } from './neighbours/schema';
import { regressionData } from './regression/schema';
import { rocData } from './roc/schema';
import { samplingData } from './sampling/schema';
import { thresholdData } from './threshold/schema';

/** Build-time validation of each exercise's data block; a malformed exercise fails the build. */
export const EXERCISE_SCHEMAS: Readonly<Record<ExerciseId, z.ZodType>> = {
  regression: regressionData,
  capacity: capacityData,
  threshold: thresholdData,
  roc: rocData,
  neighbours: neighboursData,
  clusters: clustersData,
  leakage: leakageData,
  descent: descentData,
  convolution: convolutionData,
  sampling: samplingData,
  chunking: chunkingData,
  drift: driftData,
};
