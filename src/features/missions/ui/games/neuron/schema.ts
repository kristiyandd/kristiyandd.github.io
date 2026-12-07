import { z } from 'astro/zod';
import { DATASET_KINDS } from '../../../domain/neuron';

const range = z.object({ min: z.number(), max: z.number(), step: z.number().positive(), initial: z.number() });

export const neuronData = z.object({
  datasets: z.array(z.object({ kind: z.enum(DATASET_KINDS), label: z.string() })).min(1),
  initialDataset: z.enum(DATASET_KINDS),
  goalDataset: z.enum(DATASET_KINDS),
  targetAccuracy: z.number().min(0).max(1),
  points: z.number().int().positive(),
  hidden: range,
  learningRate: range,
  grid: z.number().int().positive(),
  epochsPerFrame: z.number().int().positive(),
  historyEvery: z.number().int().positive(),
  historyLength: z.number().int().positive(),
  reducedMotionFrames: z.number().int().positive(),
  text: z.object({
    datasets: z.string(),
    hidden: z.string(),
    learningRate: z.string(),
    train: z.string(),
    pause: z.string(),
    reset: z.string(),
    epoch: z.string(),
    loss: z.string(),
    accuracy: z.string(),
    empty: z.string(),
    field: z.string(),
    curve: z.string(),
  }),
});

export type NeuronData = z.infer<typeof neuronData>;
