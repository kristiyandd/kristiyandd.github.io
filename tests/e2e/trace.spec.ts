import { expect, ready, test } from './fixtures';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await ready(page.locator('#top'));
});

test('the trace names the passage the answer came from, with the words that were searched for', async ({ page }) => {
  const box = page.getByRole('textbox', { name: /ask me about my work/i });
  await box.fill('what about the cv in production');
  await box.press('Enter');
  const trace = page.locator('details.trace');
  await trace.locator('summary').click({ timeout: 15_000 });
  await expect(trace.locator('.trace-word[data-dropped="true"]').first()).toHaveText(/what/);
  await expect(trace.locator('.trace-word[data-added="true"]').first()).toBeVisible();
  const answer = trace.locator('.trace-row[data-fate="answer"]');
  await expect(answer).toHaveCount(1);
  const source = await answer.locator('.trace-source').innerText();
  await expect(page.getByText(`From ${source}`, { exact: true })).toBeVisible();
  const scores = await trace
    .locator('.trace-score')
    .evaluateAll((els) => els.map((el) => Number.parseFloat(el.textContent)));
  expect(scores).toEqual([...scores].sort((a, b) => b - a));
});

test('the trace follows only an answer, and stays closed until asked for', async ({ page }) => {
  const reply = page.locator('[aria-live="polite"]').first();
  await page.getByRole('button', { name: 'open projects' }).click();
  await expect(reply).toContainText('Opening projects', { timeout: 15_000 });
  await expect(page.locator('details.trace')).toHaveCount(0);
  await page.goto('/');
  await ready(page.locator('#top'));
  await page.getByRole('button', { name: 'Evals and guardrails?' }).click();
  const trace = page.locator('details.trace');
  await expect(trace).toHaveCount(1, { timeout: 15_000 });
  await expect(trace).not.toHaveAttribute('open');
});
