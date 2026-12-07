import type { Heard } from '../domain/voice';

/** The part of the Web Speech recogniser this site uses; TypeScript's DOM types do not include it yet. */
export interface Recogniser {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult:
    | ((event: {
        readonly results: ArrayLike<ArrayLike<{ readonly transcript: string }> & { readonly isFinal: boolean }>;
      }) => void)
    | null;
  onerror: ((event: { readonly error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecogniserClass = new () => Recogniser;

/** The browser's speech recogniser, or null where there is none (Firefox, for one). */
export function recogniserClass(): RecogniserClass | null {
  const w = window as unknown as { SpeechRecognition?: RecogniserClass; webkitSpeechRecognition?: RecogniserClass };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** The phrases in a recogniser event, as plain data. */
export function heardOf(
  results: ArrayLike<ArrayLike<{ readonly transcript: string }> & { readonly isFinal: boolean }>,
): Heard[] {
  return Array.from(results, (r) => ({ transcript: r[0]?.transcript ?? '', isFinal: r.isFinal }));
}

/** True where the browser can read text aloud. */
export function canSpeak(): boolean {
  return 'speechSynthesis' in window;
}

/** Silences a recogniser for good: no late result or end reaches the page, and nothing more is sent. */
export function drop(r: Recogniser | null): void {
  if (r) {
    r.onresult = null;
    r.onerror = null;
    r.onend = null;
    r.abort();
  }
}
