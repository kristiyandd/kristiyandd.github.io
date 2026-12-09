import { useState } from 'react';
import { seeded } from '@shared/lib/random';
import { fill } from '@shared/lib/template';
import {
  forestBank,
  forestProbability,
  forestReport,
  meanCurve,
  singleAccuracy,
  type ForestBank,
  type ForestSets,
} from '../../../domain/forest';
import { frameOf, pathOf } from '../../../domain/plot';
import { fieldData, regionGrid, type Box } from '../../../domain/tree';
import { FieldFigure } from '../../Field';
import { Legend, Plot } from '../../Plot';
import { Readings, Slider } from '../../controls';
import { percent, points, whole } from '../../format';
import type { ExerciseProps } from '../../types';
import type { ForestData } from './schema';
import './style.css';

interface Setting {
  readonly trees: number;
  readonly maxFeatures: number;
}

function setsOf(data: ForestData): ForestSets {
  const drawn = fieldData({ ...data, validation: data.test }, seeded(data.seed));
  return { train: drawn.train, test: drawn.validation };
}

function grow(data: ForestData, sets: ForestSets, maxFeatures: number): ForestBank {
  const seeds = Array.from({ length: data.reseeds }, (_, i) => data.firstSeed + i);
  return forestBank(sets, { trees: data.trees.max, maxFeatures }, seeds);
}

function Boundary({
  data,
  sets,
  bank,
  trees,
}: {
  data: ForestData;
  sets: ForestSets;
  bank: ForestBank;
  trees: number;
}) {
  const { text } = data;
  const box: Box = { x: [0, data.size], y: [0, data.size] };
  const grid = { columns: data.view.columns, rows: data.view.rows };
  const rest = Array.from({ length: data.extra }, () => data.size / 2);
  const cells = regionGrid((x) => forestProbability(bank.trees, trees, x), box, grid, rest);
  const frame = frameOf({ x: box.x, y: box.y });
  return <FieldFigure frame={frame} text={text} cells={cells} grid={{ box, ...grid }} train={sets.train} />;
}

function Curve({ data, bank, trees, single }: { data: ForestData; bank: ForestBank; trees: number; single: number }) {
  const { text } = data;
  const [lo, hi] = data.view.accuracy;
  const frame = frameOf({ x: [0, data.trees.max], y: [lo * 100, hi * 100] });
  const curve = meanCurve(bank);
  const line = curve.map((a, i) => [i + 1, a * 100] as const);
  const now = (curve[trees - 1] ?? 0) * 100;
  const level = (v: number) => pathOf(frame, [[0, v * 100] as const, [data.trees.max, v * 100] as const]);
  const legend = [
    { cls: 'fo-forest', label: text.curveLegend.forest },
    { cls: 'fo-single', label: text.curveLegend.single },
    { cls: 'fo-target', label: text.curveLegend.target },
  ];
  return (
    <figure className="m-0 grid gap-2">
      <Plot frame={frame} label={text.curve} xLabel={text.treesAxis} yLabel={text.accuracyAxis}>
        <path d={level(single)} className="fo-path fo-single" />
        <path d={level(single + data.goal.margin)} className="fo-path fo-target" />
        <path d={pathOf(frame, line)} className="atlas-line fo-path fo-forest" />
        <circle cx={frame.x(trees)} cy={frame.y(now)} r={4} className="fo-now" />
      </Plot>
      <Legend items={legend} />
    </figure>
  );
}

export default function ForestExercise({ data, onWin }: ExerciseProps<ForestData>) {
  const { text } = data;
  const [sets] = useState(() => setsOf(data));
  const [single] = useState(() => singleAccuracy(sets));
  const [setting, setSetting] = useState<Setting>({ trees: data.trees.initial, maxFeatures: data.maxFeatures.initial });
  const [banks, setBanks] = useState<Readonly<Record<number, ForestBank>>>(() => ({
    [setting.maxFeatures]: grow(data, sets, setting.maxFeatures),
  }));
  const bank = banks[setting.maxFeatures] ?? grow(data, sets, setting.maxFeatures);
  const report = forestReport(bank, setting.trees, single, data.goal);

  function choose(next: Setting, nextBank: ForestBank) {
    setSetting(next);
    const r = forestReport(nextBank, next.trees, single, data.goal);
    if (r.reached) {
      onWin({
        trees: String(next.trees),
        features: String(next.maxFeatures),
        mean: percent(r.mean),
        spread: points(r.spread),
        single: percent(single),
        reseeds: String(data.reseeds),
      });
    }
  }
  function setTrees(trees: number) {
    choose({ ...setting, trees }, bank);
  }
  function setMaxFeatures(maxFeatures: number) {
    const known = banks[maxFeatures];
    const next = known ?? grow(data, sets, maxFeatures);
    if (known === undefined) {
      setBanks({ ...banks, [maxFeatures]: next });
    }
    choose({ ...setting, maxFeatures }, next);
  }

  const readings = [
    { label: text.mean, value: percent(report.mean), good: report.mean >= single + data.goal.margin },
    { label: text.spread, value: points(report.spread), good: report.spread <= data.goal.spread },
    { label: text.single, value: percent(single) },
    { label: text.oob, value: percent(report.oob) },
  ];
  const note = fill(text.note, {
    train: sets.train.length,
    test: sets.test.length,
    extra: data.extra,
    reseeds: data.reseeds,
  });

  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-2">
        <Boundary data={data} sets={sets} bank={bank} trees={setting.trees} />
        <Curve data={data} bank={bank} trees={setting.trees} single={single} />
      </div>
      <div className="mt-4 grid min-w-0 gap-3">
        <Slider label={text.trees} range={data.trees} value={setting.trees} format={whole} onChange={setTrees} />
        <Slider
          label={text.maxFeatures}
          range={data.maxFeatures}
          value={setting.maxFeatures}
          format={whole}
          onChange={setMaxFeatures}
        />
        <Readings items={readings} />
        <p className="caption m-0">{note}</p>
      </div>
    </div>
  );
}
