/**
 * Picks which of a PokeAPI /pokemon response's moves form a species'
 * Champions learnset. Kept apart from pokeapiService.ts so it can be tested
 * against saved real responses without stubbing fetch.
 */

import {
  INTERIM_MOVEPOOL_VERSION_GROUPS,
  usesInterimMovepool,
} from '../config/championsInterimMovepools';

/** One entry of a PokeAPI /pokemon response's `moves` array. */
export interface PokeAPIMoveEntry {
  move: { name: string };
  version_group_details: Array<{ version_group: { name: string } }>;
}

/** The chosen move slugs, and whether PokeAPI's champions tag supplied them. */
export interface LearnsetMoveSelection {
  moves: string[];
  hasChampionsMoveData: boolean;
}

function inVersionGroups(entries: PokeAPIMoveEntry[], groups: readonly string[]) {
  return entries.filter((m) =>
    m.version_group_details.some((vgd) => groups.includes(vgd.version_group.name)),
  );
}

/**
 * Preference order:
 * 1. PokeAPI's "champions" version-group tag, whenever the species has any
 *    tagged move. It's more accurate than any other list: the untagged
 *    all-time list leaks old TM-era moves (Hidden Power, Secret Power).
 * 2. For Reg M-D's added species, the SV + Z-A interim movepool
 *    (config/championsInterimMovepools.ts).
 * 3. The untagged all-time list, never an empty movepool, so a species
 *    PokeAPI hasn't caught up on stays usable. utils/gameDataReadBoundary.ts layers
 *    config/championsMovepoolChanges.ts's hand corrections on top.
 *
 * `hasChampionsMoveData` is false for both 2 and 3: useGameData uses it
 * to decide whether the hand corrections apply and to re-fetch until
 * PokeAPI tags the species.
 */
export function selectLearnsetMoves(
  speciesSlug: string,
  entries: PokeAPIMoveEntry[],
): LearnsetMoveSelection {
  const toSlugs = (list: PokeAPIMoveEntry[]) => list.map((m) => m.move.name.toLowerCase());

  const championsMoves = inVersionGroups(entries, ['champions']);
  if (championsMoves.length > 0) {
    return { moves: toSlugs(championsMoves), hasChampionsMoveData: true };
  }
  if (usesInterimMovepool(speciesSlug)) {
    const interim = inVersionGroups(entries, INTERIM_MOVEPOOL_VERSION_GROUPS);
    if (interim.length > 0) return { moves: toSlugs(interim), hasChampionsMoveData: false };
  }
  return { moves: toSlugs(entries), hasChampionsMoveData: false };
}
