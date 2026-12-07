import { expect, ready, test } from './fixtures';

test('a shared link asks its question as soon as the page opens', async ({ page }) => {
  await page.goto('/?q=Computer+vision+in+production%3F');
  await ready(page.locator('#top'));
  await expect(page.getByText(/^From /).first()).toBeVisible({ timeout: 10_000 });
});

test('an answer offers a link that asks the same question again', async ({ page, context, browserName }, info) => {
  test.skip(
    info.project.name === 'phone' || browserName !== 'chromium',
    'clipboard permission is a desktop Chromium feature',
  );
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await ready(page.locator('#top'));
  await page.getByRole('button', { name: 'Evals and guardrails?' }).click();
  await page.getByRole('button', { name: 'Copy a link to this answer' }).click();
  await expect(page.getByRole('button', { name: 'Link copied' })).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(link).searchParams.get('q')).toBe('Evals and guardrails?');
});
