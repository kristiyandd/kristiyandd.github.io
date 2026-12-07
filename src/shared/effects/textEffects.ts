import { countFrame, scrambleFrame } from '@shared/lib/textFx';

const DECODE_MS = 900;
const DECODE_STAGGER_MS = 180;
const COUNT_MS = 1300;

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Splits an element into its final text for assistive technology and a hidden twin that shows the frames, so a
 * screen reader never hears a scrambled or half-counted value.
 */
function stage(el: HTMLElement, final: string, first: string): void {
  const spoken = document.createElement('span');
  spoken.className = 'sr-only';
  spoken.textContent = final;
  const shown = document.createElement('span');
  shown.setAttribute('aria-hidden', 'true');
  shown.textContent = first;
  el.replaceChildren(spoken, shown);
}

/** Plays `draw` from 0 to 1 over `ms` on the element's visible twin, then leaves the plain final text. */
function play(el: HTMLElement, final: string, ms: number, draw: (progress: number) => string): void {
  const shown = el.querySelector<HTMLElement>('[aria-hidden]');
  const start = performance.now();
  const step = (now: number) => {
    const progress = (now - start) / ms;
    if (!shown || progress >= 1 || still()) {
      el.textContent = final;
      return;
    }
    shown.textContent = draw(Math.max(progress, 0));
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** Decodes every `[data-decode]` text from random glyphs into its words, one element after another, once. */
export function startDecode(): void {
  if (still()) {
    return;
  }
  document.querySelectorAll<HTMLElement>('[data-decode]').forEach((el, i) => {
    const final = el.textContent.trim();
    stage(el, final, scrambleFrame(final, 0, Math.random));
    window.setTimeout(() => {
      play(el, final, DECODE_MS, (p) => scrambleFrame(final, p, Math.random));
    }, i * DECODE_STAGGER_MS);
  });
}

/** Counts every `[data-count]` figure up from zero the first time it comes into view. */
export function startCountUp(): void {
  if (still()) {
    return;
  }
  const seen = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target;
        if (!entry.isIntersecting || !(el instanceof HTMLElement)) {
          continue;
        }
        seen.unobserve(el);
        const final = el.dataset['count'] ?? '';
        play(el, final, COUNT_MS, (p) => countFrame(final, p));
      }
    },
    { threshold: 0.6 },
  );
  document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
    const final = el.dataset['count'] ?? '';
    stage(el, final, countFrame(final, 0));
    seen.observe(el);
  });
}
