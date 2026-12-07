/** Content lists carry an explicit `order`, because Astro's loaders return entries sorted by id. */
export function byOrder<T extends { readonly data: { readonly order: number } }>(a: T, b: T): number {
  return a.data.order - b.data.order;
}

interface RailSection {
  readonly order: number;
  readonly id: string;
  readonly page: string;
  readonly nav: string;
}

/** The rail and dock links of one page: its sections in order, framed by the page's first and last anchors. */
export function railOf(
  sections: readonly { readonly data: RailSection }[],
  page: string,
  first: { id: string; nav: string },
  last: { id: string; nav: string },
): { id: string; nav: string }[] {
  const own = sections
    .filter((s) => s.data.page === page)
    .sort(byOrder)
    .map(({ data }) => ({ id: data.id, nav: data.nav }));
  return [first, ...own, last];
}
