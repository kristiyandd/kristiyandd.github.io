import { getCollection, getEntry } from 'astro:content';
import { byOrder } from '@shared/content/order';
import type { AtlasProps } from './Atlas';
import { EXERCISE_SCHEMAS } from './exercises/schemas';
import { EXERCISE_IDS, type ExerciseId, type TopicView } from './types';

function isExerciseId(id: string): id is ExerciseId {
  return (EXERCISE_IDS as readonly string[]).includes(id);
}

export async function atlasCopy() {
  const entry = await getEntry('atlasCopy', 'atlas');
  if (!entry) {
    throw new Error('Missing src/content/lab/atlas.yaml');
  }
  return entry.data;
}

/**
 * Validates each exercise's data with that exercise's own schema and groups the exercises by theme, in the order of
 * the themes in the copy; a topic with an unknown exercise or theme fails the build. Themes with no exercise yet are
 * left out.
 */
export async function loadAtlas(): Promise<AtlasProps> {
  const [entries, copy] = await Promise.all([getCollection('atlas'), atlasCopy()]);
  const topics: TopicView[] = entries.sort(byOrder).map((entry) => {
    const id = entry.id.replace('atlas/', '');
    if (!isExerciseId(id)) {
      throw new Error(`Unknown atlas exercise "${id}"`);
    }
    if (!copy.themes.some((t) => t.id === entry.data.theme)) {
      throw new Error(`Atlas exercise "${id}" names unknown theme "${entry.data.theme}"`);
    }
    return { ...entry.data, id, data: EXERCISE_SCHEMAS[id].parse(entry.data.data) };
  });
  const themes = copy.themes
    .map((t) => ({ ...t, topics: topics.filter((topic) => topic.theme === t.id) }))
    .filter((t) => t.topics.length > 0);
  return { themes, labels: copy.labels };
}
