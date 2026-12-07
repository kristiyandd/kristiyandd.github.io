import { useId, type KeyboardEvent, type ReactNode } from 'react';

export interface TabIds {
  readonly tab: (index: number) => string;
  readonly panel: string;
}

/** Stable ids that tie each tab to the one panel it controls. */
export function useTabIds(): TabIds {
  const baseId = useId();
  return { tab: (index) => `${baseId}tab${String(index)}`, panel: `${baseId}panel` };
}

const STEP: Readonly<Record<string, (index: number, count: number) => number>> = {
  ArrowRight: (i, n) => (i + 1) % n,
  ArrowLeft: (i, n) => (i - 1 + n) % n,
  Home: () => 0,
  End: (_, n) => n - 1,
};

interface TabListProps {
  readonly ids: TabIds;
  readonly label: string;
  readonly tabs: readonly string[];
  readonly selected: number;
  readonly onSelect: (index: number) => void;
  readonly className?: string;
}

/** WAI-ARIA tabs with a roving tab stop: Tab enters on the selected tab, arrows, Home and End move and select. */
export function TabList({ ids, label, tabs, selected, onSelect, className = 'flex flex-wrap gap-2' }: TabListProps) {
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = STEP[event.key];
    if (!step || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    event.preventDefault();
    const next = step(selected, tabs.length);
    onSelect(next);
    document.getElementById(ids.tab(next))?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className={className}>
      {tabs.map((tab, i) => (
        <button
          key={tab}
          id={ids.tab(i)}
          type="button"
          role="tab"
          className="tab"
          aria-selected={i === selected}
          aria-controls={ids.panel}
          tabIndex={i === selected ? 0 : -1}
          onKeyDown={onKeyDown}
          onClick={() => {
            if (i !== selected) {
              onSelect(i);
            }
          }}
        >
          {tab}
        </button>
      ))}
    </div>
  );
}

interface TabPanelProps {
  readonly ids: TabIds;
  readonly selected: number;
  readonly className?: string;
  readonly children: ReactNode;
}

export function TabPanel({ ids, selected, className, children }: TabPanelProps) {
  return (
    <div id={ids.panel} role="tabpanel" aria-labelledby={ids.tab(selected)} className={className}>
      {children}
    </div>
  );
}
