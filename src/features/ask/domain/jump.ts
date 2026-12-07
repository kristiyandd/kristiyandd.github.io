/** Where an Ask route sends the visitor: a section on this page, or a section on another page. */
export type Jump = { readonly kind: 'scroll'; readonly id: string } | { readonly kind: 'open'; readonly href: string };

const withSlash = (path: string): string => (path.endsWith('/') ? path : `${path}/`);

/**
 * Resolves a route target. `skills` is a section of the current page; `/lab/#play` is a section of another
 * page, opened by navigation. Returns `undefined` when a same-page section does not exist.
 */
export function jumpOf(target: string, pathname: string, exists: (id: string) => boolean): Jump | undefined {
  const hash = target.indexOf('#');
  const path = hash < 0 ? '' : target.slice(0, hash);
  const id = hash < 0 ? target : target.slice(hash + 1);
  if (path === '' || withSlash(path) === withSlash(pathname)) {
    return exists(id) ? { kind: 'scroll', id } : undefined;
  }
  return { kind: 'open', href: target };
}
