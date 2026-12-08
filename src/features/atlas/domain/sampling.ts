/** Softmax with temperature: p_i = e^(z_i / T) / Σ e^(z_j / T). Subtracting the largest logit keeps it finite. */
export function softmax(logits: readonly number[], temperature: number): number[] {
  const scaled = logits.map((z) => z / temperature);
  const top = Math.max(...scaled);
  const weights = scaled.map((z) => Math.exp(z - top));
  const total = weights.reduce((sum, w) => sum + w, 0);
  return weights.map((w) => w / total);
}

const EPSILON = 1e-9;

/**
 * The nucleus for top-p: the smallest set of the most likely words whose probabilities add up to top-p or more.
 * Returns the indices of the words kept, most likely first.
 */
export function nucleus(probs: readonly number[], topP: number): number[] {
  const order = probs.map((p, i) => ({ p, i })).sort((a, b) => b.p - a.p || a.i - b.i);
  const kept: number[] = [];
  let mass = 0;
  for (const { p, i } of order) {
    kept.push(i);
    mass += p;
    if (mass >= topP - EPSILON) {
      break;
    }
  }
  return kept;
}

/** Shannon entropy in bits: 0 when one word is certain, log₂ n when n words are equally likely. */
export function entropyBits(probs: readonly number[]): number {
  return probs.reduce((sum, p) => (p > 0 ? sum - p * Math.log2(p) : sum), 0);
}

export interface Word {
  readonly word: string;
  /** Probability after temperature, before the nucleus cut. */
  readonly tempered: number;
  /** Probability the sampler actually uses: renormalised inside the nucleus, 0 outside it. */
  readonly final: number;
  readonly kept: boolean;
}

export interface SamplingReport {
  readonly words: readonly Word[];
  readonly kept: number;
  /** Mass of the nucleus before renormalising. */
  readonly mass: number;
  readonly top: number;
  readonly entropy: number;
}

/** What the sampler draws from at one temperature and top-p. */
export function samplingReport(
  words: readonly string[],
  logits: readonly number[],
  temperature: number,
  topP: number,
): SamplingReport {
  const tempered = softmax(logits, temperature);
  const keep = new Set(nucleus(tempered, topP));
  const mass = tempered.reduce((sum, p, i) => (keep.has(i) ? sum + p : sum), 0);
  const final = tempered.map((p, i) => (keep.has(i) ? p / mass : 0));
  return {
    words: words.map((word, i) => ({
      word,
      tempered: tempered[i] ?? 0,
      final: final[i] ?? 0,
      kept: keep.has(i),
    })),
    kept: keep.size,
    mass,
    top: Math.max(...final),
    entropy: entropyBits(final),
  };
}

export type Knob = 'temperature' | 'topP';

export interface SamplingGoal {
  /** With temperature alone, the top word reaches this probability. */
  readonly top: number;
  /** With top-p alone, exactly this many words stay in the nucleus. */
  readonly kept: number;
}

export interface GoalParts {
  readonly sharp: boolean;
  readonly cut: boolean;
}

/** Which part of the goal one setting meets; only the knob being tuned counts, the other sits at its default. */
export function partsMet(report: SamplingReport, knob: Knob, goal: SamplingGoal): GoalParts {
  return {
    sharp: knob === 'temperature' && report.top >= goal.top - EPSILON,
    cut: knob === 'topP' && report.kept === goal.kept,
  };
}
