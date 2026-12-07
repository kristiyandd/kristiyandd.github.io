import { useId, useState, type ChangeEvent, type SubmitEvent } from 'react';
import type { HearingError } from '../domain/voice';
import type { Voice } from './useVoice';

export interface VoiceCopy {
  readonly ask: string;
  readonly stop: string;
  readonly note: string;
  readonly listening: string;
  readonly read: string;
  readonly quiet: string;
  readonly errors: Readonly<Record<HearingError, string>>;
}

export interface AskFormCopy {
  readonly placeholder: string;
  readonly button: string;
  readonly suggestions: readonly string[];
  readonly voice: VoiceCopy;
}

interface AskFormProps {
  readonly copy: AskFormCopy;
  readonly busy: boolean;
  readonly hidden: boolean;
  readonly voice: Voice;
  /** Asks a question; `byVoice` when it was spoken, so the answer is read back. */
  readonly onAsk: (query: string, byVoice?: boolean) => void;
  readonly onType: () => void;
}

/** A microphone drawn as inline SVG, so it needs no icon font. */
function MicGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

/** What the line under the box says: why listening failed, that it is listening, or where the audio goes. */
function voiceStatus(voice: Voice, copy: VoiceCopy): string {
  if (voice.error) {
    return copy.errors[voice.error];
  }
  return voice.listening ? copy.listening : copy.note;
}

interface MicProps {
  readonly voice: Voice;
  readonly copy: VoiceCopy;
  readonly onHear: (text: string, final: boolean) => void;
  /** The id of the line that says where the audio goes, read with the button's name. */
  readonly describedBy: string;
}

/** Starts or stops listening for a spoken question. */
function MicButton({ voice, copy, onHear, describedBy }: MicProps) {
  function toggle() {
    if (voice.listening) {
      voice.cancelListening();
    } else {
      voice.listen(onHear);
    }
  }

  return (
    <button
      type="button"
      className="mic telemetry border border-hairline p-1.5 hover:border-signal hover:text-fg"
      aria-label={voice.listening ? copy.stop : copy.ask}
      aria-describedby={describedBy}
      title={voice.listening ? copy.stop : copy.ask}
      data-listening={voice.listening}
      onClick={toggle}
    >
      <MicGlyph />
    </button>
  );
}

/** The question box, with a microphone where the browser can listen, and a few questions to start from. */
export function AskForm({ copy, busy, hidden, voice, onAsk, onType }: AskFormProps) {
  const [query, setQuery] = useState('');
  const inputId = useId();
  const statusId = useId();

  /** Typing or asking by hand takes over from the microphone. */
  function takeOver() {
    if (voice.listening) {
      voice.cancelListening();
    }
    voice.clearError();
  }

  function edit(event: ChangeEvent<HTMLInputElement>) {
    takeOver();
    setQuery(event.target.value);
    onType();
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    takeOver();
    onAsk(query);
  }

  function pick(suggestion: string) {
    takeOver();
    setQuery(suggestion);
    onAsk(suggestion);
  }

  function hear(text: string, final: boolean) {
    setQuery(text);
    onType();
    if (final && text) {
      onAsk(text, true);
    }
  }

  return (
    <div className="grid gap-4" hidden={hidden}>
      <form onSubmit={submit} className="plate flex items-center gap-3 px-4 py-3" aria-busy={busy}>
        <span className="telemetry text-signal" aria-hidden="true">
          &gt;
        </span>
        <label htmlFor={inputId} className="sr-only">
          {copy.placeholder}
        </label>
        <input
          id={inputId}
          value={query}
          onChange={edit}
          placeholder={copy.placeholder}
          autoComplete="off"
          className="w-0 min-w-0 flex-1 bg-transparent text-fg placeholder:text-dim focus:outline-none"
        />
        {voice.canListen ? <MicButton voice={voice} copy={copy.voice} onHear={hear} describedBy={statusId} /> : null}
        <button type="submit" className="telemetry border border-signal/60 px-3 py-1.5 text-signal hover:bg-signal/10">
          {copy.button}
        </button>
      </form>
      {voice.canListen ? (
        <p id={statusId} className="caption m-0" role="status">
          {voiceStatus(voice, copy.voice)}
        </p>
      ) : null}
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {copy.suggestions.map((s) => (
          <li key={s}>
            <button
              type="button"
              onClick={() => {
                pick(s);
              }}
              className="telemetry border border-hairline px-2.5 py-1.5 hover:border-hairline-strong hover:text-fg"
            >
              {s}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
