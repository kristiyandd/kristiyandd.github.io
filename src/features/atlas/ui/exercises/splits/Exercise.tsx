import { useState } from 'react';
import { fill } from '@shared/lib/template';
import { frameOf, pathOf, type Frame } from '../../../domain/plot';
import {
  SELECTORS,
  splitsData as makeSplitsData,
  splitsReport,
  type Selector,
  type SplitsReport,
  type SplitsSetting,
  type SplitsSpec,
} from '../../../domain/splits';
import { ClipArea, Legend, Plot } from '../../Plot';
import { Choices, Readings, Slider, Switch } from '../../controls';
import type { ExerciseProps } from '../../types';
import type { SplitsData } from './schema';
import './style.css';

const percent = (v: number) => `${(v * 100).toFixed(0)}%`;
const gapText = (v: number) => `${(v * 100).toFixed(1)}%`;
const money = (v: number) => v.toFixed(1);

function Curve({ frame, xs, ys, kind }: { frame: Frame; xs: readonly number[]; ys: readonly number[]; kind: string }) {
  const points = ys.map((y, i) => [xs[i] ?? 0, y] as const);
  return <path d={pathOf(frame, points)} className={`sp-curve sp-${kind}`} />;
}

function Chart({ data, report }: { data: SplitsData; report: SplitsReport }) {
  const { text } = data;
  const xs = report.lambdas.map((l) => Math.log10(l));
  const frame = frameOf({ x: [xs[0] ?? -2, xs.at(-1) ?? 2], y: data.view.y });
  const chosen = xs[report.chosen] ?? 0;
  const legend = [
    { cls: 'sp-validation', label: text.legend.validation },
    { cls: 'sp-test', label: text.legend.test },
    { cls: 'sp-future', label: text.legend.future },
    { cls: 'sp-chosen', label: text.legend.chosen },
  ];
  return (
    <figure className="m-0 grid gap-2">
      <Plot frame={frame} label={text.plot} xLabel={text.xLabel} yLabel={text.yLabel}>
        <ClipArea frame={frame}>
          <line x1={frame.x(chosen)} x2={frame.x(chosen)} y1={frame.top} y2={frame.bottom} className="sp-chosen" />
          <Curve frame={frame} xs={xs} ys={report.curves.future} kind="future" />
          <Curve frame={frame} xs={xs} ys={report.curves.validation} kind="validation" />
          <Curve frame={frame} xs={xs} ys={report.curves.test} kind="test" />
        </ClipArea>
      </Plot>
      <Legend items={legend} />
    </figure>
  );
}

function specOf(data: SplitsData): SplitsSpec {
  return {
    houses: data.houses,
    duplicates: data.duplicates,
    future: data.future,
    streets: data.streets,
    spread: data.spread,
    validation: data.validation,
    search: data.search,
  };
}

export default function SplitsExercise({ data, onWin }: ExerciseProps<SplitsData>) {
  const { text } = data;
  const [world] = useState(() => {
    const spec = specOf(data);
    return { spec, sets: makeSplitsData(spec, data.seed) };
  });
  const [state, setState] = useState(() => {
    const setting: SplitsSetting = {
      testShare: data.testShare.initial,
      dedupe: data.initialDedupe,
      select: data.initialSelect,
    };
    return { setting, report: splitsReport(world.sets, world.spec, setting, data.tolerance) };
  });
  const { setting, report } = state;

  function choose(next: SplitsSetting) {
    const r = splitsReport(world.sets, world.spec, next, data.tolerance);
    setState({ setting: next, report: r });
    if (r.reached) {
      onWin({ reported: money(r.reported), future: money(r.future), share: percent(next.testShare) });
    }
  }
  function setShare(testShare: number) {
    choose({ ...setting, testShare });
  }
  function setDedupe(dedupe: boolean) {
    choose({ ...setting, dedupe });
  }
  function setSelect(select: Selector) {
    choose({ ...setting, select });
  }

  const readings = [
    { label: text.train, value: money(report.train) },
    { label: text.validation, value: money(report.validation) },
    { label: text.reported, value: money(report.reported) },
    { label: text.future, value: money(report.future) },
    { label: text.gap, value: gapText(report.gap), good: report.reached },
  ];
  const note = fill(text.note, {
    train: report.sizes.train,
    validation: report.sizes.validation,
    test: report.sizes.test,
    removed: report.removed,
    future: data.future,
  });
  const peeked = report.honest ? null : <p className="caption m-0">{text.peeked}</p>;

  const choices = SELECTORS.map((s) => ({ value: s, name: data.text.selectors[s] }));
  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Chart data={data} report={report} />
        <div className="grid min-w-0 gap-3">
          <Slider
            label={text.testShare}
            range={data.testShare}
            value={setting.testShare}
            format={percent}
            onChange={setShare}
          />
          <Switch label={text.dedupe} checked={setting.dedupe} onChange={setDedupe} />
          <Choices label={data.text.select} options={choices} value={setting.select} onPick={setSelect} />
          <Readings items={readings} />
          {peeked}
          <p className="caption m-0">{note}</p>
        </div>
      </div>
    </div>
  );
}
