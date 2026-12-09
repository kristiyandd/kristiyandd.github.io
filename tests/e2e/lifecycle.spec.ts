import { expect, ready, test } from './fixtures';

test('the AI Lab links to the life cycle page', async ({ page }) => {
  await page.goto('/lab/');
  await page.getByRole('link', { name: 'Open the life cycle' }).click();
  await expect(page).toHaveURL(/\/lab\/lifecycle\/$/);
  await expect(page.locator('h1')).toHaveText('The software life cycle when agents write the code');
});

test('every life-cycle stage says what gets harder and what I do', async ({ page }) => {
  await page.goto('/lab/lifecycle/');
  const phases = await ready(page.locator('#phases'));
  const stages = phases.locator('.stage-tile');
  await expect(stages).toHaveCount(8);
  for (let i = 0; i < 8; i += 1) {
    await stages.nth(i).click();
    await expect(phases.getByRole('heading', { name: 'What gets harder' })).toBeVisible();
    await expect(phases.getByRole('heading', { name: 'What I do' })).toBeVisible();
  }
});

test('following one change walks the stages every change passes', async ({ page }) => {
  await page.goto('/lab/lifecycle/');
  const phases = await ready(page.locator('#phases'));
  await phases.getByRole('button', { name: 'Follow one change' }).click();
  await expect(phases.getByRole('heading', { name: 'Testing', level: 3 })).toBeVisible({ timeout: 5000 });
  await expect(phases.getByRole('button', { name: 'Stop' })).toBeVisible();
});
