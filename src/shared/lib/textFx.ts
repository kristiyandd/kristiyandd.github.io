const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/=+*#';
const NUMBER = /\d+(?:\.\d+)?/g;

const easeOut = (t: number) => 1 - (1 - t) ** 3;

/**
 * Text part-way through decoding: the first `progress` share of the characters are final, the rest are random
 * glyphs. Spaces stay spaces, so the words keep their shape while they resolve.
 */
export function scrambleFrame(text: string, progress: number, rand: () => number): string {
  const settled = Math.floor(Math.min(Math.max(progress, 0), 1) * text.length);
  return text.replace(/\S/gu, (char: string, at: number) =>
    at < settled ? char : (GLYPHS[Math.floor(rand() * GLYPHS.length)] ?? char),
  );
}

/** A figure part-way through counting up: every number in it rises from zero, so "5–10×" reads "4–9×" halfway (it eases out). */
export function countFrame(value: string, progress: number): string {
  const k = easeOut(Math.min(Math.max(progress, 0), 1));
  return value.replace(NUMBER, (n) => {
    const decimals = n.split('.')[1]?.length ?? 0;
    return (Number(n) * k).toFixed(decimals);
  });
}
