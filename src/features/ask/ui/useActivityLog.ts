import { useRef, useState } from 'react';

export interface LogEntry {
  readonly id: number;
  /** Seconds since the first entry, shown as mm:ss. */
  readonly at: string;
  readonly who: string;
  readonly text: string;
  readonly idle: boolean;
}

const MAX_ENTRIES = 40;

function stamp(seconds: number): string {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

/** The agents' activity feed, newest first and capped; timestamps count from the first entry after the opening line. */
export function useActivityLog(first: Omit<LogEntry, 'id' | 'at'>) {
  const [entries, setEntries] = useState<readonly LogEntry[]>(() => [{ ...first, id: 0, at: stamp(0) }]);
  const startRef = useRef<number | null>(null);
  const nextIdRef = useRef(1);
  const add = (who: string, text: string, idle = false) => {
    const now = performance.now();
    startRef.current ??= now;
    const id = nextIdRef.current;
    nextIdRef.current += 1;
    const at = stamp(Math.floor((now - startRef.current) / 1000));
    setEntries((prev) => [{ id, at, who, text, idle }, ...prev].slice(0, MAX_ENTRIES));
  };
  return { entries, add };
}
