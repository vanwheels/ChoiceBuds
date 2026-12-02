/**
 * Interim movepools for Reg M-D's added species. Neither PokeAPI's
 * "champions" version-group tag nor Showdown's `champions` mod covers them
 * yet (checked 2026-12-01), so per Vanny each gets its Scarlet/Violet
 * movepool plus its Legends Z-A learnset, DLC version groups included.
 *
 * Only used while PokeAPI has no champions-tagged moves for the species:
 * once it does, pokeapiService.ts takes the tagged list and this table
 * stops mattering, with no code change needed.
 *
 * These species also skip the untagged-path hand tables
 * (championsMovepoolChanges.ts): GLOBALLY_REMOVED_MOVES was built from the
 * pre-M-D roster, so it lists signature moves like Magma Storm, Crush Grip
 * and Mist Ball that no species learned until M-D.
 */

import { REG_MD_ADDED_SPECIES } from './regulationRosters';

/** PokeAPI version groups whose moves make up an interim movepool. */
export const INTERIM_MOVEPOOL_VERSION_GROUPS: readonly string[] = [
  'scarlet-violet',
  'the-teal-mask',
  'the-indigo-disk',
  'legends-za',
  'mega-dimension',
];

const INTERIM_MOVEPOOL_SPECIES = new Set(REG_MD_ADDED_SPECIES);

/** Whether `speciesSlug` (learnset slug form) uses the SV + Z-A interim movepool. */
export function usesInterimMovepool(speciesSlug: string): boolean {
  return INTERIM_MOVEPOOL_SPECIES.has(speciesSlug);
}
