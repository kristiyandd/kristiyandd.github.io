import { expect, test } from './fixtures';

test('the measured Ask quality adds up to the questions listed under it', async ({ page }) => {
  await page.goto('/');
  const report = page.locator('details.quality');
  const summary = await report.locator('summary').innerText();
  const [hits, n, top] = (/(\d+) of (\d+) questions answered.*?(\d+) of \d+/.exec(summary) ?? []).slice(1).map(Number);
  await report.locator('summary').click();
  const rows = report.locator('tbody tr');
  await expect(rows).toHaveCount(n ?? -1);
  await expect(report.locator('tbody tr[data-rank="1"]')).toHaveCount(hits ?? -1);
  await expect(report.locator('tbody tr:not([data-rank="none"])')).toHaveCount(top ?? -1);
});
