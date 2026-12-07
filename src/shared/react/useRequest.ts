import type { ReadableAtom } from 'nanostores';
import { useSyncExternalStore } from 'react';

const none = () => null;

/**
 * Reads a cross-island request atom. During hydration it reports `null`, as the server did, so an island that hydrates
 * after another island set the atom matches its static HTML first and only then shows the request.
 */
export function useRequest<T>(store: ReadableAtom<T | null>): T | null {
  return useSyncExternalStore(
    (onChange) => store.listen(onChange),
    () => store.get(),
    none,
  );
}
