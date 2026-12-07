import { describe, expect, it } from 'vitest';
import { createAxis, duration, monthIndex, parseSpan } from './span';

const today = { year: 2026, month: 11 };

describe('monthIndex', () => {
  it('counts months from year zero', () => {
    expect(monthIndex('Mar 2025', today)).toBe(2025 * 12 + 2);
  });

  it('maps "present" to today', () => {
    expect(monthIndex('present', today)).toBe(2026 * 12 + 11);
  });

  it.each(['Sometime 2020', 'Mar', 'Mar 1e3', 'Presentation'])('rejects "%s"', (label) => {
    expect(() => monthIndex(label, today)).toThrow('Unrecognised month label');
  });
});

describe('parseSpan', () => {
  it('reads an en-dash range and marks open ranges as live', () => {
    expect(parseSpan('Mar 2025 – present', today)).toEqual({ start: 24302, end: 24323, live: true });
  });

  it('rejects a single date and a range that ends before it starts', () => {
    expect(() => parseSpan('Mar 2025', today)).toThrow('Unrecognised date range');
    expect(() => parseSpan('Mar 2025 – Jan 2024', today)).toThrow('ends before it starts');
  });
});

describe('duration', () => {
  it.each([
    ['Mar 2025 – Dec 2026', '1 yr 10 mo'],
    ['May 2018 – Jan 2023', '4 yrs 9 mo'],
    ['Jan 2020 – Dec 2020', '1 yr'],
    ['Dec 2015 – Mar 2016', '4 mo'],
    ['Jul 2014 – Jul 2014', '1 mo'],
  ])('%s lasts %s', (when, expected) => {
    expect(duration(parseSpan(when, today))).toBe(expected);
  });
});

describe('createAxis', () => {
  const axis = createAxis(2014, today);

  it('runs from the first year to the start of next year', () => {
    expect([axis.firstYear, axis.lastYear, axis.years]).toEqual([2014, 2027, 13]);
  });

  it('maps months to a 0–100 position', () => {
    expect(axis.position(2014 * 12)).toBe(0);
    expect(axis.position(2027 * 12)).toBe(100);
  });
});
