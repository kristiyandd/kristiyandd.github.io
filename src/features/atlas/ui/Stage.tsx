import { Suspense, useState } from 'react';
import { fill } from '@shared/lib/template';
import { Rich } from '@shared/react/Rich';
import { EXERCISES } from './exercises/registry';
import type { AtlasLabels, TopicView } from './types';

function Part({ title, children }: { readonly title: string; readonly children: React.ReactNode }) {
  return (
    <section className="grid gap-1.5">
      <h4 className="telemetry m-0 text-signal">{title}</h4>
      {children}
    </section>
  );
}

function Practice({ items }: { readonly items: TopicView['practice'] }) {
  return (
    <ul className="m-0 grid gap-2 pl-5">
      {items.map((p) => (
        <li key={p.url + p.text.slice(0, 20)}>
          {p.text}{' '}
          <a href={p.url} className="atlas-source" rel="noopener" target="_blank">
            {p.source}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** One exercise: the idea and its sourced practice beside the live exercise and its goal. */
export function Stage({
  topic,
  labels,
  onReached,
}: {
  readonly topic: TopicView;
  readonly labels: AtlasLabels;
  readonly onReached: (id: string) => void;
}) {
  const [won, setWon] = useState<string | null>(null);
  const Exercise = EXERCISES[topic.id];
  function win(values?: Readonly<Record<string, string>>) {
    setWon((prev) => prev ?? fill(topic.win, values));
    onReached(topic.id);
  }
  return (
    <article
      className="plate grid gap-6 p-5 sm:p-7 xl:grid-cols-[minmax(0,21rem)_minmax(0,1fr)]"
      aria-labelledby={`atlas-${topic.id}`}
    >
      <h3 id={`atlas-${topic.id}`} className="m-0 text-2xl font-semibold xl:col-span-2">
        {topic.title}
      </h3>
      <aside className="grid content-start gap-4">
        <Part title={labels.idea}>
          <p className="m-0">{topic.idea}</p>
        </Part>
        <Part title={labels.practice}>
          <Practice items={topic.practice} />
        </Part>
        <Part title={labels.mistake}>
          <p className="m-0">{topic.mistake}</p>
        </Part>
        <Part title={labels.measure}>
          <p className="m-0">{topic.measure}</p>
        </Part>
        {topic.used ? (
          <Part title={labels.used}>
            <p className="m-0">{topic.used}</p>
          </Part>
        ) : null}
      </aside>
      <div className="grid min-w-0 content-start gap-4">
        <p className="m-0 border-l-2 border-signal/60 pl-3">
          <b className="telemetry mr-2 text-signal">{labels.goal}</b>
          <Rich text={topic.goal} />
        </p>
        <Suspense fallback={<p className="telemetry">…</p>}>
          <Exercise data={topic.data as never} onWin={win} />
        </Suspense>
        {won !== null ? (
          <p
            className="m-0 flex gap-3 border border-lane-ml/50 bg-lane-ml/10 px-4 py-3 text-fg"
            role="status"
            data-goal
          >
            <b className="telemetry text-lane-ml">{labels.done}</b>
            {won}
          </p>
        ) : null}
      </div>
    </article>
  );
}
