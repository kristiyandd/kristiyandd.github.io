import { seeded } from '@shared/lib/random';
interface Star {
  x: number;
  y: number;
  r: number;
  depth: number;
  phase: number;
}

const DENSITY = 1 / 5200;
const PARALLAX = 0.08;

function makeStars(width: number, height: number): Star[] {
  const rnd = seeded(7);
  const count = Math.round(width * height * DENSITY);
  return Array.from({ length: count }, () => ({
    x: rnd() * width,
    y: rnd() * height,
    r: rnd() * 1.1 + 0.25,
    depth: rnd(),
    phase: rnd() * Math.PI * 2,
  }));
}

/** Draws a fixed starfield. Returns a stop function that removes every listener and frame it started. */
export function startStarfield(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return () => undefined;
  }
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let stars: Star[] = [];
  let frame = 0;
  let width = 0;
  let height = 0;

  const resize = () => {
    const ratio = Math.min(devicePixelRatio, 2);
    width = innerWidth;
    height = innerHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    stars = makeStars(width, height);
  };

  const draw = (time: number) => {
    ctx.clearRect(0, 0, width, height);
    const still = motion.matches;
    const shift = still ? 0 : scrollY * PARALLAX;
    for (const s of stars) {
      const twinkle = still ? 0.7 : 0.55 + 0.45 * Math.sin(time / 1400 + s.phase);
      const y = (((s.y - shift * s.depth) % height) + height) % height;
      ctx.globalAlpha = twinkle * (0.35 + s.depth * 0.65);
      ctx.fillStyle = '#cdefff';
      ctx.beginPath();
      ctx.arc(s.x, y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    frame = still ? 0 : requestAnimationFrame(draw);
  };

  const restart = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  };
  const onVisibility = () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
    } else {
      restart();
    }
  };

  resize();
  restart();
  const onResize = () => {
    resize();
    restart();
  };
  addEventListener('resize', onResize);
  addEventListener('scroll', restart, { passive: true });
  motion.addEventListener('change', restart);
  document.addEventListener('visibilitychange', onVisibility);

  return () => {
    cancelAnimationFrame(frame);
    removeEventListener('resize', onResize);
    removeEventListener('scroll', restart);
    motion.removeEventListener('change', restart);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
