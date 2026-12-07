import { atom } from 'nanostores';

/** The mission the visitor asked to play, from any island; the missions island listens to it. */
export const $mission = atom<string | null>(null);

/** Id of the section that hosts the missions island; the section renders it, so the two cannot drift. */
export const MISSIONS_ANCHOR = 'play';

export function openMission(id: string): void {
  $mission.set(id);
  document.getElementById(MISSIONS_ANCHOR)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
