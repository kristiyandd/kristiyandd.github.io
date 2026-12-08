import { describe, expect, it } from 'vitest';
import { entropyBits, nucleus, partsMet, samplingReport, softmax } from './sampling';

/** The same numbers as src/content/lab/atlas/sampling.yaml. */
const words = ['drone', 'crew', 'helicopter', 'robot', 'team', 'camera', 'technician', 'satellite'];
const logits = [3.2, 2.4, 1.9, 1.3, 1.0, 0.6, 0.2, -0.4];
const goal = { top: 0.9, kept: 3 };

describe('softmax', () => {
  it('sums to 1 and keeps the order of the logits', () => {
    const p = softmax(logits, 1);
    expect(p.reduce((s, v) => s + v, 0)).toBeCloseTo(1);
    expect([...p].sort((a, b) => b - a)).toEqual(p);
  });

  it('sharpens below T = 1 and flattens above it', () => {
    const top = (t: number) => softmax(logits, t)[0] ?? 0;
    expect(top(0.5)).toBeGreaterThan(top(1));
    expect(top(2)).toBeLessThan(top(1));
    expect(top(0.05)).toBeCloseTo(1, 5);
  });

  it('stays finite for large logits', () => {
    expect(softmax([1000, 999], 1)[0]).toBeCloseTo(1 / (1 + Math.exp(-1)));
  });
});

describe('nucleus', () => {
  it('keeps the smallest set of top words that reaches top-p', () => {
    expect(nucleus([0.5, 0.3, 0.2], 0.5)).toEqual([0]);
    expect(nucleus([0.5, 0.3, 0.2], 0.6)).toEqual([0, 1]);
    expect(nucleus([0.2, 0.5, 0.3], 1)).toEqual([1, 2, 0]);
  });
});

describe('entropyBits', () => {
  it('is 0 for a certain word and log2 n for n equal words', () => {
    expect(entropyBits([1, 0])).toBe(0);
    expect(entropyBits([0.25, 0.25, 0.25, 0.25])).toBeCloseTo(2);
  });
});

describe('samplingReport', () => {
  it('renormalises inside the nucleus and zeroes the rest', () => {
    const r = samplingReport(words, logits, 1, 0.7);
    expect(r.kept).toBe(3);
    expect(r.words.reduce((s, w) => s + w.final, 0)).toBeCloseTo(1);
    expect(r.words[3]?.final).toBe(0);
    expect(r.top).toBeCloseTo((r.words[0]?.tempered ?? 0) / r.mass);
  });

  it('starts at T = 1 and top-p = 1 with every word kept and no part of the goal met', () => {
    const r = samplingReport(words, logits, 1, 1);
    expect(r.kept).toBe(8);
    expect(r.top).toBeCloseTo(0.469, 3);
    expect(partsMet(r, 'temperature', goal)).toEqual({ sharp: false, cut: false });
  });

  it('meets the temperature part at T = 0.3 but not at T = 0.35', () => {
    expect(partsMet(samplingReport(words, logits, 0.3, 1), 'temperature', goal).sharp).toBe(true);
    expect(partsMet(samplingReport(words, logits, 0.35, 1), 'temperature', goal).sharp).toBe(false);
  });

  it('meets the top-p part from 0.70 to 0.80 on the slider steps', () => {
    const three = [0.65, 0.7, 0.75, 0.8, 0.85].map(
      (p) => partsMet(samplingReport(words, logits, 1, p), 'topP', goal).cut,
    );
    expect(three).toEqual([false, true, true, true, false]);
  });

  it('counts a part only for the knob being tuned', () => {
    expect(partsMet(samplingReport(words, logits, 1, 0.75), 'temperature', goal).cut).toBe(false);
    expect(partsMet(samplingReport(words, logits, 0.3, 1), 'topP', goal).sharp).toBe(false);
  });
});
