import { describe, expect, it } from 'vitest';
import { byOrder, railOf } from './order';

describe('byOrder', () => {
  it('sorts entries by their explicit order, not by id', () => {
    const entries = [
      { id: 'a', data: { order: 3 } },
      { id: 'z', data: { order: 1 } },
      { id: 'm', data: { order: 2 } },
    ];
    expect([...entries].sort(byOrder).map((e) => e.id)).toEqual(['z', 'm', 'a']);
  });
});

describe('railOf', () => {
  const sections = [
    { data: { order: 3, id: 'lessons', page: 'lab', nav: 'Lessons' } },
    { data: { order: 5, id: 'projects', page: 'home', nav: 'Projects' } },
    { data: { order: 1, id: 'timeline', page: 'home', nav: 'Timeline' } },
    { data: { order: 4, id: 'experience', page: 'cv', nav: 'Experience' } },
  ];
  const top = { id: 'top', nav: 'Ask' };
  const contact = { id: 'contact', nav: 'Contact' };

  it("keeps only the page's sections, in order, between its first and last anchors", () => {
    expect(railOf(sections, 'home', top, contact).map((s) => s.id)).toEqual(['top', 'timeline', 'projects', 'contact']);
  });

  it('never lists a section of another page', () => {
    expect(railOf(sections, 'lab', top, contact).map((s) => s.id)).toEqual(['top', 'lessons', 'contact']);
  });
});
