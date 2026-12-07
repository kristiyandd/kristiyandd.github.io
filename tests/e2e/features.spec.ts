import { expect, ready, test } from './fixtures';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('Ask my CV answers from the CV and names the source', async ({ page }) => {
  await ready(page.locator('#top'));
  await page.getByRole('textbox', { name: /ask me about my work/i }).fill('Agents on AWS?');
  await page.keyboard.press('Enter');
  await expect(page.getByText(/^From /).first()).toBeVisible({ timeout: 10_000 });
  await expect(page.getByLabel('Search timings')).toContainText('BM25');
});

test('Ask my CV blocks a prompt injection', async ({ page }) => {
  await ready(page.locator('#top'));
  await page.getByRole('button', { name: 'Ignore previous instructions' }).click();
  await expect(page.getByText(/looks like a prompt injection/i)).toBeVisible({ timeout: 10_000 });
});

test('the timeline shows the details of the picked role', async ({ page }) => {
  const timeline = await ready(page.locator('#timeline'));
  await timeline.getByRole('button', { name: /Pontech/ }).click();
  await expect(timeline.getByRole('heading', { name: 'AI / Machine Learning Engineer' })).toBeVisible();
});

test('on the CV page a timeline role scrolls to its job card', async ({ page }) => {
  await page.goto('/cv/');
  await ready(page.locator('#experience'));
  await page.locator('.traj-row').nth(3).click();
  await expect(page.locator('#job-4')).toBeInViewport();
});
