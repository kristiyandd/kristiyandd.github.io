import { expect, noHorizontalScroll, ready, test } from './fixtures';

test('Ask my CV opens a section by name and logs what the agents did', async ({ page }) => {
  await page.goto('/');
  const hero = await ready(page.locator('#top'));
  await page.getByRole('textbox', { name: /ask me about my work/i }).fill('skills');
  await page.keyboard.press('Enter');
  await expect(hero.getByText('Opening skills.')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('#skills')).toBeInViewport({ timeout: 10_000 });
  await hero.getByText('What the agents did').click();
  await expect(hero.getByText(/^Colony online\. Five agents, \d+ passages in memory\.$/)).toBeVisible();
  await expect(hero.getByText('skills', { exact: true })).toBeVisible();
});

test('skill tabs follow the arrow keys and label their panel', async ({ page }) => {
  await page.goto('/');
  const skills = await ready(page.locator('#skills'));
  const tabs = skills.getByRole('tab');
  await tabs.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(tabs.nth(1)).toBeFocused();
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
  await expect(tabs.first()).toHaveAttribute('tabindex', '-1');
  const name = (await tabs.nth(1).textContent()) ?? '';
  await expect(skills.getByRole('tabpanel', { name })).toBeVisible();
  await page.keyboard.press('End');
  await expect(tabs.last()).toBeFocused();
});

test('the phone dock marks the section in view', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the dock is the phone navigation');
  await page.goto('/');
  const dock = page.getByRole('navigation', { name: 'Sections' }).last();
  await expect(dock).toBeVisible();
  await page.locator('#skills').scrollIntoViewIfNeeded();
  await expect(dock.getByRole('link', { name: 'Skills' })).toHaveAttribute('aria-current', 'location');
  await noHorizontalScroll(page);
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the hero settles and still answers', async ({ page }) => {
    await page.goto('/');
    await ready(page.locator('#top'));
    await page.getByRole('button', { name: 'Evals and guardrails?' }).click();
    await expect(page.getByText(/^From /).first()).toBeVisible({ timeout: 10_000 });
  });
});

test('resizing to a phone keeps the page inside the screen', async ({ page }) => {
  await page.goto('/');
  await ready(page.locator('#top'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#skills').scrollIntoViewIfNeeded();
  await noHorizontalScroll(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await noHorizontalScroll(page);
});
