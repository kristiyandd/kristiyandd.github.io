import { useId, type ChangeEvent } from 'react';

export interface SliderRange {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

/** A labelled range input with its current value shown beside the label. */
export function Slider({
  label,
  range,
  value,
  format,
  onChange,
}: {
  readonly label: string;
  readonly range: SliderRange;
  readonly value: number;
  readonly format: (value: number) => string;
  readonly onChange: (value: number) => void;
}) {
  const id = useId();
  function changed(e: ChangeEvent<HTMLInputElement>) {
    onChange(Number(e.target.value));
  }
  return (
    <div className="g-panel">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="g-label">
          {label}
        </label>
        <output htmlFor={id} className="font-mono font-semibold text-fg">
          {format(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="w-full accent-signal"
        min={range.min}
        max={range.max}
        step={range.step}
        value={value}
        onChange={changed}
      />
    </div>
  );
}
