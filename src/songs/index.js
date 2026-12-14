// Stage list. Locked entries are teasers for future updates (see ROADMAP.md).
import metroGnome from './metro-gnome.js';

export const SONGS = [metroGnome];

export const STAGE_SLOTS = [
  { song: metroGnome },
  { locked: true, teaser: 'Stage 2', hint: 'Something is spinning...' },
  { locked: true, teaser: 'Stage 3', hint: 'All aboard?' },
  { locked: true, teaser: 'Stage 4', hint: 'A light far out at sea' },
  { locked: true, teaser: 'Finale', hint: 'Studio session' },
];

export function getSong(id) {
  return SONGS.find((s) => s.id === id) || SONGS[0];
}
