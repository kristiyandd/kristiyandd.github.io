import { useState } from 'react';
import { fill } from '@shared/lib/template';
import { StrictIsland } from '@shared/react/StrictIsland';
import { countReached } from '../domain/progress';
import { Stage } from './Stage';
import type { AtlasLabels, ThemeView, TopicView } from './types';
import { useReached } from './useReached';

export interface AtlasProps {
  readonly themes: readonly ThemeView[];
  readonly labels: AtlasLabels;
}

function Tile({
  topic,
  active,
  reached,
  label,
  onPick,
}: {
  readonly topic: TopicView;
  readonly active: boolean;
  readonly reached: boolean;
  readonly label: string;
  readonly onPick: (id: string) => void;
}) {
  function pick() {
    onPick(topic.id);
  }
  return (
    <button type="button" className="tile atlas-tile" aria-pressed={active} onClick={pick}>
      <b className="font-display text-lg font-semibold text-fg">{topic.title}</b>
      <span className="text-sm">{topic.blurb}</span>
      {reached ? <span className="telemetry text-lane-ml">✓ {label}</span> : null}
    </button>
  );
}

function AtlasBody({ themes, labels }: AtlasProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const [reached, markReached] = useReached();
  const topics = themes.flatMap((t) => t.topics);
  const active = topics.find((t) => t.id === picked);
  const progress = fill(labels.progress, {
    done: String(
      countReached(
        reached,
        topics.map((t) => t.id),
      ),
    ),
    n: String(topics.length),
  });
  return (
    <div className="grid gap-8">
      <p className="telemetry m-0 text-signal" aria-live="polite">
        {progress}
      </p>
      {themes.map((theme) => (
        <section key={theme.id} className="grid gap-3" aria-labelledby={`theme-${theme.id}`}>
          <h3 id={`theme-${theme.id}`} className="telemetry m-0">
            {theme.name}
          </h3>
          <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-3">
            {theme.topics.map((topic) => (
              <li key={topic.id}>
                <Tile
                  topic={topic}
                  active={topic.id === picked}
                  reached={reached.has(topic.id)}
                  label={labels.reached}
                  onPick={setPicked}
                />
              </li>
            ))}
          </ul>
          {active?.theme === theme.id ? (
            <Stage key={active.id} topic={active} labels={labels} onReached={markReached} />
          ) : null}
        </section>
      ))}
      {active ? null : <p className="caption m-0">{labels.pick}</p>}
    </div>
  );
}

export function Atlas(props: AtlasProps) {
  return (
    <StrictIsland>
      <AtlasBody {...props} />
    </StrictIsland>
  );
}
