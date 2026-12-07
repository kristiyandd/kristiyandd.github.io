/** The query parameter that carries a question in a shared link: `/?q=agents+on+aws`. */
export const QUESTION_PARAM = 'q';
const MAX_QUESTION = 200;

/** The question a shared link asks, trimmed and capped; null when the link asks none. */
export function questionFrom(search: string): string | null {
  const question = new URLSearchParams(search).get(QUESTION_PARAM)?.trim();
  return question ? question.slice(0, MAX_QUESTION) : null;
}

/** A link to this page that asks `question` as soon as it opens; any other query or hash is dropped. */
export function shareLink(href: string, question: string): string {
  const url = new URL(href);
  url.search = '';
  url.hash = '';
  url.searchParams.set(QUESTION_PARAM, question.trim().slice(0, MAX_QUESTION));
  return url.toString();
}
