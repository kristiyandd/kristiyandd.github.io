import { describe, expect, it } from 'vitest';
import type { Passage } from './corpus';
import { evaluate, visitorPath } from './evaluate';
import { createSearchIndex } from './search';

const passages: Passage[] = [
  { source: 'HubKonnect', text: 'LangGraph agents on AWS AgentCore with Bedrock models.', topic: 0 },
  { source: 'Pontech', text: 'YOLO object detection for drone power-line inspection.', topic: 2 },
  { source: 'NETMAIL', text: 'Java converter that processed a 10 TB mail backlog.', topic: 5 },
];
const index = createSearchIndex(passages, { synonyms: {}, stopwords: [] });
const search = (q: string) => index.search(q).hits;

describe('evaluate', () => {
  it('counts a question as answered when its first hit is acceptable, and ranks the rest', () => {
    const report = evaluate(search, [
      { q: 'LangGraph agents', accept: ['HubKonnect'] },
      { q: 'detection backlog', accept: ['NETMAIL'] },
      { q: 'kubernetes', accept: ['HubKonnect'] },
    ]);
    expect(report.cases.map((c) => c.rank)).toEqual([1, 2, null]);
    expect(report.cases[2]?.answeredFrom).toBeNull();
    expect(report.hitAt1).toBeCloseTo(1 / 3, 10);
    expect(report.hitAtTop).toBeCloseTo(2 / 3, 10);
    expect(report.mrr).toBeCloseTo((1 + 1 / 2 + 0) / 3, 10);
  });

  it('counts a question that is answered some other way as finding nothing', () => {
    const planner = { plan: () => ({ outcome: { kind: 'route', target: 'skills', label: 'skills' } as const }) };
    expect(evaluate(visitorPath(planner), [{ q: 'LangGraph agents', accept: ['HubKonnect'] }]).hitAtTop).toBe(0);
  });

  it('reports nothing as answered for an empty question list', () => {
    expect(evaluate(search, [])).toMatchObject({ hitAt1: 0, hitAtTop: 0, mrr: 0 });
  });
});
