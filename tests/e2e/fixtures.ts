import { test as base, expect, type Locator, type Page } from '@playwright/test';

/**
 * Chrome reports this itself when it skips a page transition, e.g. when a navigation starts before the previous page
 * has rendered; the page still loads, only without the animation.
 */
const SKIPPED_TRANSITION = 'Transition was aborted because of invalid state';

/** Every test page fails on uncaught errors and console errors. */
export const test = base.extend<{ errors: string[] }>({
  errors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => {
        if (!e.message.startsWith(SKIPPED_TRANSITION)) {
          errors.push(e.message);
        }
      });
      page.on('console', (m) => {
        if (m.type() === 'error' && !m.text().startsWith(SKIPPED_TRANSITION)) {
          errors.push(m.text());
        }
      });
      await use(errors);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export async function noHorizontalScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

/** Scrolls a section into view and waits until Astro has hydrated the section's first island. */
export async function ready(section: Locator): Promise<Locator> {
  await section.scrollIntoViewIfNeeded();
  const island = section.locator('astro-island').first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 15_000 });
  return section;
}
