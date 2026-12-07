import type { Page } from '@playwright/test';
import { expect, ready, test } from './fixtures';

interface FakeHearing {
  /** What the visitor says; null when the browser cannot listen at all. */
  readonly phrase: string | null;
  /** Milliseconds until the phrase settles. */
  readonly settleMs?: number;
  /** An error the recogniser reports instead of a result. */
  readonly error?: string;
}

/**
 * Stand-ins for the browser's speech services that behave as Chrome's do where it matters: a cancelled utterance
 * reports `interrupted` later, a reading ends on its own, `stop()` still delivers what was heard and `abort()`
 * delivers nothing. Everything read aloud is recorded.
 */
async function fakeSpeech(page: Page, hearing: FakeHearing) {
  await page.addInitScript(({ phrase, settleMs = 300, error }: FakeHearing) => {
    const w = window as unknown as Record<string, unknown>;
    delete w['webkitSpeechRecognition'];
    type Handler = ((e: unknown) => void) | null;
    const result = (text: string, isFinal: boolean) => ({
      results: [Object.assign([{ transcript: text }], { isFinal })],
    });
    w['SpeechRecognition'] = phrase
      ? class {
          onresult: Handler = null;
          onerror: Handler = null;
          onend: (() => void) | null = null;
          timers: number[] = [];
          start() {
            if (error) {
              this.timers.push(window.setTimeout(() => this.onerror?.({ error }), 100));
              this.timers.push(window.setTimeout(() => this.onend?.(), 150));
              return;
            }
            this.timers.push(window.setTimeout(() => this.onresult?.(result(phrase, false)), 100));
            this.timers.push(
              window.setTimeout(() => {
                this.onresult?.(result(phrase, true));
                this.onend?.();
              }, settleMs),
            );
          }
          stop() {
            this.timers.forEach(clearTimeout);
            window.setTimeout(() => {
              this.onresult?.(result(phrase, true));
              this.onend?.();
            }, 50);
          }
          abort() {
            this.timers.forEach(clearTimeout);
            window.setTimeout(() => {
              this.onerror?.({ error: 'aborted' });
              this.onend?.();
            }, 50);
          }
        }
      : undefined;
    const spoken: string[] = [];
    let playing: SpeechSynthesisUtterance[] = [];
    w['spoken'] = spoken;
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        speak(u: SpeechSynthesisUtterance) {
          if (!u.text) {
            return;
          }
          spoken.push(u.text);
          playing.push(u);
          window.setTimeout(() => {
            if (playing.includes(u)) {
              playing = playing.filter((p) => p !== u);
              u.onend?.(new Event('end') as SpeechSynthesisEvent);
            }
          }, 1500 * playing.length);
        },
        cancel() {
          const stopped = playing;
          playing = [];
          window.setTimeout(() => {
            for (const u of stopped) {
              u.onerror?.({ error: 'interrupted' } as SpeechSynthesisErrorEvent);
            }
          }, 50);
        },
      },
    });
  }, hearing);
}

const spokenOf = (page: Page): Promise<string[]> =>
  page.evaluate(() => (window as unknown as { spoken: string[] }).spoken);
const box = (page: Page) => page.getByRole('textbox', { name: /ask me about my work/i });

async function open(page: Page, hearing: FakeHearing) {
  await fakeSpeech(page, hearing);
  await page.goto('/');
  await ready(page.locator('#top'));
}

test('a spoken question is asked once, and its answer is read back with its source', async ({ page }) => {
  await open(page, { phrase: 'computer vision in production' });
  await page.getByRole('button', { name: 'Ask by voice' }).click();
  await expect(box(page)).toHaveValue('computer vision in production');
  const sources = async () => (await spokenOf(page)).filter((line) => line.startsWith('From ')).length;
  await expect.poll(sources, { timeout: 15_000 }).toBe(1);
  await expect(page.getByRole('button', { name: 'Stop reading' })).toBeVisible();
});

test('the microphone says where the audio goes before it is used', async ({ page }) => {
  await open(page, { phrase: 'agents' });
  const mic = page.getByRole('button', { name: 'Ask by voice' });
  await expect(mic).toHaveAccessibleDescription(/send the audio to their maker's servers/);
});

test('stopping the microphone drops what was heard and asks nothing', async ({ page }) => {
  await open(page, { phrase: 'evals and guardrails', settleMs: 4000 });
  await page.getByRole('button', { name: 'Ask by voice' }).click();
  await expect(box(page)).toHaveValue('evals and guardrails');
  await page.getByRole('button', { name: 'Stop listening' }).click();
  await expect(page.getByRole('button', { name: 'Ask by voice' })).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(page.getByRole('button', { name: 'Read aloud' })).toHaveCount(0);
  expect(await spokenOf(page)).toEqual([]);
});

test('typing takes over from the microphone, so only the typed question is asked', async ({ page }) => {
  await open(page, { phrase: 'agents on AWS', settleMs: 3000 });
  await page.getByRole('button', { name: 'Ask by voice' }).click();
  await expect(box(page)).toHaveValue('agents on AWS');
  await box(page).fill('evals');
  await box(page).press('Enter');
  await page.waitForTimeout(3500);
  await expect(box(page)).toHaveValue('evals');
  expect(await spokenOf(page)).toEqual([]);
});

test('a blocked microphone is explained, and typing clears the message', async ({ page }) => {
  await open(page, { phrase: 'agents', error: 'not-allowed' });
  await page.getByRole('button', { name: 'Ask by voice' }).click();
  const status = page.getByRole('status').filter({ hasText: 'microphone is blocked' });
  await expect(status).toBeVisible();
  await box(page).fill('a');
  await expect(status).toHaveCount(0);
});

test('a typed answer is read aloud only on request, and can be stopped', async ({ page }) => {
  await open(page, { phrase: null });
  await page.getByRole('button', { name: 'Evals and guardrails?' }).click();
  const read = page.getByRole('button', { name: 'Read aloud' });
  await expect(read).toBeVisible({ timeout: 10_000 });
  expect(await spokenOf(page)).toEqual([]);
  await read.click();
  await expect.poll(() => spokenOf(page)).not.toEqual([]);
  await page.getByRole('button', { name: 'Stop reading' }).click();
  await page.waitForTimeout(300);
  await expect(page.getByRole('button', { name: 'Read aloud' })).toBeVisible();
});

test('reading a second time is not undone by the first reading being interrupted', async ({ page }) => {
  await open(page, { phrase: null });
  await page.getByRole('button', { name: 'Evals and guardrails?' }).click();
  await page.getByRole('button', { name: 'Read aloud' }).click({ timeout: 10_000 });
  await page.getByRole('button', { name: 'Stop reading' }).click();
  await page.getByRole('button', { name: 'Read aloud' }).click();
  await page.waitForTimeout(300);
  await expect(page.getByRole('button', { name: 'Stop reading' })).toBeVisible();
});

test('no microphone is offered where the browser cannot listen', async ({ page }) => {
  await open(page, { phrase: null });
  await expect(page.getByRole('button', { name: 'Ask by voice' })).toHaveCount(0);
});
