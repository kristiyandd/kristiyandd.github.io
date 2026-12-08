import type { Locator } from '@playwright/test';
import { expect, noHorizontalScroll, ready, test } from './fixtures';

type Step = (atlas: Locator) => Promise<void>;

const slide =
  (name: string, value: string): Step =>
  async (atlas) => {
    await atlas.getByRole('slider', { name }).fill(value);
  };
const press =
  (name: string): Step =>
  async (atlas) => {
    await atlas.getByRole('button', { name, exact: true }).click();
  };
const uncheck =
  (name: string): Step =>
  async (atlas) => {
    await atlas.getByLabel(name).uncheck();
  };
const pick =
  (name: string, value: string): Step =>
  async (atlas) => {
    await atlas.getByRole('combobox', { name }).selectOption(value);
  };

/** For each exercise, the winning moves a visitor can make with the shipped controls. */
const WINS: readonly { title: string; steps: readonly Step[] }[] = [
  { title: "Pick the model's capacity", steps: [slide('Polynomial degree', '3')] },
  { title: 'Set the decision threshold', steps: [slide('Threshold', '0.2')] },
  {
    title: 'Read a ROC curve',
    steps: [slide('Separation d (standard deviations)', '3'), slide('Threshold', '2')],
  },
  { title: 'Scale before you measure distance', steps: [press('Standard'), slide('Neighbours (k)', '15')] },
  { title: 'k-means, one step at a time', steps: [press('k-means++'), press('Run to the end')] },
  { title: 'Find the leak', steps: [uncheck('Cancellation fee charged')] },
  { title: 'Pick the learning rate', steps: [slide('Learning rate η', '0.065')] },
  {
    title: "Find the insulator's edges",
    steps: [
      press('Laplacian, 4 neighbours'),
      pick('Weight in row 1, column 1', '1'),
      pick('Weight in row 1, column 3', '1'),
      pick('Weight in row 3, column 1', '1'),
      pick('Weight in row 3, column 3', '1'),
      pick('Weight in row 2, column 2', '-8'),
    ],
  },
  {
    title: 'Temperature and top-p',
    steps: [slide('Temperature T', '0.3'), press('Tune top-p'), slide('Top-p', '0.75')],
  },
  { title: 'Chunk a CV for search', steps: [slide('Chunk size (words)', '30'), slide('Overlap (words)', '5')] },
  { title: 'Catch data drift', steps: [slide('Live mean', '55.5')] },
];

for (const { title, steps } of WINS) {
  test(`${title}: the goal is not met at the start and is reached with the controls`, async ({ page }) => {
    await page.goto('/lab/atlas/');
    const atlas = await ready(page.locator('#atlas'));
    await atlas.getByRole('button').filter({ hasText: title }).click();
    await expect(atlas.getByRole('heading', { name: title })).toBeVisible();
    await expect(atlas.locator('[data-goal]')).toHaveCount(0);
    for (const step of steps) {
      await step(atlas);
    }
    await expect(atlas.locator('[data-goal]')).toBeVisible();
    await noHorizontalScroll(page);
  });
}
