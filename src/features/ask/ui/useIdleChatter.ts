import { useEffect, useEffectEvent, type RefObject } from 'react';
import { seeded } from '@shared/lib/random';
import type { Passage } from '../domain/corpus';
import { idleTask, type IdleCopy, type IdleKind, type IdleTask } from '../domain/idle';

const MIN_GAP_MS = 2600;
const EXTRA_GAP_MS = 2200;

interface Options {
  readonly enabled: boolean;
  /** The hero; chatter pauses while it is off screen. */
  readonly rootRef: RefObject<HTMLElement | null>;
  readonly copy: Readonly<Record<IdleKind, IdleCopy>>;
  readonly passages: readonly Passage[];
  readonly topics: readonly string[];
  readonly onTask: (task: IdleTask) => void;
}

/**
 * Gives idle agents a simulated task every few seconds while the visitor is not asking, the hero is on screen and
 * the tab is visible. Stops at once when the visitor turns on reduced motion.
 */
export function useIdleChatter({ enabled, rootRef, copy, passages, topics, onTask }: Options): void {
  const emit = useEffectEvent(onTask);
  useEffect(() => {
    const root = rootRef.current;
    if (!enabled || !root) {
      return;
    }
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const random = seeded(Math.floor(performance.now()));
    let timer = 0;
    let onScreen = true;
    const schedule = () => {
      window.clearTimeout(timer);
      if (motion.matches) {
        return;
      }
      timer = window.setTimeout(
        () => {
          if (onScreen && document.visibilityState === 'visible') {
            emit(idleTask(copy, passages, topics, random));
          }
          schedule();
        },
        MIN_GAP_MS + random() * EXTRA_GAP_MS,
      );
    };
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
    });
    observer.observe(root);
    motion.addEventListener('change', schedule);
    schedule();
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      motion.removeEventListener('change', schedule);
    };
  }, [enabled, rootRef, copy, passages, topics]);
}
