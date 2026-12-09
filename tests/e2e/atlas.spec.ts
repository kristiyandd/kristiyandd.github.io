import { expect, noHorizontalScroll, ready, test } from './fixtures';

test('the AI Lab leads to the ML Atlas', async ({ page }) => {
  await page.goto('/lab/');
  await page.getByRole('link', { name: 'Open the ML Atlas' }).click();
  await expect(page).toHaveURL(/\/lab\/atlas\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Machine learning you can change and measure');
});

test('fitting a line by hand reaches the goal, is remembered, and an outlier tilts least squares', async ({ page }) => {
  await page.goto('/lab/atlas/');
  const atlas = await ready(page.locator('#atlas'));
  await atlas.getByRole('button', { name: /Fit a line by hand/ }).click();
  const slope = atlas.getByRole('slider', { name: 'Slope' });
  const intercept = atlas.getByRole('slider', { name: 'Intercept' });
  await expect(atlas.locator('[data-goal]')).toHaveCount(0);

  await slope.fill('0.85');
  await intercept.fill('1.00');
  await expect(atlas.locator('[data-goal]')).toContainText('within 5%');
  await expect(atlas.getByText('1 of 24 goals reached')).toBeVisible();

  await atlas.getByLabel('Add one outlier').check();
  await expect(atlas.getByText(/the least-squares slope moves from/)).toBeVisible();
  await expect(atlas.getByText('least absolute (MAE)')).toBeVisible();
  await noHorizontalScroll(page);

  await page.reload();
  await ready(page.locator('#atlas'));
  await expect(page.getByText('1 of 24 goals reached')).toBeVisible();
});

test('every practice in an exercise links to its source', async ({ page }) => {
  await page.goto('/lab/atlas/');
  const atlas = await ready(page.locator('#atlas'));
  await atlas.getByRole('button', { name: /Fit a line by hand/ }).click();
  const sources = atlas.locator('a.atlas-source');
  await expect(sources).toHaveCount(3);
  for (const href of await sources.evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''))) {
    expect(href).toMatch(/^https:\/\//);
  }
});
