import type { AlternativesView, LessonLabels } from './types';

interface Props {
  readonly data: AlternativesView;
  readonly labels: LessonLabels['alternatives'];
  readonly onToggle: (open: boolean) => void;
}

export function Alternatives({ data, labels, onToggle }: Props) {
  const count = data.groups.reduce((n, g) => n + g.items.length, 0);
  return (
    <details
      className="lesson-panel"
      onToggle={(event) => {
        onToggle(event.currentTarget.open);
      }}
    >
      <summary>
        {labels.summary} <span className="telemetry">{count}</span>
      </summary>
      <div className="grid gap-5 pt-4">
        <section className="grid gap-2">
          <h4 className="telemetry m-0 text-signal">{labels.byData}</h4>
          <dl className="m-0 grid gap-2">
            {data.byData.map((row) => (
              <div key={row.data}>
                <dt className="font-semibold text-fg">{row.data}</dt>
                <dd className="m-0">{row.choice}</dd>
              </div>
            ))}
          </dl>
          <p className="caption m-0">{data.howIDecide}</p>
        </section>
        {data.groups.map((group) => (
          <section key={group.name} className="grid gap-2">
            <h4 className="telemetry m-0 text-signal">{group.name}</h4>
            <dl className="m-0 grid gap-3">
              {group.items.map((item) => (
                <div key={item.tool}>
                  <dt className="font-semibold text-fg">
                    {item.tool}
                    {item.used ? <em className="telemetry ml-2 text-signal not-italic">{labels.used}</em> : null}
                  </dt>
                  <dd className="m-0 grid gap-1">
                    <span>
                      <b className="text-fg">{labels.useWhen}: </b>
                      {item.useWhen}
                    </span>
                    <span>
                      <b className="text-fg">{labels.skipWhen}: </b>
                      {item.skipWhen}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </details>
  );
}
