import type { ChangeEvent } from 'react';

export { Slider } from '@shared/react/Slider';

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
