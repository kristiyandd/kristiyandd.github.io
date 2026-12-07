import { Suspense, useState } from 'react';
import { emphasis } from '@shared/lib/emphasis';
import { fill } from '@shared/lib/template';
import { StrictIsland } from '@shared/react/StrictIsland';
import { useRequest } from '@shared/react/useRequest';
import { $mission } from '@shared/state/missions';
import { GAMES } from './games/registry';
import type { MissionLabels, MissionView } from './types';

export interface MissionsProps {
  readonly missions: readonly MissionView[];
  readonly labels: MissionLabels;
}

function Rich({ text }: { readonly text: string }) {
  return emphasis(text).map((s, i) =>
    s.strong ? (
      <b key={`${s.text}-${String(i)}`} className="font-semibold text-fg">
        {s.text}
      </b>
    ) : (
      s.text
    ),
  );
}

function Stage({ mission, labels }: { readonly mission: MissionView; readonly labels: MissionLabels }) {
  const [won, setWon] = useState<string | null>(null);
  const Game = GAMES[mission.id];
  return (
    <article className="plate grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
      <h3 className="m-0 text-2xl font-semibold lg:col-span-2">{mission.title}</h3>
      <aside className="grid content-start gap-4">
        <section className="grid gap-1.5">
          <h4 className="telemetry m-0 text-signal">{labels.idea}</h4>
          <p className="m-0">{mission.idea}</p>
        </section>
        <section className="grid gap-1.5">
          <h4 className="telemetry m-0 text-signal">{labels.how}</h4>
          <ol className="m-0 grid gap-1.5 pl-5">
            {mission.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </section>
        <section className="grid gap-1.5">
          <h4 className="telemetry m-0 text-signal">{labels.used}</h4>
          <p className="m-0">{mission.used}</p>
        </section>
      </aside>
      <div className="grid content-start gap-4">
        <p className="m-0 border-l-2 border-signal/60 pl-3">
          <b className="telemetry mr-2 text-signal">{labels.goal}</b>
          <Rich text={mission.goal} />
        </p>
        <Suspense fallback={<p className="telemetry">…</p>}>
          <Game
            data={mission.data as never}
            onWin={(values) => {
              setWon((prev) => prev ?? fill(mission.win, values));
            }}
          />
        </Suspense>
        {won !== null ? (
          <p className="m-0 flex gap-3 border border-lane-ml/50 bg-lane-ml/10 px-4 py-3 text-fg" role="status">
            <b className="telemetry text-lane-ml">{labels.done}</b>
            {won}
          </p>
        ) : null}
      </div>
    </article>
  );
}

function MissionsBody({ missions, labels }: MissionsProps) {
  const requested = useRequest($mission);
  const [picked, setPicked] = useState<string | null>(null);
  const activeId = requested ?? picked;
  const active = missions.find((m) => m.id === activeId);
  return (
    <div className="grid gap-6">
      <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-5">
        {missions.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              className="tile mission-card"
              aria-pressed={m.id === activeId}
              onClick={() => {
                $mission.set(null);
                setPicked(m.id);
              }}
            >
              <span className="telemetry text-signal">{m.concept}</span>
              <span className="telemetry">
                {labels.mission} {m.n}, {m.time}
              </span>
              <b className="font-display text-lg font-semibold text-fg">{m.title}</b>
              <span className="text-sm">{m.blurb}</span>
            </button>
          </li>
        ))}
      </ul>
      {active ? (
        <Stage key={active.id} mission={active} labels={labels} />
      ) : (
        <p className="caption m-0">{labels.pick}</p>
      )}
    </div>
  );
}

export function Missions(props: MissionsProps) {
  return (
    <StrictIsland>
      <MissionsBody {...props} />
    </StrictIsland>
  );
}
