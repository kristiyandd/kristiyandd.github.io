import { useStored } from '@shared/react/useStored';
import { parseReached, withReached } from '../domain/progress';

/** The exercises whose goal this browser has reached, and a way to mark one more. */
export function useReached(): readonly [ReadonlySet<string>, (id: string) => void] {
  const [raw, store] = useStored('kd-atlas');
  const reached = parseReached(raw);
  const mark = (id: string) => {
    if (!reached.has(id)) {
      store(JSON.stringify(withReached(reached, id)));
    }
  };
  return [reached, mark] as const;
}
