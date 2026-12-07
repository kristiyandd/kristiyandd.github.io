export interface GlossaryEntry {
  readonly term: string;
  readonly text: string;
  readonly match: string;
  readonly flags: string;
}

export interface Glossary {
  termsIn(text: string): GlossaryEntry[];
}

/** Compiles every pattern once; content validation restricts flags to i, m, s and u, so `test` never keeps state. */
export function createGlossary(entries: readonly GlossaryEntry[]): Glossary {
  const compiled = entries.map((entry) => ({ entry, re: new RegExp(entry.match, entry.flags) }));
  return {
    termsIn: (text) => compiled.filter(({ re }) => re.test(text)).map(({ entry }) => entry),
  };
}
