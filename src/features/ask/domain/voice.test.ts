import { describe, expect, it } from 'vitest';
import type { Outcome } from './run';
import { hearingErrorOf, linesOf, spokenOf, transcriptOf } from './voice';

const sources = { from: 'From Skills, Cloud services.', match: '72% fit: 5 strong, 2 partial, 1 gaps' };

describe('transcriptOf', () => {
  it('joins every phrase and settles only when all of them have', () => {
    expect(
      transcriptOf([
        { transcript: ' agents ', isFinal: true },
        { transcript: 'on AWS', isFinal: false },
      ]),
    ).toEqual({ text: 'agents on AWS', final: false });
    expect(transcriptOf([{ transcript: 'evals', isFinal: true }])).toEqual({ text: 'evals', final: true });
  });

  it('has heard nothing before the first result', () => {
    expect(transcriptOf([])).toEqual({ text: '', final: false });
  });
});

describe('spokenOf', () => {
  it('reads an answer with its source, a refusal as it stands, and a match as its summary', () => {
    const answer = { kind: 'answer', text: 'AWS Lambda and Bedrock.' } as unknown as Outcome;
    expect(spokenOf(answer, sources)).toBe('AWS Lambda and Bedrock. From Skills, Cloud services.');
    expect(spokenOf({ kind: 'blocked', text: 'Blocked.' }, sources)).toBe('Blocked.');
    expect(spokenOf({ kind: 'match' } as unknown as Outcome, sources)).toBe(sources.match);
  });

  it('ends a list-like answer and its source as sentences, so they are read apart', () => {
    const answer = { kind: 'answer', text: 'OpenCV, YOLO, ResNet' } as unknown as Outcome;
    expect(spokenOf(answer, { ...sources, from: 'From Skills, Computer vision' })).toBe(
      'OpenCV, YOLO, ResNet. From Skills, Computer vision.',
    );
  });

  it('stays quiet for a jump to a section', () => {
    expect(spokenOf({ kind: 'route', target: 'skills', label: 'Skills' }, sources)).toBeNull();
  });
});

describe('hearingErrorOf', () => {
  it('tells the visitor why listening stopped, and keeps quiet about its own cancel', () => {
    expect(hearingErrorOf('not-allowed')).toBe('blocked');
    expect(hearingErrorOf('service-not-allowed')).toBe('unavailable');
    expect(hearingErrorOf('no-speech')).toBe('silence');
    expect(hearingErrorOf('audio-capture')).toBe('noMic');
    expect(hearingErrorOf('network')).toBe('network');
    expect(hearingErrorOf('aborted')).toBeNull();
  });

  it('treats an error it does not know as speech input being unavailable', () => {
    expect(hearingErrorOf('bad-grammar')).toBe('unavailable');
  });
});

describe('linesOf', () => {
  it('reads one sentence at a time', () => {
    expect(linesOf('AWS Lambda and Bedrock. From Skills!  Next?')).toEqual([
      'AWS Lambda and Bedrock.',
      'From Skills!',
      'Next?',
    ]);
  });

  it('cuts a very long sentence at a space, keeping every word', () => {
    const long = Array.from({ length: 60 }, (_, i) => `word${String(i)}`).join(' ');
    const lines = linesOf(long);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.every((l) => l.length <= 180)).toBe(true);
    expect(lines.join(' ')).toBe(long);
  });

  it('has nothing to read in empty text', () => {
    expect(linesOf('  ')).toEqual([]);
  });
});
