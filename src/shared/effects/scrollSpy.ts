/**
 * Marks the section in view on every `[data-spy-link]` link (the rail and the phone dock share it), keeps the
 * active dock link visible, and moves the rail comet with the scroll progress. Returns a stop function.
 */
export function startScrollSpy(): () => void {
  const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-spy-link]')];
  const targets = [...new Set(links.map((a) => a.dataset['spyLink'] ?? ''))]
    .map((id) => ({ id, el: document.getElementById(id) }))
    .filter((t): t is { id: string; el: HTMLElement } => t.el !== null);
  const comet = document.querySelector<HTMLElement>('[data-comet]');
  let current = '';
  let frame = 0;

  const inView = (max: number): string => {
    if (max > 0 && scrollY >= max - 1) {
      return targets.at(-1)?.id ?? '';
    }
    const line = innerHeight * 0.35;
    return targets.reduce((found, t) => (t.el.getBoundingClientRect().top < line ? t.id : found), targets[0]?.id ?? '');
  };

  const mark = (id: string) => {
    for (const a of links) {
      if (a.dataset['spyLink'] !== id) {
        a.removeAttribute('aria-current');
        continue;
      }
      a.setAttribute('aria-current', 'location');
      const bar = a.closest('.dock');
      if (bar instanceof HTMLElement) {
        bar.scrollTo({ left: a.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2 });
      }
    }
  };

  const update = () => {
    frame = 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    comet?.style.setProperty('--progress', (max > 0 ? scrollY / max : 0).toFixed(4));
    const next = inView(max);
    if (next !== current) {
      current = next;
      mark(current);
    }
  };
  const onScroll = () => {
    frame ||= requestAnimationFrame(update);
  };

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  update();
  return () => {
    cancelAnimationFrame(frame);
    removeEventListener('scroll', onScroll);
    removeEventListener('resize', onScroll);
  };
}
