import { describe, expect, it } from 'vitest';
import { seeded } from '@shared/lib/random';
import { idleTask } from './idle';

const copy = {
  reindex: { status: 're-indexing {short}', text: 'Re-indexing “{source}”.' },
  frame: { status: 'frame {n}: insulator {c}', text: 'Frame {n}: insulator found, confidence {c}.' },
  watch: { status: 'watching the input gate', text: 'Watching the input gate.' },
  topic: { status: 'idle, next topic: {topic}', text: 'Idle. Next topic to review: {topic}.' },
  spot: { status: 'spot-check: {short}', text: 'Spot-checking “{source}”.' },
};
const passages = [{ source: 'Skills, Evaluation and safety, a very long source name', text: 't', topic: 0 }];
const topics = ['LLM and agents', 'Computer vision'];

describe('idleTask', () => {
  const tasks = Array.from({ length: 200 }, (_, i) => idleTask(copy, passages, topics, seeded(i)));

  it('produces every kind of task, each from its own agent', () => {
    expect(new Set(tasks.map((t) => t.agent))).toEqual(
      new Set(['retriever', 'vision', 'guard', 'planner', 'evaluator']),
    );
  });

  it('names the passage a task reads, and only for the tasks that read one', () => {
    const reading = tasks.filter((t) => t.agent === 'retriever' || t.agent === 'evaluator');
    expect(reading.length).toBeGreaterThan(0);
    expect(reading.every((t) => t.focus === passages[0])).toBe(true);
    expect(tasks.filter((t) => !reading.includes(t)).every((t) => t.focus === undefined)).toBe(true);
  });

  it('fills every placeholder', () => {
    expect(tasks.some((t) => /\{\w+\}/.test(t.status + t.text))).toBe(false);
  });

  it('keeps frame numbers and confidences in their ranges', () => {
    for (const t of tasks.filter((x) => x.agent === 'vision')) {
      const [, n, c] = /Frame (\d+): insulator found, confidence ([\d.]+)\./.exec(t.text) ?? [];
      expect(Number(n)).toBeGreaterThanOrEqual(200);
      expect(Number(n)).toBeLessThan(1000);
      expect(Number(c)).toBeGreaterThanOrEqual(0.86);
      expect(Number(c)).toBeLessThanOrEqual(0.98);
    }
  });

  it('shortens long sources on the map but keeps them whole in the log', () => {
    const t = tasks.find((x) => x.agent === 'retriever');
    expect(t?.status.length).toBeLessThan(40);
    expect(t?.text).toContain(passages[0]?.source);
  });

  it('lower-cases the topic and is deterministic for a seed', () => {
    expect(tasks.find((x) => x.agent === 'planner')?.text).toMatch(
      /Next topic to review: (llm and agents|computer vision)\./,
    );
    expect(idleTask(copy, passages, topics, seeded(5))).toEqual(idleTask(copy, passages, topics, seeded(5)));
  });

  it('survives empty passages and topics', () => {
    expect(() => idleTask(copy, [], [], seeded(1))).not.toThrow();
  });
});
