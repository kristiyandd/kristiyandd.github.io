import { useState } from 'react';
import type { RefObject, CSSProperties, KeyboardEvent } from 'react';
import { StrictIsland } from '@shared/react/StrictIsland';
import { cardDuration, step, type Position } from '../domain/pace';
import { LessonCard } from './LessonCard';
import type { LessonLabels, LessonView, LessonsProps } from './types';
import { useAutoAdvance, type AutoAdvanceControls } from './useAutoAdvance';

const two = (n: number) => String(n + 1).padStart(2, '0');

interface ListProps {
  readonly lessons: readonly LessonView[];
  readonly current: number;
  readonly labels: LessonLabels;
  readonly onPick: (index: number) => void;
}

function LessonList({ lessons, current, labels, onPick }: ListProps) {
  return (
    <ol className="m-0 grid list-none content-start gap-2 p-0">
      {lessons.map((l, i) => (
        <li key={l.name}>
          <button
            type="button"
            className="tile lesson-pick"
            aria-current={i === current}
            onClick={() => {
              onPick(i);
            }}
          >
            <span className="telemetry text-signal">
              {labels.lesson} {two(i)}
            </span>
            <b className="font-display text-lg font-semibold text-fg">{l.name}</b>
            <small className="telemetry">
              {l.cards.length} {labels.cards}
            </small>
          </button>
        </li>
      ))}
    </ol>
  );
}

interface StoryProps {
  readonly lesson: LessonView;
  readonly pos: Position;
  readonly labels: LessonLabels;
  readonly storyRef: RefObject<HTMLElement | null>;
  readonly auto: AutoAdvanceControls;
  readonly onMove: (delta: 1 | -1) => void;
}

function Story({ lesson, pos, labels, storyRef, auto, onMove }: StoryProps) {
  const card = lesson.cards[pos.card];
  const onKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      onMove(event.key === 'ArrowRight' ? 1 : -1);
    }
  };
  return (
    <section
      ref={storyRef}
      className="plate relative grid content-start gap-4 p-6 lg:sticky lg:top-6 lg:self-start"
      aria-roledescription={labels.roledescription}
      aria-label={labels.storyLabel}
    >
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${String(lesson.cards.length)}, 1fr)` }}>
        {lesson.cards.map((c, i) => (
          <i
            key={c.title}
            className="lesson-bar"
            ref={i === pos.card ? auto.attachBar : undefined}
            style={{ '--progress': i < pos.card ? 1 : 0 } as CSSProperties}
          />
        ))}
      </div>
      {card ? (
        <LessonCard
          key={`${String(pos.lesson)}.${String(pos.card)}`}
          card={card}
          lessonNumber={two(pos.lesson)}
          cardNumber={two(pos.card)}
          labels={labels}
          onHold={auto.hold}
          live={auto.manual}
        />
      ) : null}
      <div className="flex items-center justify-between gap-3">
        {auto.manual ? null : (
          <button type="button" className="g-button order-2" onClick={auto.takeOver}>
            {labels.stop}
          </button>
        )}
        {([-1, 1] as const).map((delta) => (
          <button
            key={delta}
            type="button"
            className="lesson-nav"
            aria-label={delta < 0 ? labels.previous : labels.next}
            onKeyDown={onKey}
            onClick={() => {
              onMove(delta);
            }}
          >
            {delta < 0 ? '←' : '→'}
          </button>
        ))}
      </div>
    </section>
  );
}

function LessonsBody({ lessons, labels }: LessonsProps) {
  const [pos, setPos] = useState<Position>({ lesson: 0, card: 0 });
  const counts = lessons.map((l) => l.cards.length);
  const lesson = lessons[pos.lesson];
  const card = lesson?.cards[pos.card];
  const { storyRef, controls: auto } = useAutoAdvance({
    duration: cardDuration(card ? [card.title, card.problem, card.where, ...card.steps.map((s) => s.text)] : []),
    cardKey: `${String(pos.lesson)}.${String(pos.card)}`,
    onAdvance: () => {
      setPos((p) => step(p, 1, counts));
    },
  });
  const move = (delta: 1 | -1) => {
    auto.takeOver();
    setPos((p) => step(p, delta, counts));
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]">
      <LessonList
        lessons={lessons}
        current={pos.lesson}
        labels={labels}
        onPick={(i) => {
          auto.takeOver();
          setPos({ lesson: i, card: 0 });
        }}
      />
      {lesson ? (
        <Story lesson={lesson} pos={pos} labels={labels} storyRef={storyRef} auto={auto} onMove={move} />
      ) : null}
    </div>
  );
}

export function Lessons(props: LessonsProps) {
  return (
    <StrictIsland>
      <LessonsBody {...props} />
    </StrictIsland>
  );
}
