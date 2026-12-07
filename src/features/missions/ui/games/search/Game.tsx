import type { z } from 'astro/zod';
import { useId, useState, type CSSProperties } from 'react';
import { isSolved, rank, scoreDocuments, type Ranked } from '../../../domain/search';
import type { GameProps } from '../../types';
import type { searchData } from './schema';

type SearchData = z.infer<typeof searchData>;
type Labels = SearchData['labels'];

function Meter({ value, tone }: { readonly value: number; readonly tone: string }) {
  return <span className="g-meter block" style={{ '--value': value, '--tone': tone } as CSSProperties} />;
}

function Row({ item, place, answer }: { readonly item: Ranked; readonly place: number; readonly answer: boolean }) {
  const frame = answer ? 'border-lane-ml' : '';
  const lit = item.reranked ? 'bg-signal/5' : '';
  return (
    <li
      className={`g-panel grid-cols-[2rem_minmax(0,1fr)] items-center gap-x-3 sm:grid-cols-[2rem_minmax(0,1fr)_9rem] ${frame} ${lit}`}
    >
      <b className="font-mono text-fg">#{place}</b>
      <span className="text-sm text-fg">
        <span className={`mr-1.5 font-mono ${answer ? 'text-lane-ml' : 'text-dim'}`}>{item.doc.id}</span>
        {item.doc.text}
      </span>
      <span className="col-span-2 grid gap-1 sm:col-span-1" aria-hidden="true">
        <Meter value={item.keyword} tone="var(--color-lane-web)" />
        <Meter value={item.vector} tone="var(--color-signal)" />
        {item.reranked ? <Meter value={item.doc.rerank} tone="var(--color-lane-ml)" /> : null}
      </span>
    </li>
  );
}

interface ControlsProps {
  readonly labels: Labels;
  readonly alpha: number;
  readonly rerank: boolean;
  readonly onAlpha: (alpha: number) => void;
  readonly onRerank: (rerank: boolean) => void;
}

function Controls({ labels, alpha, rerank, onAlpha, onRerank }: ControlsProps) {
  const sliderId = useId();
  const weight = `${labels.weight} ${alpha.toFixed(2)}`;
  return (
    <div className="g-panel gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="g-label">{labels.keyword}</span>
        <output htmlFor={sliderId} className="font-mono text-fg">
          {weight}
        </output>
        <span className="g-label">{labels.vector}</span>
      </div>
      <label htmlFor={sliderId} className="sr-only">
        {labels.slider}
      </label>
      <input
        id={sliderId}
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={alpha}
        aria-valuetext={weight}
        className="w-full accent-[var(--color-signal)]"
        onChange={(event) => {
          onAlpha(Number(event.currentTarget.value));
        }}
      />
      <label className="g-switch">
        <input
          type="checkbox"
          checked={rerank}
          onChange={(event) => {
            onRerank(event.currentTarget.checked);
          }}
        />
        {labels.rerank}
      </label>
    </div>
  );
}

export default function SearchGame({ data, onWin }: GameProps<SearchData>) {
  const [alpha, setAlpha] = useState(0);
  const [rerank, setRerank] = useState(false);
  const [won, setWon] = useState(false);
  const scores = scoreDocuments(data);
  const ranked = rank(data.documents, scores, alpha, rerank);

  const update = (nextAlpha: number, nextRerank: boolean) => {
    setAlpha(nextAlpha);
    setRerank(nextRerank);
    if (!won && isSolved(rank(data.documents, scores, nextAlpha, nextRerank), data.answer)) {
      setWon(true);
      onWin();
    }
  };

  return (
    <div className="grid gap-3">
      <div className="g-panel gap-1">
        <span className="g-label">{data.labels.query}</span>
        <q className="text-base text-fg">{data.query}</q>
      </div>
      <Controls
        labels={data.labels}
        alpha={alpha}
        rerank={rerank}
        onAlpha={(a) => {
          update(a, rerank);
        }}
        onRerank={(r) => {
          update(alpha, r);
        }}
      />
      <ol className="m-0 grid list-none gap-1.5 p-0" aria-label={data.labels.results}>
        {ranked.map((item, i) => (
          <Row key={item.doc.id} item={item} place={i + 1} answer={item.doc.id === data.answer} />
        ))}
      </ol>
      <p className="m-0 font-mono text-xs text-dim">{data.labels.legend}</p>
    </div>
  );
}
