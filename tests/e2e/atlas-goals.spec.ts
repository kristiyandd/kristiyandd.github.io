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
const check =
  (name: string): Step =>
  async (atlas) => {
    await atlas.getByLabel(name).check();
  };
const repeat = (times: number, step: Step): Step[] => Array.from({ length: times }, () => step);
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
  { title: 'Price the mistakes, then set the threshold', steps: [slide('Threshold', '0.2')] },
  {
    title: 'Grow a decision tree, then hold it back',
    steps: [slide('Max depth', '5'), slide('Min samples per leaf', '10')],
  },
  { title: 'Many trees, one forest', steps: [slide('Trees', '50'), slide('Features per split (max_features)', '2')] },
  { title: 'Leave a margin for noise', steps: [press('RBF'), slide('Penalty (C)', '0')] },
  { title: 'Standardise before you compress', steps: [check('Standardise features'), slide('Components kept', '2')] },
  {
    title: 'A test score you can trust',
    steps: [slide('Test share', '0.25'), check('Remove duplicates across the split'), press('Validation')],
  },
  { title: 'Batch size under a fixed budget', steps: [press('32'), slide('Learning rate η', '-0.5')] },
  { title: 'Pick the loss before the outlier picks the line', steps: [slide('Outlier offset', '25'), press('MAE')] },
  {
    title: 'One neuron draws one line',
    steps: [
      slide('Weight w₁', '6'),
      slide('Weight w₂', '6'),
      slide('Bias b', '-9'),
      press('OR'),
      slide('Bias b', '-3'),
    ],
  },
  { title: 'Bend the boundary with an activation', steps: [press('ReLU'), slide('Learning rate η', '-1')] },
  { title: 'Check backprop by hand', steps: [slide('Finite-difference step h', '-5')] },
  {
    title: 'Warm up batch norm, then evaluate',
    steps: [slide('Batch size', '256'), ...repeat(6, press('10 steps')), press('Eval'), press('10 steps')],
  },
];

for (const { title, steps } of WINS) {
  test(`${title}: the goal is not met at the start and is reached with the controls`, async ({ page }) => {
    await page.goto('/lab/atlas/');
    const atlas = await ready(page.locator('#atlas'));
    await atlas.getByRole('button').filter({ hasText: title }).click();
    await expect(atlas.getByRole('heading', { name: title })).toBeVisible();
    await expect(atlas.locator('[data-goal]')).toHaveCount(0);
    const spill = await atlas
      .locator('article > *')
      .evaluateAll((columns) => columns.filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => c.tagName));
    expect(spill, 'no column of the exercise is wider than its track').toEqual([]);
    const clipped = await atlas.locator('article svg').evaluateAll((charts) =>
      charts.flatMap((chart) => {
        const box = chart.getBoundingClientRect();
        return [...chart.querySelectorAll('text')]
          .filter((label) => {
            const r = label.getBoundingClientRect();
            return r.width > 0 && (r.left < box.left - 0.5 || r.right > box.right + 0.5);
          })
          .map((label) => label.textContent);
      }),
    );
    expect(clipped, 'no chart label is cut off at the edge').toEqual([]);
    const overlapping = await atlas.locator('article svg').evaluateAll((charts) =>
      charts.flatMap((chart) => {
        const boxes = [...chart.querySelectorAll('text')]
          .map((label) => ({ text: label.textContent, r: label.getBoundingClientRect() }))
          .filter(({ r }) => r.width > 0);
        return boxes.flatMap((a, i) =>
          boxes.slice(i + 1).flatMap((b) => {
            const wide = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
            const tall = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
            return wide > 1 && tall > 1 ? [`${a.text} | ${b.text}`] : [];
          }),
        );
      }),
    );
    expect(overlapping, 'no two chart labels overlap').toEqual([]);
    for (const step of steps) {
      await step(atlas);
    }
    await expect(atlas.locator('[data-goal]')).toBeVisible();
    await noHorizontalScroll(page);
  });
}
