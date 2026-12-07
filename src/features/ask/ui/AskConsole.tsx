import { useState } from 'react';
import { fill } from '@shared/lib/template';
import { TabList, TabPanel, useTabIds } from '@shared/react/Tabs';
import type { Outcome } from '../domain/run';
import { shareLink } from '../domain/share';
import { stemOf } from '../domain/text';
import { AskForm, type VoiceCopy } from './AskForm';
import { MatchForm, MatchResult, matchSummary, type MatchUiCopy } from './MatchPanel';
import { TraceView, type TraceCopy } from './TraceView';
import type { Voice } from './useVoice';

export interface ConsoleCopy {
  readonly placeholder: string;
  readonly button: string;
  readonly suggestions: readonly string[];
  readonly route: string;
  readonly from: string;
  readonly timings: string;
  readonly ms: string;
  readonly share: string;
  readonly shared: string;
  readonly voice: VoiceCopy;
  readonly trace: TraceCopy;
}

export interface ModeCopy {
  readonly askTab: string;
  readonly tab: string;
  readonly tabs: string;
}

interface Props {
  readonly copy: ConsoleCopy;
  readonly match: MatchUiCopy & ModeCopy;
  readonly outcome: Outcome | null;
  readonly question: string | null;
  readonly busy: boolean;
  readonly voice: Voice;
  /** The outcome as words to read aloud, or null when there is nothing to read. */
  readonly spoken: string | null;
  readonly onAsk: (query: string, byVoice?: boolean) => void;
  readonly onMatch: (jobDescription: string) => void;
  /** Called on every keystroke, so the board can listen. */
  readonly onType: () => void;
}

function formatMs(ms: number): string {
  return ms < 0.05 ? '<0.1' : ms.toFixed(1);
}

function Highlighted({ text, terms }: { readonly text: string; readonly terms: readonly string[] }) {
  if (terms.length === 0) {
    return text;
  }
  const escaped = terms.map((t) => stemOf(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const parts = text.split(new RegExp(`(\\b(?:${escaped.join('|')})[\\w-]*)`, 'gi'));
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <mark key={`${part}-${String(i)}`} className="bg-transparent text-signal">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

/** Reads the answer aloud, or stops reading it. */
function ReadAloud({ text, voice, copy }: { readonly text: string; readonly voice: Voice; readonly copy: VoiceCopy }) {
  function toggle() {
    if (voice.speaking) {
      voice.quiet();
    } else {
      voice.read(text);
    }
  }

  return (
    <button
      type="button"
      className="telemetry border border-hairline px-2.5 py-1.5 hover:border-signal hover:text-fg"
      onClick={toggle}
    >
      {voice.speaking ? copy.quiet : copy.read}
    </button>
  );
}

/** Copies a link that asks the same question again, so a recruiter can send this answer on. */
function ShareButton({ question, copy }: { readonly question: string; readonly copy: ConsoleCopy }) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    await navigator.clipboard.writeText(shareLink(location.href, question));
    setCopied(true);
  }

  return (
    <button
      type="button"
      className="telemetry border border-hairline px-2.5 py-1.5 hover:border-signal hover:text-fg"
      onClick={() => {
        void copyLink();
      }}
    >
      {copied ? copy.shared : copy.share}
    </button>
  );
}

interface AnswerProps {
  readonly outcome: Exclude<Outcome, { readonly kind: 'match' }>;
  readonly copy: ConsoleCopy;
}

function Answer({ outcome, copy }: AnswerProps) {
  if (outcome.kind !== 'answer') {
    const text = outcome.kind === 'route' ? fill(copy.route, { label: outcome.label }) : outcome.text;
    return <p className={outcome.kind === 'blocked' ? 'text-flare' : 'text-fg'}>{text}</p>;
  }
  const slowest = outcome.steps.reduce<(typeof outcome.steps)[number] | undefined>(
    (a, b) => (a && a.ms >= b.ms ? a : b),
    undefined,
  );
  return (
    <div className="grid gap-3">
      <p className="text-lg leading-relaxed text-fg">
        <Highlighted text={outcome.text} terms={outcome.terms} />
      </p>
      <p className="caption">{fill(copy.from, { source: outcome.source })}</p>
      <ol className="telemetry m-0 flex list-none flex-wrap gap-x-5 gap-y-1 p-0" aria-label={copy.timings}>
        {outcome.steps.map((step) => (
          <li key={step.name} className={step === slowest ? 'text-flare' : undefined}>
            {step.name} <span className="text-fg">{fill(copy.ms, { ms: formatMs(step.ms) })}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

interface ResultActionsProps {
  readonly outcome: Outcome | null;
  readonly question: string | null;
  readonly spoken: string | null;
  readonly voice: Voice;
  readonly copy: ConsoleCopy;
}

/** Read the result aloud, and pass an answer on; outside the live region, so a label change is not announced. */
function ResultActions({ outcome, question, spoken, voice, copy }: ResultActionsProps) {
  const read = spoken !== null && voice.canSpeak;
  const share = outcome?.kind === 'answer' && question !== null;
  if (!read && !share) {
    return null;
  }
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {read ? <ReadAloud text={spoken} voice={voice} copy={copy.voice} /> : null}
      {share ? <ShareButton key={question} question={question} copy={copy} /> : null}
    </div>
  );
}

/** The hero console: ask the agents a question, or paste a role and let them match it against the CV. */
export function AskConsole(props: Props) {
  const { copy, match, outcome, question, busy, voice, spoken, onAsk, onMatch, onType } = props;
  const [mode, setMode] = useState(0);
  const ids = useTabIds();
  const matched = outcome?.kind === 'match' ? outcome.result : null;

  /** Switching to the other form stops the microphone, so a late result cannot ask from a hidden box. */
  function selectMode(next: number) {
    if (voice.listening) {
      voice.cancelListening();
    }
    setMode(next);
  }

  return (
    <div className="grid gap-4" data-console>
      <TabList ids={ids} label={match.tabs} tabs={[match.askTab, match.tab]} selected={mode} onSelect={selectMode} />
      <TabPanel ids={ids} selected={mode}>
        <AskForm copy={copy} busy={busy} hidden={mode !== 0} voice={voice} onAsk={onAsk} onType={onType} />
        <MatchForm copy={match} busy={busy} hidden={mode !== 1} onMatch={onMatch} onType={onType} />
      </TabPanel>
      <div className="min-h-24">
        <div aria-live="polite">
          {outcome && outcome.kind !== 'match' ? <Answer outcome={outcome} copy={copy} /> : null}
          {matched ? <p className="sr-only">{matchSummary(matched, match)}</p> : null}
        </div>
        {matched ? <MatchResult result={matched} copy={match} /> : null}
        <ResultActions outcome={outcome} question={question} spoken={spoken} voice={voice} copy={copy} />
        {outcome?.kind === 'answer' ? <TraceView key={question} trace={outcome.trace} copy={copy.trace} /> : null}
      </div>
    </div>
  );
}
