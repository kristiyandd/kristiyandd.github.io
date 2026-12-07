import { useState } from 'react';
import { fill } from '@shared/lib/template';
import { StrictIsland } from '@shared/react/StrictIsland';
import { TabList, TabPanel, useTabIds } from '@shared/react/Tabs';
import { useRequest } from '@shared/react/useRequest';
import { $incident } from '@shared/state/incidents';
import { next, posOf, record, refOf, score, type Pos, type Progress } from '../domain/incidents';
import { IncidentCard } from './IncidentCard';
import type { MissionControlProps, RoundView } from './types';
import { useProgress } from './useProgress';

interface ListProps {
  readonly round: RoundView;
  readonly pos: Pos;
  readonly progress: Progress;
  readonly label: string;
  readonly onPick: (item: number) => void;
}

function ProblemList({ round, pos, progress, label, onPick }: ListProps) {
  return (
    <ol className="m-0 grid list-none content-start gap-2 p-0" aria-label={label}>
      {round.items.map((item, i) => (
        <li key={item.symptom}>
          <button
            type="button"
            className="g-choice flex gap-3"
            aria-current={i === pos.item}
            data-state={progress[refOf({ round: pos.round, item: i })] === 1 ? 'good' : undefined}
            onClick={() => {
              onPick(i);
            }}
          >
            <span className="telemetry text-signal">{i + 1}</span>
            <span>{item.symptom}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

function MissionControlBody({ rounds, labels }: MissionControlProps) {
  const sizes = rounds.map((r) => r.items.length);
  const requested = useRequest($incident);
  const [chosen, setChosen] = useState<Pos>({ round: 0, item: 0 });
  const [progress, save] = useProgress();
  const tabs = useTabIds();
  const pos = (requested ? posOf(requested, sizes) : null) ?? chosen;
  const round = rounds[pos.round];
  const incident = round?.items[pos.item];
  if (!round || !incident) {
    return null;
  }
  const total = sizes.reduce((a, b) => a + b, 0);
  const { solved, first } = score(progress);
  const go = (target: Pos) => {
    $incident.set(null);
    setChosen(target);
  };

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabList
          ids={tabs}
          label={labels.rounds}
          tabs={rounds.map((r) => r.round)}
          selected={pos.round}
          onSelect={(i) => {
            go({ round: i, item: 0 });
          }}
        />
        <p className="telemetry m-0" aria-live="polite">
          {solved ? fill(labels.score, { n: solved, total, first }) : fill(labels.scoreEmpty, { total })}
        </p>
      </div>
      <TabPanel ids={tabs} selected={pos.round} className="grid gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <ProblemList
          round={round}
          pos={pos}
          progress={progress}
          label={labels.list}
          onPick={(item) => {
            go({ round: pos.round, item });
          }}
        />
        <IncidentCard
          key={refOf(pos)}
          incident={incident}
          seed={pos.round * 7 + pos.item + 3}
          position={fill(labels.position, { round: round.round, i: pos.item + 1, n: round.items.length })}
          labels={labels}
          onAnswer={(right) => {
            save(record(progress, refOf(pos), right));
          }}
          onNext={() => {
            go(next(pos, sizes));
          }}
        />
      </TabPanel>
    </div>
  );
}

export function MissionControl(props: MissionControlProps) {
  return (
    <StrictIsland>
      <MissionControlBody {...props} />
    </StrictIsland>
  );
}
