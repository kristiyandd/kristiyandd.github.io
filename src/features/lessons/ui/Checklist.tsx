import { useState } from 'react';
import { hasConflict, verdict } from '../domain/verdict';
import type { ChecklistView, LessonLabels } from './types';

interface Props {
  readonly data: ChecklistView;
  readonly labels: LessonLabels['checklist'];
  readonly onToggle: (open: boolean) => void;
}

function Box({
  text,
  checked,
  onChange,
}: {
  readonly text: string;
  readonly checked: boolean;
  readonly onChange: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 py-1">
      <input type="checkbox" checked={checked} onChange={onChange} className="mt-1.5 accent-[var(--color-signal)]" />
      <span>{text}</span>
    </label>
  );
}

export function Checklist({ data, labels, onToggle }: Props) {
  const [ticked, setTicked] = useState<ReadonlySet<string>>(() => new Set());
  const toggle = (item: string) => {
    setTicked((prev) => {
      const next = new Set(prev);
      if (next.has(item)) {
        next.delete(item);
      } else {
        next.add(item);
      }
      return next;
    });
  };
  const code = ticked.has(data.codeItem);
  const result = verdict({
    gains: data.gains.filter((g) => ticked.has(g)).length,
    against: data.against.filter((a) => ticked.has(a)).length,
    code,
  });
  const note = hasConflict(ticked, data.conflict, code) ? ` ${data.conflict.note}` : '';

  return (
    <details
      className="lesson-panel"
      onToggle={(event) => {
        onToggle(event.currentTarget.open);
      }}
    >
      <summary>{data.title}</summary>
      <div className="grid gap-3 pt-4">
        <h4 className="telemetry m-0 text-signal">{labels.gains}</h4>
        {data.gains.map((g) => (
          <Box
            key={g}
            text={g}
            checked={ticked.has(g)}
            onChange={() => {
              toggle(g);
            }}
          />
        ))}
        <h4 className="telemetry m-0 text-signal">{labels.against}</h4>
        {[...data.against, data.codeItem].map((a) => (
          <Box
            key={a}
            text={a}
            checked={ticked.has(a)}
            onChange={() => {
              toggle(a);
            }}
          />
        ))}
        <p className="m-0 border-l-2 border-signal/60 pl-3 text-fg" aria-live="polite">
          {data.verdicts[result]}
          {note}
        </p>
      </div>
    </details>
  );
}
