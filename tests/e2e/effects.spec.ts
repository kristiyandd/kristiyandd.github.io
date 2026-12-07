import { expect, ready, test } from './fixtures';

test.describe('motion', () => {
  test('the role decodes into itself and ends as plain text', async ({ page }) => {
    await page.goto('/');
    const role = page.locator('#top [data-decode]');
    await expect(role).toHaveText('Senior AI and Full-Stack Engineer', { timeout: 5000 });
    await expect(role).not.toHaveAttribute('aria-label');
  });

  test('the figures count up to their real values once in view', async ({ page }) => {
    await page.goto('/');
    const figures = page.locator('[data-count]');
    const first = figures.first();
    await first.scrollIntoViewIfNeeded();
    await expect(first).toHaveText((await first.getAttribute('data-count')) ?? '', { timeout: 5000 });
  });

  test('the board knows the part of the day and keeps running as the visitor types', async ({ page }) => {
    await page.goto('/');
    await ready(page.locator('#top'));
    await expect(page.locator('.agent-map')).toHaveAttribute('data-daypart', /^(morning|day|evening|night)$/);
    await page.getByRole('textbox', { name: /ask me about my work/i }).pressSequentially('rag', { delay: 60 });
    await expect(page.locator('.agent-map canvas')).toBeVisible();
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('shows the final text and figures at once', async ({ page }) => {
    await page.goto('/');
    const first = page.locator('[data-count]').first();
    await expect(first).toHaveText((await first.getAttribute('data-count')) ?? '');
    await expect(page.locator('#top [data-decode]')).not.toHaveAttribute('aria-label');
  });
});

test('sound stays off until the visitor turns it on, and is remembered', async ({ page }) => {
  await page.goto('/');
  await ready(page.locator('#top'));
  const sound = page.getByRole('button', { name: 'Sound' });
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await sound.click();
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await ready(page.locator('#top'));
  await expect(page.getByRole('button', { name: 'Sound' })).toHaveAttribute('aria-pressed', 'true');
});
