import type { AgentId } from './run';

/** One note: when it starts (s), how long it lasts (s), its pitch (Hz), shape and loudness (0 to 1). */
export interface Tone {
  readonly at: number;
  readonly duration: number;
  readonly freq: number;
  readonly wave: 'sine' | 'triangle' | 'square' | 'sawtooth';
  readonly gain: number;
}

export type Cue = { readonly kind: 'tick'; readonly agent: AgentId } | { readonly kind: 'answer' | 'alert' | 'match' };

/** Each agent ticks on its own note of a pentatonic scale, so a run sounds like a small phrase. */
const AGENT_NOTE: Readonly<Record<AgentId, number>> = {
  guard: 392,
  planner: 440,
  retriever: 523.25,
  evaluator: 587.33,
  vision: 659.25,
};

/** The notes for a cue: a soft tick per agent step, a rising chord for an answer or a match, a low buzz on alert. */
export function tonesOf(cue: Cue): readonly Tone[] {
  switch (cue.kind) {
    case 'tick':
      return [{ at: 0, duration: 0.07, freq: AGENT_NOTE[cue.agent], wave: 'sine', gain: 0.05 }];
    case 'answer':
      return [523.25, 659.25, 783.99].map((freq, i) => ({
        at: i * 0.07,
        duration: 0.5,
        freq,
        wave: 'sine',
        gain: 0.05,
      }));
    case 'match':
      return [392, 523.25, 659.25, 1046.5].map((freq, i) => ({
        at: i * 0.09,
        duration: 0.6,
        freq,
        wave: 'triangle',
        gain: 0.045,
      }));
    case 'alert':
      return [
        { at: 0, duration: 0.18, freq: 110, wave: 'sawtooth', gain: 0.04 },
        { at: 0.22, duration: 0.18, freq: 98, wave: 'sawtooth', gain: 0.04 },
      ];
  }
}
