import { useEffect, useRef, type RefObject } from 'react';
import { pointerPercent } from '@shared/lib/pointer';
import type { Mood } from '../domain/agentMap';
import { daypartOf } from '../domain/boardFx';

/** How long the guard breathes out after an attack is over. */
const CALM_MS = 2400;

/** Pauses the motion while the map is off screen, so a long read further down costs no repaints. */
export function usePauseOffscreen(): RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    const seen = new IntersectionObserver(([entry]) => {
      el.dataset['paused'] = String(!(entry?.isIntersecting ?? true));
    });
    seen.observe(el);
    return () => {
      seen.disconnect();
    };
  }, []);
  return ref;
}

/**
 * Tilts the board towards a mouse pointer by setting `--tx` and `--ty` (-1 to 1) on it; the CSS turns that into a
 * slight 3D tilt with the layers moving at different depths. Touch and pen leave it flat.
 */
export function useTilt(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    const lean = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') {
        return;
      }
      const at = pointerPercent(event.clientX, event.clientY, el.getBoundingClientRect());
      el.style.setProperty('--tx', String(at.x / 50 - 1));
      el.style.setProperty('--ty', String(at.y / 50 - 1));
    };
    const settle = () => {
      el.style.setProperty('--tx', '0');
      el.style.setProperty('--ty', '0');
    };
    el.addEventListener('pointermove', lean, { passive: true });
    el.addEventListener('pointerleave', settle);
    return () => {
      el.removeEventListener('pointermove', lean);
      el.removeEventListener('pointerleave', settle);
    };
  }, [ref]);
}

/** Marks the board with the visitor's part of the day; set after mount, as the server cannot know the hour. */
export function useDaypart(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    if (ref.current) {
      ref.current.dataset['daypart'] = daypartOf(new Date().getHours());
    }
  }, [ref]);
}

/** Marks the board as calming down for a moment after an attack is over, so the guard can breathe out. */
export function useCalmAfterAttack(ref: RefObject<HTMLElement | null>, mood: Mood): void {
  const previous = useRef(mood);
  useEffect(() => {
    const el = ref.current;
    const was = previous.current;
    previous.current = mood;
    if (!el || was !== 'alert' || mood === 'alert') {
      return;
    }
    el.dataset['calm'] = 'true';
    const timer = window.setTimeout(() => {
      delete el.dataset['calm'];
    }, CALM_MS);
    return () => {
      clearTimeout(timer);
      delete el.dataset['calm'];
    };
  }, [ref, mood]);
}
