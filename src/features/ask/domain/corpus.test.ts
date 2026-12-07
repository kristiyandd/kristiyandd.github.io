import { describe, expect, it } from 'vitest';
import { buildPassages, topicOf } from './corpus';

const topics = {
  list: [
    { name: 'LLM and agents', words: ['llm', 'agents', 'langgraph'] },
    { name: 'Computer vision', words: ['yolo', 'vision'] },
    { name: 'Full-stack and cloud', words: ['django', 'aws'] },
  ],
  fallback: 'Full-stack and cloud',
};

describe('topicOf', () => {
  it('picks the topic with the most matching words', () => {
    expect(topicOf('LangGraph agents with an LLM', topics)).toBe(0);
    expect(topicOf('YOLO vision model', topics)).toBe(1);
  });

  it('uses the named fallback topic when nothing matches', () => {
    expect(topicOf('nothing related here', topics)).toBe(2);
  });

  it('refuses a fallback that is not in the list', () => {
    expect(() => topicOf('x', { ...topics, fallback: 'Missing' })).toThrow('Fallback topic');
  });
});

describe('buildPassages', () => {
  const passages = buildPassages({
    jobs: [{ company: 'WIARA', items: [{ title: 'Veloveto', text: 'Django API.' }, { text: 'No title item.' }] }],
    projects: [
      {
        name: 'Veloveto',
        summary: 'Sole engineer: Django backend and API, Next.js/React web app, AI content pipeline.',
        highlight: 'Short.',
      },
    ],
    moreProjects: [{ name: 'Sensata', summary: 'Defect detection.' }],
    skillRows: [{ name: 'Languages', text: 'Python, Java; SQL' }],
    extra: [{ source: 'Pontech', text: 'YOLO on multi-GPU rigs.' }],
    topics,
  });

  it('turns every content source into passages with a source label', () => {
    expect(passages.map((p) => p.source)).toEqual([
      'Veloveto, WIARA',
      'WIARA',
      'Veloveto',
      'Sensata',
      'Skills, Languages',
      'Pontech',
    ]);
  });

  it('keeps project sentences whole, "Next.js" included', () => {
    expect(passages.find((p) => p.source === 'Veloveto')?.text).toContain('Next.js/React web app');
  });

  it('keeps the CV wording of a skill row', () => {
    expect(passages.find((p) => p.source === 'Skills, Languages')?.text).toBe('Python, Java; SQL');
  });

  it('assigns a topic to every passage', () => {
    expect(passages.find((p) => p.source === 'Pontech')?.topic).toBe(1);
  });
});
