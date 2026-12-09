import { expect, ready, test } from './fixtures';

test.beforeEach(async ({ page }) => {
  await page.goto('/lab/');
});

test('every deep-dive stage explains what happens and shows the example', async ({ page }) => {
  const deep = await ready(page.locator('#deep'));
  const stages = deep.locator('.stage-tile');
  await expect(stages).toHaveCount(17);
  for (let i = 0; i < 17; i += 1) {
    await stages.nth(i).click();
    await expect(deep.getByRole('heading', { name: 'What happens' })).toBeVisible();
    await expect(deep.getByRole('heading', { name: 'In the example' })).toBeVisible();
  }
});

test('lesson steps open their details and the arrows move between cards', async ({ page }) => {
  const lessons = await ready(page.locator('#lessons'));
  await lessons.getByRole('button', { name: 'Stop auto-play' }).click();
  await lessons.locator('.lesson-pick').first().click();
  const firstStep = lessons.locator('button.lesson-step').first();
  await firstStep.click();
  await expect(firstStep).toHaveAttribute('aria-expanded', 'true');
  await expect(lessons.getByText('The hard part')).toBeVisible();
  await lessons.getByRole('button', { name: 'Next card' }).click();
  await expect(lessons.getByText(/Lesson 01 \/ 02/)).toBeVisible();
});

test('every lesson card renders without empty references', async ({ page }) => {
  const lessons = await ready(page.locator('#lessons'));
  const picks = lessons.locator('.lesson-pick');
  const count = await picks.count();
  expect(count).toBeGreaterThanOrEqual(8);
  for (let i = 0; i < count; i += 1) {
    await picks.nth(i).click();
    await expect(lessons.locator('article h3')).not.toBeEmpty();
  }
});

test('an evidence card links to its source, and a lesson step opens a life-cycle stage', async ({ page }) => {
  const lessons = await ready(page.locator('#lessons'));
  await lessons.getByRole('button', { name: 'Stop auto-play' }).click();
  await lessons.locator('.lesson-pick').filter({ hasText: 'What the evidence says about coding agents' }).click();
  const source = lessons.getByRole('link', { name: /Migrating our Messages API to Rust/ });
  await expect(source).toHaveAttribute('href', 'https://www.anthropic.com/research/migrating-api-to-rust');
  await lessons.locator('.lesson-pick').filter({ hasText: 'Building software with coding agents' }).click();
  await lessons.getByRole('button', { name: /A commit with --no-verify/ }).click();
  await expect(lessons.getByText(/secret scanning on every commit/)).toBeVisible();
});

test('every mission opens and shows its goal', async ({ page }) => {
  const play = await ready(page.locator('#play'));
  const cards = play.locator('.mission-card');
  await expect(cards).toHaveCount(5);
  for (let i = 0; i < 5; i += 1) {
    await cards.nth(i).click();
    await expect(play.getByText('Your goal')).toBeVisible();
    await expect(play.getByText(/being ported/)).toHaveCount(0);
  }
});

test('Mission control reveals what I found after a pick', async ({ page }) => {
  const control = await ready(page.locator('#mission-control'));
  await control.locator('article .g-choice').first().click();
  await expect(control.getByRole('button', { name: 'Next problem' })).toBeVisible();
});

test('a lesson link opens its mission', async ({ page }) => {
  const lessons = await ready(page.locator('#lessons'));
  await lessons.getByRole('button', { name: 'Play the mission' }).first().click();
  await expect((await ready(page.locator('#play'))).getByText('Your goal')).toBeVisible();
});
