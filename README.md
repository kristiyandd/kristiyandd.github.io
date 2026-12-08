# kristiyandd.github.io

My portfolio and digital CV: **https://kristiyandd.github.io/**

A static site that can also be asked questions. The answers are found in the visitor's browser, with no language model
and no server of mine behind them, and the site has no analytics or tracking. The one exception is voice: when a
visitor speaks a question, the browser's own speech service turns it into text, and most browsers, Chrome and Edge
included, send that audio to their maker's servers.

## What is on it

**Home** (`/`)

- **Ask me.** A question about my work goes through agents shown on a live board: a guard that screens it for prompt
  injection, a planner that decides whether to open a section or search, a retriever that searches the passages of
  my CV, and an evaluator that reports the score and source of the best hit. The answer comes with its source, and a
  question can be shared as a link. A fifth agent, Vision, runs simulated tasks to show my computer-vision work;
  it takes no part in answers.
  - **Trace.** Under each answer, how it was found: the words searched for, the equivalents added, the ones left out
    as too general, and the top candidate passages with their keyword and spelling scores.
  - **Voice.** Questions can be spoken and answers read aloud, through the browser's own Web Speech API.
  - **Measured quality.** Two sets of 34 questions written against the CV run through the same path a visitor's
    question takes, on every build. The result and every question are shown on the page.
- **Match a job.** Paste a job description and it is matched against the CV requirement by requirement, with the
  evidence for each and the gaps stated plainly.
- Career timeline, three featured projects and skills.

**Full CV** (`/cv/`): the whole CV on one page: about, key figures, experience with a timeline chart, every project
(the first six with a diagram of how data moves through them), skills, education and contact.

**AI Lab** (`/lab/`)

- A deep dive into a RAG pipeline, stage by stage.
- Lessons from the systems I built, one idea per card, with a checklist for multi-agent systems and a table of when
  to reach beyond BM25.
- Five small missions to play: find the right passage, hold the line against prompt injection, inspect a power line,
  publish or block, and train a network live.
- Mission control: twenty bottlenecks and design problems from real systems I built, in four rounds. Read the
  symptom, pick where to look first, then see what I found and what I did.

## How the search works

The passages are built from the CV at build time. A question is tokenized, expanded with equivalent words, scored
with BM25 and fused with a trigram spelling score, so a typo still finds its passage. A light stemmer matches
grammatical forms ("evaluate" finds "evaluation"). Code: `src/features/ask/domain/`.

## Stack

Astro 7 (static output) with React 19 islands and the React Compiler, Tailwind CSS 4, TypeScript, content in YAML
validated by zod, Vitest and Playwright. Deployed to GitHub Pages by GitHub Actions.

## Project layout

```
src/
  content/     all visible copy, as YAML: me/ for the CV, lab/ for the AI Lab
  features/    one folder per feature: ui/ (Astro and React) and, where there is logic, domain/ (pure TypeScript, tested)
  shared/      design system, effects and small helpers
  layouts/     the page shell
  styles/      global CSS
  pages/       index, cv, lab and 404; they only assemble features
tests/
  unit/        tests over the real content
  e2e/         Playwright, on phone, tablet and desktop sizes
```

ESLint enforces the boundaries: pages use features through their `index.ts`, and `domain/` code never imports React
or the DOM. More detail for contributors is in `AGENTS.md`.

## Run it

Node 22.23 or newer.

```sh
npm ci
npm run dev        # http://localhost:4321
npm run verify     # every check CI runs
```

`npm run verify` runs the 400-line file limit, ESLint with zero warnings, the duplication check, `astro check`, the
unit tests with coverage (at least 90% of lines and functions, 85% of branches), the build and the Playwright tests.
Locally Playwright uses the installed Chrome. Formatting is checked separately with `npm run format:check`.

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`: the same checks as `npm run verify`, then the `dist/`
folder is published to GitHub Pages. Pull requests run the checks without publishing, and a run can also be started
by hand. The site is also rebuilt every Monday, so durations such as "present" in the timeline stay current.
