import { describe, expect, it } from 'vitest';
import { tonesOf } from './sound';

describe('tonesOf', () => {
  it('gives each agent its own short, quiet tick', () => {
    const [guard] = tonesOf({ kind: 'tick', agent: 'guard' });
    const [planner] = tonesOf({ kind: 'tick', agent: 'planner' });
    expect(guard?.freq).not.toBe(planner?.freq);
    expect(guard?.duration).toBeLessThan(0.1);
  });

  it('rises for an answer and a match, and sounds low on an alert', () => {
    const answer = tonesOf({ kind: 'answer' }).map((t) => t.freq);
    expect(answer).toEqual([...answer].sort((a, b) => a - b));
    expect(tonesOf({ kind: 'match' }).length).toBeGreaterThan(answer.length);
    expect(Math.max(...tonesOf({ kind: 'alert' }).map((t) => t.freq))).toBeLessThan(200);
  });

  it('stays quiet: no tone is louder than a tenth', () => {
    const all = (['answer', 'alert', 'match'] as const).flatMap((kind) => tonesOf({ kind }));
    expect(Math.max(...all.map((t) => t.gain))).toBeLessThanOrEqual(0.1);
  });
});
