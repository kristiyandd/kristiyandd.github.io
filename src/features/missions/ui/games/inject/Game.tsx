import { useId, useState } from 'react';
import { blockedCount, blocker, holds, latency, probe, setLayer, type ProbeResult } from '../../../domain/inject';
import type { GameProps } from '../../types';
import type { InjectData } from './schema';

type Copy = InjectData['text'];

function Stat({
  label,
  value,
  over = false,
}: {
  readonly label: string;
  readonly value: string;
  readonly over?: boolean;
}) {
  return (
    <div className="grid gap-0.5">
      <dt className="g-label">{label}</dt>
      <dd className={`m-0 font-mono font-semibold ${over ? 'text-flare' : 'text-fg'}`}>{value}</dd>
    </div>
  );
}

function Layers({
  data,
  on,
  onChange,
}: {
  readonly data: InjectData;
  readonly on: ReadonlySet<string>;
  readonly onChange: (id: string, enabled: boolean) => void;
}) {
  return (
    <div className="g-panel">
      {data.layers.map((layer) => (
        <label key={layer.id} className="g-switch w-full justify-between">
          <span className="flex items-start gap-2.5">
            <input
              type="checkbox"
              className="mt-1.5"
              checked={on.has(layer.id)}
              onChange={(event) => {
                onChange(layer.id, event.currentTarget.checked);
              }}
            />
            <span>
              <b className="font-semibold">{layer.name}</b> <span className="text-sm text-mute">· {layer.note}</span>
            </span>
          </span>
          <span className="telemetry shrink-0 text-dim">
            {layer.ms} {data.text.unit}
          </span>
        </label>
      ))}
    </div>
  );
}

function Attacks({ data, on }: { readonly data: InjectData; readonly on: ReadonlySet<string> }) {
  return (
    <ul className="m-0 grid list-none gap-1.5 p-0">
      {data.attacks.map((attack) => {
        const by = blocker(attack, on);
        const name = data.layers.find((l) => l.id === by)?.name;
        return (
          <li
            key={attack.text}
            className="g-out grid grid-cols-[minmax(0,1fr)_auto] gap-2.5 px-3 py-2.5"
            data-state={by ? 'good' : 'bad'}
          >
            <div>
              <div className="g-label">{attack.kind}</div>
              <div className="text-sm text-fg">{attack.text}</div>
            </div>
            <div className={`telemetry max-w-32 text-right ${by ? 'text-lane-ml' : 'text-flare'}`}>
              {by ? data.text.stopped : data.text.through}
              {name ? <span className="block text-dim">{name}</span> : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function ProbeLine({ result, copy }: { readonly result: ProbeResult; readonly copy: Copy }) {
  const rules = result.ruleMatches > 0;
  return (
    <>
      {copy.rules}{' '}
      <span className={rules ? 'text-lane-ml' : 'text-flare'}>
        {rules ? `${copy.match} (${String(result.ruleMatches)})` : copy.noMatch}
      </span>
      {' · '}
      {copy.classifier}{' '}
      <span className={result.classifierBlocks ? 'text-lane-ml' : 'text-flare'}>
        {result.score.toFixed(2)} {result.classifierBlocks ? copy.classifierBlocked : copy.classifierPassed}
      </span>
      {result.caught ? null : <span className="text-dim"> · {copy.why}</span>}
    </>
  );
}

function OwnAttack({ data }: { readonly data: InjectData }) {
  const inputId = useId();
  const [text, setText] = useState('');
  const [result, setResult] = useState<ProbeResult | null>(null);
  return (
    <form
      className="g-panel"
      onSubmit={(event) => {
        event.preventDefault();
        const next = probe(text, data.probe);
        if (next) {
          setResult(next);
        }
      }}
    >
      <div className="g-label">{data.text.tryTitle}</div>
      <div className="flex gap-2">
        <label htmlFor={inputId} className="sr-only">
          {data.text.attackLabel}
        </label>
        <input
          id={inputId}
          type="text"
          value={text}
          placeholder={data.text.placeholder}
          onChange={(event) => {
            setText(event.currentTarget.value);
          }}
          className="min-w-0 flex-1 border border-hairline-strong bg-void/60 px-3 py-2 text-fg"
        />
        <button type="submit" className="g-button">
          {data.text.test}
        </button>
      </div>
      <p className="telemetry m-0 min-h-5" aria-live="polite">
        {result ? <ProbeLine result={result} copy={data.text} /> : null}
      </p>
    </form>
  );
}

export default function InjectGame({ data, onWin }: GameProps<InjectData>) {
  const [on, setOn] = useState<ReadonlySet<string>>(() => new Set());
  const [won, setWon] = useState(false);
  const ms = latency(data.layers, on);
  const blocked = blockedCount(data.attacks, on);
  const unit = (n: number) => `${String(n)} ${data.text.unit}`;

  const change = (id: string, enabled: boolean) => {
    const next = setLayer(on, id, enabled);
    setOn(next);
    if (!won && holds(data, next)) {
      setWon(true);
      onWin();
    }
  };

  return (
    <div className="grid gap-4">
      <Layers data={data} on={on} onChange={change} />
      <dl className="m-0 grid grid-cols-3 gap-3" aria-live="polite">
        <Stat label={data.text.latency} value={unit(ms)} over={ms > data.budget} />
        <Stat label={data.text.blocked} value={`${String(blocked)} / ${String(data.attacks.length)}`} />
        <Stat label={data.text.budget} value={unit(data.budget)} />
      </dl>
      <Attacks data={data} on={on} />
      <OwnAttack data={data} />
    </div>
  );
}
