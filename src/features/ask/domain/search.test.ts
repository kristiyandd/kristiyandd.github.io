import { describe, expect, it } from 'vitest';
import type { Passage } from './corpus';
import { createSearchIndex, matches } from './search';

const passages: Passage[] = [
  { source: 'HubKonnect', text: 'LangGraph agents on AWS AgentCore with Bedrock models.', topic: 0 },
  { source: 'Pontech', text: 'YOLO object detection for drone power-line inspection.', topic: 2 },
  { source: 'Veloveto', text: 'Hybrid search with BM25 and vectors over cycling tours.', topic: 1 },
  { source: 'NETMAIL', text: 'Java converter that processed a 10 TB mail backlog.', topic: 5 },
  { source: 'Skills, LLMs and agents', text: 'Anthropic Claude, multi-agent workflows, tool use.', topic: 0 },
  { source: 'Air quality', text: 'Sensors aimed at air pollution.', topic: 3 },
  { source: 'Skills, AI', text: 'AI and machine learning for 8+ years.', topic: 0 },
];
const config = {
  synonyms: { cv: 'vision yolo detection', agents: 'agents langgraph' },
  stopwords: ['the', 'with', 'what', 'on'],
};
const index = createSearchIndex(passages, config);
const sources = (q: string) => index.search(q).hits.map((h) => h.passage.source);

describe('matches', () => {
  it('needs a whole word for short terms and a prefix for longer ones', () => {
    expect(matches('ai', 'ai')).toBe(true);
    expect(matches('air', 'ai')).toBe(false);
    expect(matches('agents', 'agent')).toBe(true);
  });
});

describe('createSearchIndex', () => {
  it('ranks the passage that contains the query terms first', () => {
    expect(sources('LangGraph agents')[0]).toBe('HubKonnect');
  });

  it('finds the parts of hyphenated words: "agent" finds "multi-agent"', () => {
    expect(sources('workflows agent')).toContain('Skills, LLMs and agents');
  });

  it('does not match "ai" inside "air" or "aimed"', () => {
    expect(sources('ai')).toEqual(['Skills, AI']);
  });

  it('expands synonyms and reports short query terms for highlighting', () => {
    const result = index.search('cv');
    expect(result.hits[0]?.passage.source).toBe('Pontech');
    expect(result.terms).toEqual(['cv', 'vision', 'yolo', 'detection']);
    expect(index.search('ai').terms).toEqual(['ai']);
  });

  it('rescues a misspelling through trigram similarity', () => {
    expect(sources('langraph')[0]).toBe('HubKonnect');
  });

  it('drops stop words and returns no hits when nothing matches', () => {
    expect(index.search('what the').hits).toEqual([]);
    expect(index.search('kubernetes').hits).toEqual([]);
  });

  it('returns exactly the three best hits when more passages match', () => {
    const hits = index.search('agents detection backlog search').hits;
    expect(hits).toHaveLength(3);
    expect([...hits].sort((a, b) => b.score - a.score)).toEqual(hits);
  });

  it('is deterministic: the same query gives the same result', () => {
    expect(index.search('hybrid search')).toEqual(index.search('hybrid search'));
  });

  it('reports each pipeline step with the injected clock', () => {
    let t = 0;
    const steps = index.search('bm25', () => (t += 1)).steps;
    expect(steps.map((s) => s.name)).toEqual(['Tokenize', 'Expand', 'BM25', 'Fuse', 'Rank']);
    expect(steps.every((s) => s.ms === 1)).toBe(true);
  });

  it('handles an empty corpus', () => {
    expect(createSearchIndex([], config).search('anything').hits).toEqual([]);
  });

  it('traces the dropped common words and the equivalents it searched for', () => {
    const { trace } = index.search('what the cv');
    expect(trace.tokens).toEqual(['what', 'the', 'cv']);
    expect(trace.dropped).toEqual(['what', 'the']);
    expect(trace.added).toEqual([{ from: 'cv', to: ['vision', 'yolo', 'detection'] }]);
  });

  it('traces each candidate with the two shares that make up its score, and its fate', () => {
    const { trace, hits } = index.search('agents detection backlog search');
    const [first, ...rest] = trace.candidates;
    expect(first?.fate).toBe('answer');
    expect(first?.passage).toBe(hits[0]?.passage);
    expect(rest.slice(0, 2).map((c) => c.fate)).toEqual(['context', 'context']);
    expect(rest.slice(2).every((c) => c.fate === 'out' || c.fate === 'weak')).toBe(true);
    for (const c of trace.candidates) {
      expect(c.keyword + c.spelling).toBeCloseTo(c.score, 10);
    }
    expect(trace.candidates.map((c) => c.score)).toEqual(
      [...trace.candidates.map((c) => c.score)].sort((a, b) => b - a),
    );
  });

  it('marks a passage found by spelling alone as too weak when it is under the bar', () => {
    const weak = index.search('kubernetes').trace.candidates;
    expect(weak.length).toBeGreaterThan(0);
    expect(weak.every((c) => c.fate === 'weak')).toBe(true);
  });

  it('scores the keyword share as 75% of BM25 relative to the best passage', () => {
    const { trace, hits } = index.search('agents detection backlog search');
    expect(Math.max(...trace.candidates.map((c) => c.keyword))).toBeCloseTo(0.75, 10);
    const [first, second] = hits;
    const shareOf = (hit: typeof first) => trace.candidates.find((c) => c.passage === hit?.passage)?.keyword ?? 0;
    expect(shareOf(second) / shareOf(first)).toBeCloseTo((second?.bm25 ?? 0) / (first?.bm25 ?? 1), 10);
  });

  it('lets no left-out common word count, not even towards spelling', () => {
    expect(index.search('what the with on').hits).toEqual([]);
    expect(index.search('what the with on').trace.candidates).toEqual([]);
  });

  it('repeats no equivalents for a repeated word', () => {
    expect(index.search('cv cv').trace.added).toEqual([{ from: 'cv', to: ['vision', 'yolo', 'detection'] }]);
  });

  it('treats words such as "constructor" as plain words, not as entries of the synonym table', () => {
    expect(() => index.search('constructor tostring')).not.toThrow();
    expect(index.search('constructor').trace.added).toEqual([]);
  });

  it('does not list a word as an equivalent of itself', () => {
    expect(index.search('agents').trace.added).toEqual([{ from: 'agents', to: ['langgraph'] }]);
  });

  it('matches the grammatical forms of a long query word: "evaluate" finds "evaluation"', () => {
    expect(matches('evaluation', 'evaluate')).toBe(true);
    expect(matches('products', 'production')).toBe(false);
  });

  it('ranks a passage with the typed word above one with only an equivalent of it', () => {
    const typed = createSearchIndex(
      [
        { source: 'Synonym', text: 'vision vision', topic: 0 },
        { source: 'Typed', text: 'cv cv', topic: 0 },
      ],
      config,
    );
    expect(typed.search('cv').hits[0]?.passage.source).toBe('Typed');
  });
});
