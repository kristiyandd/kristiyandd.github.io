import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react';

interface Options {
  /** Milliseconds the current card stays before advancing. */
  readonly duration: number;
  /** Changes whenever a new card is shown, restarting the clock. */
  readonly cardKey: string;
  readonly onAdvance: () => void;
}

export interface AutoAdvanceControls {
  /** Callback ref for the progress bar of the current card. */
  readonly attachBar: (el: HTMLElement | null) => void;
  /** True once the visitor navigates or stops auto-play; the cards then never move on their own again. */
  readonly manual: boolean;
  readonly takeOver: () => void;
  readonly hold: (reason: string, holding: boolean) => void;
}

export interface AutoAdvance {
  readonly storyRef: RefObject<HTMLElement | null>;
  readonly controls: AutoAdvanceControls;
}

/** Pauses the clock while `story` is hovered, focused or off screen; returns the cleanup. */
function watchHolds(story: HTMLElement, holds: Set<string>): () => void {
  const enter = () => holds.add('pointer');
  const leave = () => holds.delete('pointer');
  const focusIn = () => holds.add('focus');
  const focusOut = (event: FocusEvent) => {
    if (!story.contains(event.relatedTarget as Node | null)) {
      holds.delete('focus');
    }
  };
  const seen = new IntersectionObserver(
    ([e]) => {
      if (e?.isIntersecting) {
        holds.delete('offscreen');
      } else {
        holds.add('offscreen');
      }
    },
    { threshold: 0.4 },
  );
  story.addEventListener('pointerenter', enter);
  story.addEventListener('pointerleave', leave);
  story.addEventListener('focusin', focusIn);
  story.addEventListener('focusout', focusOut);
  seen.observe(story);
  return () => {
    seen.disconnect();
    story.removeEventListener('pointerenter', enter);
    story.removeEventListener('pointerleave', leave);
    story.removeEventListener('focusin', focusIn);
    story.removeEventListener('focusout', focusOut);
  };
}

/**
 * Advances story cards on a clock that pauses while the pointer or keyboard focus is in the story, while a step or
 * panel is open, and while the story is off screen. Progress is written to the bar element directly, so frames never
 * re-render. Reduced motion and manual navigation turn the clock off.
 */
export function useAutoAdvance({ duration, cardKey, onAdvance }: Options): AutoAdvance {
  const barRef = useRef<HTMLElement | null>(null);
  const storyRef = useRef<HTMLElement | null>(null);
  const holdsRef = useRef(new Set<string>());
  const [manual, setManual] = useState(false);
  const advance = useEffectEvent(onAdvance);

  useEffect(() => {
    const story = storyRef.current;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    if (!story || manual || motion.matches) {
      barRef.current?.style.setProperty('--progress', '0');
      return;
    }
    const holds = holdsRef.current;
    holds.delete('step');
    let elapsed = 0;
    let last = 0;
    let frame = 0;
    const tick = (now: number) => {
      elapsed += holds.size === 0 && last ? now - last : 0;
      last = now;
      barRef.current?.style.setProperty('--progress', String(Math.min(1, elapsed / duration)));
      if (elapsed >= duration) {
        advance();
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    const unwatch = watchHolds(story, holds);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      unwatch();
    };
  }, [cardKey, duration, manual]);

  return {
    storyRef,
    controls: {
      attachBar: (el) => {
        barRef.current = el;
      },
      manual,
      takeOver: () => {
        setManual(true);
      },
      hold: (reason, holding) => {
        if (holding) {
          holdsRef.current.add(reason);
        } else {
          holdsRef.current.delete(reason);
        }
      },
    },
  };
}
