import { atom } from 'nanostores';

/** A 1-based "round.item" reference the visitor asked to open in Mission control. */
export const $incident = atom<string | null>(null);

/** Id of the block that hosts the Mission control island; the block renders it, so the two cannot drift. */
export const INCIDENTS_ANCHOR = 'mission-control';

export function openIncident(ref: string): void {
  $incident.set(ref);
  document.getElementById(INCIDENTS_ANCHOR)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
