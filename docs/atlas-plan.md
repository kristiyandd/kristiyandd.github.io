# ML Atlas: plan

A new page, `/lab/atlas/`, where each machine-learning idea is a small exercise the visitor changes and measures, with
a goal. Facts come from `docs/atlas-research.md` (primary sources); the third-party infographic series behind the
topic list is not reused in words or images.

## Batch 1 (12 exercises)

| Id | Topics | Goal |
|---|---|---|
| regression | 04 | drag points; reach the least-squares line and see one outlier tilt it |
| capacity | 13 | pick the polynomial degree with the lowest validation error |
| threshold | 55 | move the threshold: recall ≥ 90 % while precision stays ≥ 70 % |
| roc | 56 | separate the classes until AUC ≥ 0.9; see overlap pull it down |
| neighbours | 09 + 16 | KNN accuracy ≥ 90 %, reachable only with scaled features |
| clusters | 10 | k-means++ against random starts: reach the lowest inertia |
| leakage | 15 | find the leaking feature; the test score falls to the honest one |
| descent | 17 + 18 | reach the minimum in under N steps; too large a step diverges |
| convolution | 28 | pick the kernel that finds the insulator's edges |
| sampling | 40 | temperature and top-p reshape the next-token distribution |
| chunking | 44 | chunk size and overlap against Recall@k on the CV, with the site's own search |
| drift | 58 | shift the live data until PSI raises the alarm, and learn the cut-offs are a convention |

Later batches follow the same model, about 12 at a time; the page shows only finished exercises.

## Batch 2 (12 exercises)

Finishes classical ML, evaluation and optimization, and opens a new theme, `neural` (Neural networks). Each goal is
the one in `docs/atlas-research.md`, calibrated on the fixed seed so it is unmet at the start and reachable.

| Id | Topics | Theme | Goal |
|---|---|---|---|
| logistic | 05 | classical | pick the threshold whose cost (a false negative costs 5× a false positive) is within 5 % of the minimum |
| tree | 06 | classical | depth and min leaf: validation accuracy ≥ 88 % with a train − validation gap ≤ 5 pp |
| forest | 07 | classical | trees and max_features: beat one full-depth tree by ≥ 5 pp, with a low reseed spread |
| margin | 08 | classical | C, kernel and gamma: validation accuracy ≥ 92 % with C ≤ 10 |
| pca | 11 | classical | standardise, keep 2 components, and reach ≥ 90 % validation accuracy; unscaled cannot |
| splits | 03 + 14 | evaluation | dedupe and an honest test split: the reported score lands near the future score |
| minibatch | 19 | optimization | batch size under a 5-epoch budget: reach the target validation log-loss |
| loss | 20 | optimization | an outlier 20 units off: keep the slope within 5 % of the true one (only MAE or Huber) |
| neuron | 23 | neural | weights and bias: AND and OR 4/4 with log loss < 0.2; XOR cannot be done by one neuron |
| activation | 22 | neural | activation and learning rate: two rings separated with ≥ 95 % test accuracy |
| backprop | 21 | neural | finite-difference step h: every weight's analytic and numeric gradients agree to ≤ 1e-7 |
| batchnorm | 26 | neural | running statistics converge, and eval mode gives the same output whatever the batch |

Topic 12 (bias-variance) overlaps `capacity` and waits for a later batch.

## Shape

- `src/features/atlas/domain/`: one pure TypeScript module per exercise (math, seeded data, goal check), each with
  a colocated test.
- `src/features/atlas/ui/`: the atlas island (themes, tiles, stage), one lazily loaded chunk per exercise with its
  own zod schema, a shared SVG plot, the loader and the page section.
- `src/content/lab/atlas/<id>.yaml`: the copy and the exercise data; collection `atlas` in `content.config.ts`.
  Each topic carries idea, practice (each item with its source URL), mistake, measure, an optional `used` line only
  where the CV supports it, goal and win.
- `src/pages/lab/atlas.astro`, linked from `/lab/`.
- Progress: goals reached, kept in `localStorage` like Mission control.

## Out of scope

No real models in the browser; where a topic needs one it is a labelled simulation. No third-party wording or images.

## Done when

`npm run verify` is green (unit tests per domain module, e2e per exercise on phone, tablet and desktop), the page is
checked in a real browser, an independent review has checked every number and claim against the research file, and
the owner has approved the copy.
