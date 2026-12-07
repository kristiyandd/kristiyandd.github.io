const SENTENCE_END = /(?<=[.!?])\s+(?=[A-Z“"(])/;
const CLAUSE_END = /(?<=;)\s+/;

/**
 * Splits prose into sentences at `.`, `!` or `?` followed by whitespace and a capital letter, so dotted tokens
 * such as "Next.js", "e.g. Redis" or "5.2 s" stay whole. With `clauses`, a `;` also ends a piece.
 */
export function splitSentences(text: string, { clauses = false }: { clauses?: boolean } = {}): string[] {
  const pieces = text.trim().split(SENTENCE_END);
  const parts = clauses ? pieces.flatMap((p) => p.split(CLAUSE_END)) : pieces;
  return parts.map((p) => p.trim()).filter(Boolean);
}
