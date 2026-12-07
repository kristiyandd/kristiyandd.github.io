import { describe, expect, it } from 'vitest';
import { jumpOf } from './jump';

const onHome = (id: string) => ['skills', 'projects'].includes(id);

describe('jumpOf', () => {
  it('scrolls to a section of the current page', () => {
    expect(jumpOf('skills', '/', onHome)).toEqual({ kind: 'scroll', id: 'skills' });
  });

  it('opens another page at its section', () => {
    expect(jumpOf('/lab/#play', '/', onHome)).toEqual({ kind: 'open', href: '/lab/#play' });
  });

  it('scrolls instead of reloading when the target page is the current one, with or without a slash', () => {
    const onLab = (id: string) => id === 'play';
    expect(jumpOf('/lab/#play', '/lab', onLab)).toEqual({ kind: 'scroll', id: 'play' });
    expect(jumpOf('/lab#play', '/lab/', onLab)).toEqual({ kind: 'scroll', id: 'play' });
  });

  it('does nothing for a missing section of the current page', () => {
    expect(jumpOf('nowhere', '/', onHome)).toBeUndefined();
  });
});
