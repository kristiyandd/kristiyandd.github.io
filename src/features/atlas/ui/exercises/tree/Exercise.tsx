import { useState } from 'react';
import { seeded } from '@shared/lib/random';
import { fill } from '@shared/lib/template';
import { frameOf } from '../../../domain/plot';
import { fieldData, probability, regionGrid, treeReport, type Box, type TreeSetting } from '../../../domain/tree';
import { FieldFigure } from '../../Field';
import { Readings, Slider } from '../../controls';
import { percent, points, whole } from '../../format';
import type { ExerciseProps } from '../../types';
import type { TreeData } from './schema';

export default function TreeExercise({ data, onWin }: ExerciseProps<TreeData>) {
  const { text } = data;
  const [sets] = useState(() => fieldData({ ...data, extra: 0 }, seeded(data.seed)));
  const [setting, setSetting] = useState<TreeSetting>({ depth: data.depth.initial, minLeaf: data.minLeaf.initial });
  const report = treeReport(sets, setting, data.goal);
  const box: Box = { x: [0, data.size], y: [0, data.size] };
  const size = { columns: data.view.columns, rows: data.view.rows };
  const cells = regionGrid((x) => probability(report.tree, x), box, size);
  const frame = frameOf({ x: box.x, y: box.y });

  function choose(next: TreeSetting) {
    setSetting(next);
    const r = treeReport(sets, next, data.goal);
    if (r.reached) {
      onWin({
        depth: String(next.depth),
        leaf: String(next.minLeaf),
        validation: percent(r.validation),
        gap: points(r.gap),
      });
    }
  }
  function setDepth(depth: number) {
    choose({ ...setting, depth });
  }
  function setMinLeaf(minLeaf: number) {
    choose({ ...setting, minLeaf });
  }

  const readings = [
    { label: text.validation, value: percent(report.validation), good: report.validation >= data.goal.accuracy },
    { label: text.train, value: percent(report.train) },
    { label: text.gap, value: points(report.gap), good: report.gap <= data.goal.gap },
    { label: text.leaves, value: String(report.leaves) },
  ];
  const note = fill(text.note, { train: sets.train.length, validation: sets.validation.length });

  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <FieldFigure
          frame={frame}
          text={text}
          cells={cells}
          grid={{ box, ...size }}
          train={sets.train}
          held={sets.validation}
        />
        <div className="grid min-w-0 gap-3">
          <Slider label={text.depth} range={data.depth} value={setting.depth} format={whole} onChange={setDepth} />
          <Slider
            label={text.minLeaf}
            range={data.minLeaf}
            value={setting.minLeaf}
            format={whole}
            onChange={setMinLeaf}
          />
          <Readings items={readings} />
          <p className="caption m-0">{note}</p>
        </div>
      </div>
    </div>
  );
}
