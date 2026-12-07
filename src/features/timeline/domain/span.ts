const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const PRESENT = /^present$/i;
const YEAR = /^\d{4}$/;

/** The current month; `month` is 0 for January, as in `Date#getMonth`. */
export interface Today {
  readonly year: number;
  readonly month: number;
}

/** Months counted from year 0, so `end - start + 1` is the number of months in a role. */
export interface Span {
  readonly start: number;
  readonly end: number;
  readonly live: boolean;
}

export function monthIndex(label: string, today: Today): number {
  const trimmed = label.trim();
  if (PRESENT.test(trimmed)) {
    return today.year * 12 + today.month;
  }
  const [name, year] = trimmed.split(/\s+/);
  const month = MONTHS.indexOf(name as (typeof MONTHS)[number]);
  if (month < 0 || !year || !YEAR.test(year)) {
    throw new Error(`Unrecognised month label: "${label}"`);
  }
  return Number(year) * 12 + month;
}

export function parseSpan(when: string, today: Today): Span {
  const [from, to] = when.split(/\s+[–-]\s+/);
  if (!from || !to) {
    throw new Error(`Unrecognised date range: "${when}"`);
  }
  const span = { start: monthIndex(from, today), end: monthIndex(to, today), live: PRESENT.test(to.trim()) };
  if (span.end < span.start) {
    throw new Error(`Range ends before it starts: "${when}"`);
  }
  return span;
}

/** Length of a role in years and months, counting the first and the last month. */
export function duration(span: Span): string {
  const months = span.end - span.start + 1;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts = [years ? `${String(years)} ${years > 1 ? 'yrs' : 'yr'}` : '', rest ? `${String(rest)} mo` : ''];
  return parts.filter(Boolean).join(' ');
}

export interface Axis {
  readonly firstYear: number;
  readonly lastYear: number;
  readonly years: number;
  /** Position of a month on the axis, 0 at the start of the first year and 100 at the end of the current year. */
  position(month: number): number;
}

export function createAxis(firstYear: number, today: Today): Axis {
  const lastYear = today.year + 1;
  const from = firstYear * 12;
  const to = lastYear * 12;
  return {
    firstYear,
    lastYear,
    years: lastYear - firstYear,
    position: (month) => ((month - from) / (to - from)) * 100,
  };
}
