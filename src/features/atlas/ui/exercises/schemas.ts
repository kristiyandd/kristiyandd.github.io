import type { z } from 'astro/zod';
import type { ExerciseId } from '../types';
import { activationData } from './activation/schema';
import { backpropData } from './backprop/schema';
import { batchnormData } from './batchnorm/schema';
import { capacityData } from './capacity/schema';
import { chunkingData } from './chunking/schema';
import { clustersData } from './clusters/schema';
import { convolutionData } from './convolution/schema';
import { descentData } from './descent/schema';
import { driftData } from './drift/schema';
import { forestData } from './forest/schema';
import { leakageData } from './leakage/schema';
import { logisticData } from './logistic/schema';
import { lossData } from './loss/schema';
import { marginData } from './margin/schema';
import { minibatchData } from './minibatch/schema';
import { neighboursData } from './neighbours/schema';
import { neuronData } from './neuron/schema';
import { pcaData } from './pca/schema';
import { regressionData } from './regression/schema';
import { rocData } from './roc/schema';
import { samplingData } from './sampling/schema';
import { splitsData } from './splits/schema';
import { thresholdData } from './threshold/schema';
import { treeData } from './tree/schema';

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
  logistic: logisticData,
  tree: treeData,
  forest: forestData,
  margin: marginData,
  pca: pcaData,
  splits: splitsData,
  minibatch: minibatchData,
  loss: lossData,
  neuron: neuronData,
  activation: activationData,
  backprop: backpropData,
  batchnorm: batchnormData,
};
