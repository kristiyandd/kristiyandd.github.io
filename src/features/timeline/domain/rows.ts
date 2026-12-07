import { createAxis, duration, parseSpan, type Today } from './span';

export interface JobInput {
  readonly company: string;
  readonly role: string;
  readonly when: string;
  readonly lane: string;
  readonly items: readonly { title?: string | undefined; text: string }[];
}

export interface Row extends JobInput {
  readonly id: string;
  /** Left edge of the bar, 0–100. */
  readonly left: number;
  /** Width of the bar, 0–100, at least the width of one month. */
  readonly width: number;
  readonly length: string;
  readonly live: boolean;
}

export interface Tick {
  readonly year: number;
  readonly at: number;
  readonly labelled: boolean;
}

export interface Timeline {
  readonly rows: readonly Row[];
  readonly ticks: readonly Tick[];
}

/** Bars and year ticks for the career timeline; every second year is labelled, the closing year never is. */
export function buildTimeline(jobs: readonly JobInput[], firstYear: number, today: Today): Timeline {
  const axis = createAxis(firstYear, today);
  const rows = jobs
    .map((job) => ({ job, span: parseSpan(job.when, today) }))
    .sort((a, b) => b.span.start - a.span.start || b.span.end - a.span.end)
    .map(({ job, span }, index) => {
      const left = axis.position(span.start);
      const right = axis.position(span.end + 1);
      return {
        ...job,
        id: `job-${String(index + 1)}`,
        left,
        width: right - left,
        length: duration(span),
        live: span.live,
      };
    });
  const ticks = Array.from({ length: axis.years + 1 }, (_, i) => {
    const year = firstYear + i;
    return { year, at: axis.position(year * 12), labelled: i % 2 === 0 && year < axis.lastYear };
  });
  return { rows, ticks };
}
