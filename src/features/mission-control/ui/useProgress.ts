import { useStored } from '@shared/react/useStored';
import { parseProgress, type Progress } from '../domain/incidents';

/** The visitor's Mission control progress, kept per browser; storage may be unavailable, which simply means none. */
export function useProgress(): readonly [Progress, (next: Progress) => void] {
  const [raw, store] = useStored('kd-incidents');
  const save = (next: Progress) => {
    store(JSON.stringify(next));
  };
  return [parseProgress(raw), save] as const;
}
