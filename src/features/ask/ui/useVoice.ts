import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { hearingErrorOf, linesOf, transcriptOf, type HearingError } from '../domain/voice';
import { canSpeak, drop, heardOf, recogniserClass, type Recogniser } from './speech';

const LANG = 'en-US';

const never = () => () => undefined;
const listenable = () => recogniserClass() !== null;
const speakable = () => canSpeak();
const onServer = () => false;
/**
 * The page is built assuming the browser can listen, as Chrome, Edge and Safari can, so the microphone and its
 * note are in place before the page wakes up and nothing below them jumps; only where it cannot do they go.
 */
const listenableOnServer = () => true;

/**
 * Speaks nothing from inside the visitor's click: iOS Safari reads aloud later, from a timer, only once speech
 * has started from a gesture.
 */
function unlockSpeech(): void {
  if (canSpeak()) {
    speechSynthesis.speak(new SpeechSynthesisUtterance(''));
  }
}

export interface Voice {
  /** The browser can turn speech into text; the microphone button shows only then. */
  readonly canListen: boolean;
  readonly canSpeak: boolean;
  readonly listening: boolean;
  readonly speaking: boolean;
  /** Why the last listen ended without a question, until the visitor tries again or types. */
  readonly error: HearingError | null;
  /** Words read aloud so far, for the board to pulse on; a ref, so a word costs no render. */
  readonly words: RefObject<number>;
  /** Listens for one question; `onText` gets each update, and the settled text once. */
  readonly listen: (onText: (text: string, final: boolean) => void) => void;
  /** Stops listening and drops what was heard; nothing is asked. */
  readonly cancelListening: () => void;
  readonly clearError: () => void;
  readonly read: (text: string) => void;
  readonly quiet: () => void;
}

interface Listening {
  readonly listening: boolean;
  readonly error: HearingError | null;
  readonly listen: Voice['listen'];
  readonly cancelListening: () => void;
  readonly clearError: () => void;
}

/** The speech recogniser: one at a time, and a late event from a cancelled one changes nothing. */
function useListening(quiet: () => void): Listening {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<HearingError | null>(null);
  const recogniser = useRef<Recogniser | null>(null);

  useEffect(
    () => () => {
      drop(recogniser.current);
      recogniser.current = null;
    },
    [],
  );

  function listen(onText: (text: string, final: boolean) => void) {
    const Recognition = recogniserClass();
    if (!Recognition) {
      return;
    }
    quiet();
    unlockSpeech();
    drop(recogniser.current);
    const r = new Recognition();
    const mine = () => recogniser.current === r;
    let settled = false;
    r.lang = LANG;
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (event) => {
      const { text, final } = transcriptOf(heardOf(event.results));
      if (mine() && !settled) {
        settled = final;
        onText(text, final);
      }
    };
    r.onerror = (event) => {
      if (mine()) {
        setError(hearingErrorOf(event.error));
      }
    };
    r.onend = () => {
      if (mine()) {
        recogniser.current = null;
        setListening(false);
      }
    };
    recogniser.current = r;
    setError(null);
    try {
      r.start();
      setListening(true);
    } catch (_err) {
      recogniser.current = null;
      setError('unavailable');
    }
  }

  function cancelListening() {
    drop(recogniser.current);
    recogniser.current = null;
    setListening(false);
  }

  function clearError() {
    setError(null);
  }

  return { listening, error, listen, cancelListening, clearError };
}

interface Reading {
  readonly speaking: boolean;
  readonly words: RefObject<number>;
  readonly read: (text: string) => void;
  readonly quiet: () => void;
}

/** Reading aloud, a sentence at a time; a late end or error from a reading that was replaced changes nothing. */
function useReading(): Reading {
  const [speaking, setSpeaking] = useState(false);
  const words = useRef(0);
  /** The sentences being read; also keeps them alive, as Chrome may drop an utterance nothing holds. */
  const lines = useRef<readonly SpeechSynthesisUtterance[]>([]);

  useEffect(
    () => () => {
      lines.current = [];
      if (canSpeak()) {
        speechSynthesis.cancel();
      }
    },
    [],
  );

  function quiet() {
    lines.current = [];
    if (canSpeak()) {
      speechSynthesis.cancel();
    }
    setSpeaking(false);
  }

  function read(text: string) {
    if (!canSpeak()) {
      return;
    }
    speechSynthesis.cancel();
    const queue = linesOf(text).map((line) => new SpeechSynthesisUtterance(line));
    const current = () => lines.current === queue;
    const finish = () => {
      if (current()) {
        lines.current = [];
        setSpeaking(false);
      }
    };
    lines.current = queue;
    for (const line of queue) {
      line.lang = LANG;
      line.onstart = () => {
        words.current += current() ? 1 : 0;
      };
      line.onboundary = (event) => {
        words.current += current() && event.name === 'word' ? 1 : 0;
      };
      line.onend = line === queue.at(-1) ? finish : null;
      line.onerror = finish;
      speechSynthesis.speak(line);
    }
    setSpeaking(queue.length > 0);
  }

  return { speaking, words, read, quiet };
}

/**
 * Asking by voice and hearing the answer, with the browser's own Web Speech services: no key, no server of ours.
 * Unmounting the hero drops the recogniser and stops the reading.
 */
export function useVoice(): Voice {
  const canListen = useSyncExternalStore(never, listenable, listenableOnServer);
  const canRead = useSyncExternalStore(never, speakable, onServer);
  const reading = useReading();
  const hearing = useListening(reading.quiet);
  return { canListen, canSpeak: canRead, ...hearing, ...reading };
}

/**
 * Reads the next answer aloud when its question was spoken: who asks by voice hears the reply. Any outcome ends
 * that wish, even one with nothing to read, so a later match or shared link is never read unasked.
 */
export function useReadBack(
  ask: (query: string) => void,
  outcome: unknown,
  spoken: string | null,
  voice: Voice,
): { readonly ask: (query: string, byVoice?: boolean) => void; readonly forget: () => void } {
  const readNext = useRef(false);
  const readOut = useEffectEvent(() => {
    const wanted = readNext.current;
    readNext.current = false;
    if (wanted && spoken) {
      voice.read(spoken);
    }
  });

  useEffect(() => {
    if (outcome) {
      readOut();
    }
  }, [outcome]);

  return {
    ask: (query, byVoice = false) => {
      voice.quiet();
      readNext.current = byVoice;
      ask(query);
    },
    forget: () => {
      voice.quiet();
      readNext.current = false;
    },
  };
}
