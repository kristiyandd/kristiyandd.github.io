import { describe, expect, it } from 'vitest';
import { questionFrom, shareLink } from './share';

describe('questionFrom', () => {
  it('reads the question from a shared link', () => {
    expect(questionFrom('?q=agents+on+aws')).toBe('agents on aws');
    expect(questionFrom('?q=Evals%20and%20guardrails%3F&utm=x')).toBe('Evals and guardrails?');
  });

  it('ignores a link without a question or with an empty one', () => {
    expect(questionFrom('')).toBeNull();
    expect(questionFrom('?q=%20%20')).toBeNull();
  });

  it('caps a very long question', () => {
    expect(questionFrom(`?q=${'a'.repeat(500)}`)).toHaveLength(200);
  });
});

describe('shareLink', () => {
  it('links this page with the question and nothing else', () => {
    expect(shareLink('https://kristiyandd.github.io/?utm=x#skills', 'agents on AWS?')).toBe(
      'https://kristiyandd.github.io/?q=agents+on+AWS%3F',
    );
  });

  it('round-trips through questionFrom', () => {
    const link = new URL(shareLink('https://kristiyandd.github.io/', 'Computer vision in production?'));
    expect(questionFrom(link.search)).toBe('Computer vision in production?');
  });
});
