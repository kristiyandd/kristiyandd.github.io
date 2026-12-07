import type { LogEntry } from './useActivityLog';

interface Props {
  readonly entries: readonly LogEntry[];
  readonly summary: string;
  readonly note: string;
}

/** The agents' log, folded away by default; idle entries are dimmed because they are simulated. */
export function ActivityFeed({ entries, summary, note }: Props) {
  return (
    <details className="border-t border-hairline pt-3">
      <summary className="cursor-pointer font-semibold text-fg">
        {summary} <small className="telemetry font-normal">{note}</small>
      </summary>
      <ol className="telemetry m-0 mt-3 grid max-h-64 list-none gap-1 overflow-y-auto p-0">
        {entries.map((e) => (
          <li key={e.id} className={e.idle ? 'opacity-60' : undefined}>
            <span className="text-dim">{e.at}</span> <b className="font-medium text-signal">{e.who}</b>{' '}
            <span className="text-fg">{e.text}</span>
          </li>
        ))}
      </ol>
    </details>
  );
}
