import type { Page } from '@playwright/test';
import { expect, ready, test } from './fixtures';

const HOME = ['top', 'timeline', 'projects', 'skills', 'next', 'contact'];
const LAB = ['top', 'deep', 'lessons', 'play', 'mission-control', 'contact'];

async function expectOnce(page: Page, present: readonly string[], absent: readonly string[]): Promise<void> {
  for (const id of present) {
    await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
  }
  for (const id of absent) {
    await expect(page.locator(`[id="${id}"]`)).toHaveCount(0);
  }
}

test('the home page is the short CV and the AI Lab holds the AI sections, each section on one page only', async ({
  page,
}) => {
  await page.goto('/');
  await expectOnce(page, HOME, ['deep', 'lessons', 'play', 'mission-control', 'experience']);
  await expect(page.locator('#projects .project')).toHaveCount(3);

  await page.goto('/lab/');
  await expectOnce(page, LAB, ['timeline', 'projects', 'skills', 'experience']);
});

test('the top bar opens the AI Lab and marks the current page', async ({ page }, info) => {
  await page.goto('/');
  const bar = page.getByRole('navigation', { name: 'Quick links' });
  if (info.project.name !== 'phone') {
    await expect(bar.getByRole('link', { name: 'Me', exact: true })).toHaveAttribute('aria-current', 'page');
  }
  await bar.getByRole('link', { name: 'AI Lab' }).click();
  await expect(page).toHaveURL(/\/lab\/$/);
  await expect(
    page.getByRole('navigation', { name: 'Quick links' }).getByRole('link', { name: 'AI Lab' }),
  ).toHaveAttribute('aria-current', 'page');
});

test('the home page leads to the full CV and the AI Lab', async ({ page }) => {
  await page.goto('/');
  await page.locator('#next').getByRole('link', { name: 'Read the full CV' }).click();
  await expect(page).toHaveURL(/\/cv\/$/);
  await page.goto('/');
  await page.locator('#next').getByRole('link', { name: 'Explore the AI Lab' }).click();
  await expect(page).toHaveURL(/\/lab\/$/);
  await expect(page.locator('h1')).toHaveText('What I learned building AI systems');
});

test('Ask opens a section of another page: play goes to the AI Lab missions', async ({ page }) => {
  await page.goto('/');
  await ready(page.locator('#top'));
  await page.getByRole('textbox', { name: /ask me about my work/i }).fill('play');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/lab\/#play$/, { timeout: 15_000 });
  await expect(page.locator('#play')).toBeInViewport({ timeout: 10_000 });
});

test('Ask opens education in the full CV', async ({ page }) => {
  await page.goto('/');
  await ready(page.locator('#top'));
  await page.getByRole('textbox', { name: /ask me about my work/i }).fill('education');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/cv\/#education$/, { timeout: 15_000 });
  await expect(page.locator('#education')).toBeInViewport({ timeout: 10_000 });
});
