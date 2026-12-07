import { expect, ready, test } from './fixtures';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await ready(page.locator('#top'));
});

test('pointing at an agent lights its trace and says what it does', async ({ page }) => {
  const map = page.locator('.agent-map');
  const guard = map.getByRole('button', { name: 'Guard' });
  await expect(guard).toHaveAccessibleDescription(/prompt injection/);
  await guard.focus();
  await expect(map.locator('.agent-role')).toContainText('Screens every question');
  await expect(map.locator('.trace[data-agent="guard"]')).toHaveAttribute('data-active', 'true');
  await page.keyboard.press('Escape');
  await expect(map.locator('.agent-role')).toHaveCount(0);
});

test('a tap shows an agent, a second tap or a tap elsewhere hides it', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'taps are the phone input');
  const map = page.locator('.agent-map');
  const vision = map.getByRole('button', { name: 'Vision' });
  await vision.tap();
  await expect(map.locator('.agent-role')).toContainText('camera frames');
  await vision.tap();
  await expect(map.locator('.agent-role')).toHaveCount(0);
  await vision.tap();
  await page.locator('h1').tap();
  await expect(map.locator('.agent-role')).toHaveCount(0);
});

test('an attack closes the shield and holds the gate, then the board settles', async ({ page }) => {
  const map = page.locator('.agent-map');
  await page.getByRole('button', { name: 'Ignore previous instructions' }).click();
  await expect(map).toHaveAttribute('data-gated', 'true');
  await expect(map).toHaveAttribute('data-mood', 'alert', { timeout: 5_000 });
  // On a phone the board sits above the console, and its motion pauses while it is off screen.
  await map.scrollIntoViewIfNeeded();
  await expect(map.locator('.shield')).toHaveCSS('opacity', '0.9');
  await expect(map.locator('.trace[data-agent="planner"]')).toHaveCSS('opacity', '0.2');
  await expect(map).toHaveAttribute('data-mood', 'idle', { timeout: 8_000 });
  await expect(map).toHaveAttribute('data-gated', 'false');
});

test('a question makes the core think, then answer', async ({ page }) => {
  const map = page.locator('.agent-map');
  await page.getByRole('button', { name: 'Evals and guardrails?' }).click();
  await expect(map).toHaveAttribute('data-mood', 'think');
  await expect(map).toHaveAttribute('data-mood', 'speak', { timeout: 10_000 });
});

test('the board shows which CV passages the retriever found and which one answered', async ({ page }) => {
  const map = page.locator('.agent-map');
  await page.getByRole('button', { name: 'Evals and guardrails?' }).click();
  await expect(map.locator('.beams[data-to="retriever"] .beam').first()).toBeAttached({ timeout: 10_000 });
  await expect(map.locator('.beams[data-to="core"] .beam')).toHaveCount(1, { timeout: 10_000 });
  await expect(map.locator('.passage[data-focus="true"]')).toHaveCount(1);
});
