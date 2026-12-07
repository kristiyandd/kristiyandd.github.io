import { pointerPercent } from '@shared/lib/pointer';

/**
 * Lets a soft light follow a mouse pointer across any `.plate` panel by setting `--mx` and `--my` on it; the
 * light itself is drawn in CSS. Touch and pen are ignored. Returns a stop function.
 */
export function startSpotlight(): () => void {
  const follow = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || !(event.target instanceof Element)) {
      return;
    }
    const plate = event.target.closest<HTMLElement>('.plate');
    if (!plate) {
      return;
    }
    const at = pointerPercent(event.clientX, event.clientY, plate.getBoundingClientRect());
    plate.style.setProperty('--mx', `${String(at.x)}%`);
    plate.style.setProperty('--my', `${String(at.y)}%`);
  };
  document.addEventListener('pointermove', follow, { passive: true });
  return () => {
    document.removeEventListener('pointermove', follow);
  };
}
