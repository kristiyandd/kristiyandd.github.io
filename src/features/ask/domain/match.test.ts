import { describe, expect, it } from 'vitest';
import { createMatcher, evidenceOf, levelCounts, levelOf, missingTerms, splitRequirements } from './match';

const passages = [
  {
    source: 'Skills, Agent frameworks',
    text: 'LangGraph, CrewAI and multi-agent planners with an LLM judge, written in JavaScript.',
    topic: 0,
  },
  { source: 'Skills, Data', text: 'Search technology over Kubernetes clusters.', topic: 0 },
  { source: 'Skills, Cloud services', text: 'AWS Lambda, Bedrock, S3 and DynamoDB.', topic: 0 },
  { source: 'Pontech', text: 'Python services for computer vision with PyTorch.', topic: 0 },
];
const matcher = createMatcher(passages, {
  stopwords: ['and', 'with', 'or', 'the', 'of', 'in'],
  jdStopwords: ['years', 'experience', 'strong', 'building', 'requirements', 'based'],
  jdSynonyms: { k8s: 'kubernetes' },
});

describe('splitRequirements', () => {
  it('takes one requirement per line, bullet or sentence and drops headings and numbering', () => {
    const text = 'Requirements:\n- Python\n• AWS Lambda; Bedrock\n2. LangGraph agents. Strong PyTorch.';
    expect(splitRequirements(text)).toEqual([
      'Python',
      'AWS Lambda',
      'Bedrock',
      'LangGraph agents.',
      'Strong PyTorch.',
    ]);
  });

  it('splits on every kind of line break, but not after "e.g." or "U.S."', () => {
    expect(splitRequirements('Python\r\nRust\rGo')).toEqual(['Python', 'Rust', 'Go']);
    expect(splitRequirements('Cloud skills, e.g. AWS or GCP. Based in the U.S. Office hours vary.')).toEqual([
      'Cloud skills, e.g. AWS or GCP.',
      'Based in the U.S. Office hours vary.',
    ]);
  });

  it('drops numbering in every common style', () => {
    expect(splitRequirements('a) Python\n(1) Go\n10. Kotlin\niv. Rust')).toEqual(['Python', 'Go', 'Kotlin', 'Rust']);
  });

  it('keeps each requirement once', () => {
    expect(splitRequirements('Python\nPython')).toEqual(['Python']);
  });
});

describe('createMatcher', () => {
  it('names the passage that holds most of a requirement and the key words my CV lacks', () => {
    const [req] = matcher.match(
      '5+ years of strong experience building multi-agent systems with LangGraph',
    ).requirements;
    expect(req?.terms.map((t) => t.term)).toEqual(['multi-agent', 'systems', 'langgraph']);
    expect(req && missingTerms(req)).toEqual(['systems']);
    expect(req?.evidence?.source).toBe('Skills, Agent frameworks');
  });

  it('counts singular and plural forms and exact equivalents', () => {
    const { requirements } = matcher.match('LLMs and judges\nk8s\nSearch technologies');
    expect(requirements.map((r) => r.level)).toEqual(['strong', 'strong', 'strong']);
  });

  it('matches whole words only: Java is not JavaScript', () => {
    const [req] = matcher.match('Java and Kafka').requirements;
    expect(req).toMatchObject({ fit: 0, level: 'gap', evidence: null });
  });

  it('finds a hyphenated word through its parts', () => {
    const [req] = matcher.match('LLM-based judge').requirements;
    expect(req?.terms).toEqual([
      { term: 'llm', found: true },
      { term: 'judge', found: true },
    ]);
  });

  it('skips lines with no key words and averages the fit over the rest as a whole percentage', () => {
    const result = matcher.match('Requirements and experience\nPython\nRust\nPython or Rust');
    expect(result.requirements.map((r) => r.text)).toEqual(['Python', 'Rust', 'Python or Rust']);
    expect(result).toMatchObject({ pct: 50, level: 'partial' });
    expect(levelCounts(result)).toEqual({ strong: 1, partial: 1, gap: 1 });
    expect(evidenceOf(result).map((p) => p.source)).toEqual(['Pontech', 'Pontech']);
  });

  it('reports the mean fit as a rounded percentage', () => {
    const result = matcher.match('Python LangGraph CrewAI Rust\nPython');
    expect(result.pct).toBe(88);
    expect(result.level).toBe('strong');
  });

  it('stops at twelve requirements, however much is pasted', () => {
    const text = Array.from({ length: 3000 }, (_, i) => `Python skill ${String(i)}`).join('\n');
    expect(matcher.match(text).requirements).toHaveLength(12);
  });

  it('returns nothing for text with no requirements', () => {
    expect(matcher.match('   ')).toEqual({ requirements: [], pct: 0, level: 'gap' });
  });
});

describe('levelOf', () => {
  it('splits fits into strong, partial and gap', () => {
    expect([1, 0.75, 0.5, 0.4, 0.2].map(levelOf)).toEqual(['strong', 'strong', 'partial', 'partial', 'gap']);
  });
});
