import { describe, expect, it } from 'vitest';
import { resolveDetail } from './details';

const sources = {
  pipelines: new Map([
    [
      'rag',
      {
        stages: [
          { name: 'Retrieve', hard: 'Vectors miss exact terms.', did: 'Hybrid search.' },
          { name: 'Sync', hard: 'Deleted documents keep being quoted.' },
        ],
      },
    ],
  ]),
  rounds: [
    {
      items: [
        {
          symptom: 'Slow pipeline.',
          parts: [{ title: 'How I found it', points: ['Profiled.', 'Read the flamegraph.'] }],
        },
      ],
    },
  ],
};
const labels = { hard: 'The hard part', did: 'What I did', problem: 'The problem' };

describe('resolveDetail', () => {
  it('explains a stage reference with its bottleneck and what I built', () => {
    expect(resolveDetail('rag/Retrieve', sources, labels)).toEqual([
      { title: 'The hard part', text: 'Vectors miss exact terms.' },
      { title: 'What I did', text: 'Hybrid search.' },
    ]);
  });

  it('leaves out "What I did" when the stage has none', () => {
    expect(resolveDetail('rag/Sync', sources, labels)).toHaveLength(1);
  });

  it('explains a 1-based incident reference with the problem and the first finding', () => {
    expect(resolveDetail('inc/1.1', sources, labels)).toEqual([
      { title: 'The problem', text: 'Slow pipeline.' },
      { title: 'How I found it', text: 'Profiled. Read the flamegraph.' },
    ]);
  });

  it.each(['rag/Nope', 'llm/Retrieve', 'inc/2.1', 'inc/1.9', 'inc/0.0'])('rejects "%s"', (ref) => {
    expect(() => resolveDetail(ref, sources, labels)).toThrow('Unknown');
  });
});
