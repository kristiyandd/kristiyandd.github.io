import { getEntry } from 'astro:content';

/** Fails the build when a content entry is missing, instead of rendering fallback copy. */
export function required<T>(value: T | undefined, name: string): T {
  if (value === undefined) {
    throw new Error(`Missing content entry: ${name}`);
  }
  return value;
}

export async function profileCopy() {
  return required(await getEntry('profile', 'profile'), 'profile').data;
}

export async function labelsCopy() {
  return required(await getEntry('labels', 'labels'), 'labels').data;
}

/** Title, intro and rail label of a page section, by id. */
export async function sectionCopy(id: string) {
  return required(await getEntry('sections', id), `sections/${id}`).data;
}
