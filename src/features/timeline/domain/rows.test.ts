import { describe, expect, it } from 'vitest';
import { buildTimeline } from './rows';

const today = { year: 2026, month: 11 };
const jobs = [
  { company: 'WIARA', role: 'Senior', when: 'Mar 2025 – present', lane: 'agents', items: [] },
  { company: 'Neftochim', role: 'DBA', when: 'Jul 2014 – Jan 2015', lane: 'web', items: [] },
];

describe('buildTimeline', () => {
  const { rows, ticks } = buildTimeline(jobs, 2014, today);

  it('gives every row a stable id, a bar position and a length', () => {
    expect(rows.map((r) => [r.id, r.length, r.live])).toEqual([
      ['job-1', '1 yr 10 mo', true],
      ['job-2', '7 mo', false],
    ]);
  });

  it('places bars inside the axis and never with zero width', () => {
    for (const r of rows) {
      expect(r.left).toBeGreaterThanOrEqual(0);
      expect(r.left + r.width).toBeLessThanOrEqual(100);
      expect(r.width).toBeGreaterThan(0);
    }
  });

  it('lists the newest role first, whatever the input order', () => {
    const reversed = buildTimeline([...jobs].reverse(), 2014, today).rows;
    expect(reversed.map((r) => r.company)).toEqual(['WIARA', 'Neftochim']);
  });

  it('starts the first role at its month, not at the year', () => {
    expect(rows[1]?.left).toBeCloseTo((6 / (13 * 12)) * 100);
  });

  it('labels every second year and leaves the closing year unlabelled', () => {
    expect(ticks.filter((t) => t.labelled).map((t) => t.year)).toEqual([2014, 2016, 2018, 2020, 2022, 2024, 2026]);
    expect(ticks.at(-1)).toMatchObject({ year: 2027, at: 100, labelled: false });
  });
});
