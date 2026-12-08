import { useSyncExternalStore } from 'react';

const listeners = new Map<string, Set<() => void>>();

function read(key: string): string {
  try {
    return localStorage.getItem(key) ?? '';
  } catch (_err) {
    return '';
  }
}

function subscribe(key: string, listener: () => void): () => void {
  const own = listeners.get(key) ?? new Set<() => void>();
  listeners.set(key, own);
  own.add(listener);
  addEventListener('storage', listener);
  return () => {
    own.delete(listener);
    removeEventListener('storage', listener);
  };
}

/**
 * A string kept per browser under `key`, shared by every reader on the page and across tabs. Storage may be
 * unavailable (private mode, blocked cookies), which simply reads as empty and saves nothing.
 */
export function useStored(key: string): readonly [string, (next: string) => void] {
  const raw = useSyncExternalStore(
    (listener) => subscribe(key, listener),
    () => read(key),
    () => '',
  );
  const save = (next: string) => {
    try {
      localStorage.setItem(key, next);
    } catch (_err) {
      return;
    }
    listeners.get(key)?.forEach((l) => {
      l();
    });
  };
  return [raw, save] as const;
}
