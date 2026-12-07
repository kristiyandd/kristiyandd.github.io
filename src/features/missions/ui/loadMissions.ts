import { getCollection } from 'astro:content';
import { labelsCopy } from '@shared/content/entries';
import { byOrder } from '@shared/content/order';
import type { MissionsProps } from './Missions';
import { GAME_SCHEMAS } from './games/schemas';
import { MISSION_IDS, type MissionId } from './types';

function isMissionId(id: string): id is MissionId {
  return (MISSION_IDS as readonly string[]).includes(id);
}

/** Validates each mission's game data with that game's own schema, so a malformed mission fails the build. */
export async function loadMissions(): Promise<MissionsProps> {
  const [entries, labels] = await Promise.all([getCollection('missions'), labelsCopy()]);
  const missions = entries.sort(byOrder).map((entry) => {
    const id = entry.id.replace('missions/', '');
    if (!isMissionId(id)) {
      throw new Error(`Unknown mission "${id}"`);
    }
    return { ...entry.data, id, data: GAME_SCHEMAS[id].parse(entry.data.data) };
  });
  return { missions, labels: labels.missions };
}
