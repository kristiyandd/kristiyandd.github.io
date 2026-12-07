/** Fills `{name}` placeholders from `values`; unknown placeholders stay visible so a missing value is easy to spot. */
export function fill(template: string, values: Readonly<Record<string, string | number>> = {}): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = values[key];
    return value === undefined ? whole : String(value);
  });
}
