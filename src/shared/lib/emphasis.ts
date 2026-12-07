export interface Segment {
  readonly text: string;
  readonly strong: boolean;
}

/** Splits copy marked with **double asterisks** into plain and strong segments, so content never carries HTML. */
export function emphasis(text: string): Segment[] {
  return text
    .split(/(\*\*[^*]+\*\*)/)
    .filter(Boolean)
    .map((part) =>
      part.startsWith('**') && part.endsWith('**')
        ? { text: part.slice(2, -2), strong: true }
        : { text: part, strong: false },
    );
}
