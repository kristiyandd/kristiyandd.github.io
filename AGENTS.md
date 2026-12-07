# kristiyandd.github.io

Personal portfolio and digital CV. Static Astro 7 site, React 19 islands, Tailwind 4, deployed to GitHub Pages.
The owner runs every git command; hand over a branch name and a commit message instead.

## Gate

`npm run verify` is the definition of done: line limit, lint (zero warnings), duplication, `astro check`,
unit tests with coverage, build, e2e. A change is finished when it is green.

## Architecture: feature slices

- `src/features/<feature>/domain/` holds pure TypeScript: no React, DOM, Astro, three.js or GSAP. Every module
  ships a colocated `*.test.ts`.
- `src/features/<feature>/ui/` holds `.astro` (static) and `.tsx` (islands).
- `src/features/<feature>/index.ts` is the feature's only public surface. Other code imports the feature through it.
- `src/shared/` holds the design system, effects, nanostores and small helpers; it imports only `shared`.
- `src/pages/` assembles features; it holds no logic.
- ESLint `boundaries/dependencies` enforces these edges. A boundary error means the code belongs in another layer.

## Content

All visible copy lives in `src/content/**/*.yaml`, validated by zod schemas in `src/content.config.ts`: `me/` holds the
owner's CV data, `lab/` the AI knowledge behind the AI Lab, and the root the site-wide labels and sections. Copy matches
the owner's CV verbatim; change wording only when the owner asks. Components receive copy as props.

## React

- The React Compiler memoizes components. Write plain components; reach for `useMemo`/`useCallback` only when a
  value is an effect dependency and the profiler shows a cost.
- Derive values during render. Effects synchronise with something outside React and return a cleanup that fully
  undoes the setup, so StrictMode's setup-cleanup-setup leaves no trace.
- Each island root renders inside `StrictIsland` from `@shared/react`.
- State lives in the lowest component that needs it. Pass structure as `children` or Astro slots before adding
  props. Context stays inside one island and is split by concern. State shared between islands is a nanostore,
  read through a `computed` or `keys` subscription so only the reader of the changed value re-renders.
- Per-frame values (pointer, scroll, animation time) stay in refs and the GSAP or three.js loop.
- GSAP runs through `useGSAP` with a `scope`; three.js objects are disposed in cleanup; both honour
  `prefers-reduced-motion` live.

## Loading

Islands hydrate with `client:visible` or `client:idle`; three.js and GSAP load through dynamic `import()`.
Targets: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1, initial JS < 150 KB gzip without three.js.

## Style rules the linter cannot see

- A helper is extracted on the third repetition, into the narrowest shared place.
- Generators and scripts are idempotent: the same input writes the same output.
- Event handlers tolerate repeats (double click, held key) without doing the work twice.
- Colours, spacing, radii and durations come from the tokens in `src/shared/design/tokens.css`.

## Development

Start the dev server with `astro dev --background`; manage it with `astro dev stop|status|logs`.
Astro docs: https://docs.astro.build
