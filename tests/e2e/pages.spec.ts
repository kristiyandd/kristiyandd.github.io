import AxeBuilder from '@axe-core/playwright';
import { expect, noHorizontalScroll, test } from './fixtures';

for (const path of ['/', '/cv/', '/lab/', '/lab/lifecycle/']) {
  test(`${path} renders cleanly, fits the screen and has no serious accessibility issues`, async ({ page, errors }) => {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    await page.waitForLoadState('networkidle');
    await noHorizontalScroll(page);
    const body = await page.locator('body').innerText();
    expect(body).not.toMatch(/\bundefined\b|\bNaN\b|\[object Object\]|TODO/);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('an unknown path serves the 404 page without indexing', async ({ page, errors }) => {
  const response = await page.goto('/no-such-page');
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toContainText('route this page');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('header [aria-current]')).toHaveCount(0);
  const expected = errors.findIndex((e) => e.includes('status of 404'));
  expect(expected).toBeGreaterThanOrEqual(0);
  errors.splice(expected, 1);
});

test('share preview tags and icons are present', async ({ page }) => {
  await page.goto('/');
  for (const tag of ['og:title', 'og:description', 'og:image', 'og:url']) {
    await expect(page.locator(`meta[property="${tag}"]`)).toHaveCount(1);
  }
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect((await page.request.get(new URL(image ?? '', 'http://x').pathname)).status()).toBe(200);
});
