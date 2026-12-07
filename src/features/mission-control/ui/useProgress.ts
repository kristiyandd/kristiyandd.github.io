import { useSyncExternalStore } from 'react';
import { parseProgress, type Progress } from '../domain/incidents';

const KEY = 'kd-incidents';
const listeners = new Set<() => void>();

function read(): string {
  try {
    return localStorage.getItem(KEY) ?? '';
  } catch (_err) {
    return '';
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    removeEventListener('storage', listener);
  };
}

/** The visitor's Mission control progress, kept per browser; storage may be unavailable, which simply means none. */
export function useProgress(): readonly [Progress, (next: Progress) => void] {
  const raw = useSyncExternalStore(subscribe, read, () => '');
  const save = (next: Progress) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch (_err) {
      return;
    }
    listeners.forEach((l) => {
      l();
    });
  };
  return [parseProgress(raw), save] as const;
}
