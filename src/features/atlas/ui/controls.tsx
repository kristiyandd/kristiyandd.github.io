import { useId, type ChangeEvent, type MouseEvent } from 'react';

export { Slider } from '@shared/react/Slider';

export interface ChoiceOption<T> {
  readonly value: T;
  readonly name: string;
  /** Marks an option, e.g. 'good' once it is solved. */
  readonly state?: string | undefined;
}

/** Pick one of a few options: a labelled group of pressed-state buttons. */
export function Choices<T extends string | number>({
  label,
  options,
  value,
  onPick,
  columns = 'grid-cols-2',
}: {
  readonly label: string;
  readonly options: readonly ChoiceOption<T>[];
  readonly value: T;
  readonly onPick: (value: T) => void;
  /** Tailwind grid-column classes for the buttons. */
  readonly columns?: string;
}) {
  const id = useId();
  function picked(e: MouseEvent<HTMLButtonElement>) {
    const next = options[Number(e.currentTarget.dataset.index)];
    if (next !== undefined && next.value !== value) {
      onPick(next.value);
    }
  }
  return (
    <div className="g-panel" role="group" aria-labelledby={id}>
      <span id={id} className="g-label">
        {label}
      </span>
      <div className={`grid gap-2 ${columns}`}>
        {options.map((o, i) => (
          <button
            key={o.value}
            type="button"
            className="g-choice"
            data-index={i}
            data-state={o.state}
            aria-pressed={o.value === value}
            onClick={picked}
          >
            {o.name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Switch({
  label,
  checked,
  onChange,
}: {
  readonly label: string;
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
}) {
  function changed(e: ChangeEvent<HTMLInputElement>) {
    onChange(e.target.checked);
  }
  return (
    <label className="g-switch">
      <input type="checkbox" checked={checked} onChange={changed} />
      {label}
    </label>
  );
}

export interface Reading {
  readonly label: string;
  readonly value: string;
  readonly good?: boolean;
}

/** The live numbers of an exercise; the good ones are the ones that meet the goal. */
export function Readings({ items }: { readonly items: readonly Reading[] }) {
  return (
    <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(7.5rem,1fr))] gap-2">
      {items.map((item) => (
        <div key={item.label} className="g-panel gap-1">
          <dt className="g-label">{item.label}</dt>
          <dd className={`m-0 font-mono text-lg font-semibold ${item.good === true ? 'text-lane-ml' : 'text-fg'}`}>
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
