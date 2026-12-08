/** The site's own CV search, for other features to run in the browser; free of Astro and React. */
export type { Passage } from './domain/corpus';
export { createSearchIndex, type SearchConfig, type SearchIndex } from './domain/search';
