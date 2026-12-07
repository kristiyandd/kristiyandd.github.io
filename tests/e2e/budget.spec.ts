import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';

const INITIAL_JS_BUDGET_GZIP = 150 * 1024;

test('the first screen loads under the JavaScript budget and no game code', async ({ page }) => {
  const pending: Promise<readonly [string, Buffer]>[] = [];
  page.on('response', (response) => {
    if (response.request().resourceType() === 'script') {
      pending.push(response.body().then((body) => [response.url(), body] as const));
    }
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const scripts = new Map(await Promise.all(pending));
  const gzipped = [...scripts].reduce((sum, [, body]) => sum + gzipSync(body).length, 0);
  expect(gzipped).toBeLessThan(INITIAL_JS_BUDGET_GZIP);
  expect([...scripts.keys()].filter((url) => /games\//.test(url))).toEqual([]);
});
