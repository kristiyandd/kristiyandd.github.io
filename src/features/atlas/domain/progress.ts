/** The exercises whose goal the visitor has reached, as stored; anything unreadable counts as none reached. */
export function parseReached(raw: string): ReadonlySet<string> {
  try {
    const value: unknown = JSON.parse(raw);
    return new Set(Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []);
  } catch (_err) {
    return new Set();
  }
}

export function withReached(reached: ReadonlySet<string>, id: string): string[] {
  return [...new Set([...reached, id])].sort();
}

/** How many of the exercises on the page have their goal reached; stale ids from older pages do not count. */
export function countReached(reached: ReadonlySet<string>, ids: readonly string[]): number {
  return ids.filter((id) => reached.has(id)).length;
}
