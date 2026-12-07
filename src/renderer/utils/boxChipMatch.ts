/**
 * boxChipMatch.ts - Box search's tag-chip matching, React-free.
 *
 * Used by hooks/useBoxSearch.ts. A still-pending chip (its resolved species
 * set is `null`) imposes no constraint yet rather than excluding everything,
 * so results narrow progressively as each chip's filter hook resolves - see
 * hooks/useAddPokemonTableRows.ts's header comment.
 *
 * Mega chip matching (Search & Filter: Tag-Chip Redesign Leg 5): an entry
 * holding its own Mega Stone (`getMegaApiSlug`) also matches a type/ability
 * chip against the Mega form's own type/ability, OR'd against the base
 * species' own match rather than replacing it - the entry is one card
 * representing a build that's both pre- and post-Mega depending on battle
 * state, unlike the Add Pokémon table's separate Mega row per stone (where
 * the Mega's own type/ability fully substitutes the base species'). Move
 * chips are unaffected - Mega Evolution doesn't change a species' learnset.
 */

import { Generations, toID } from '@smogon/calc';
import type { SavedPokemonEntry } from '../types/pokemon';
import type { TagChip } from '../types/tagChip';
import { normalizeNameForAPI } from '../services/pokeapiService';
import { getMegaApiSlug } from '../config/megaEvolution';
import { getMegaAbility } from '../config/megaAbilities';

// Same gen/calc-dex lookup useAddPokemonTableRows.ts uses for the Add Pokémon
// table's Mega rows (see that file's GEN_NUM) - resolves a Mega slug's own types.
const GEN_NUM = 9;

/**
 * True if `entry` satisfies every chip. `chipSets[i]` is chip `i`'s resolved
 * set of lowercase species names, or `null` while its filter is still loading.
 */
export function matchesBoxChips(
  entry: SavedPokemonEntry,
  chips: TagChip[],
  chipSets: (Set<string> | null)[],
): boolean {
  const { species, item } = entry.pokemon.showdownData;
  const speciesLower = species.toLowerCase();
  const megaSlug = getMegaApiSlug(item, species);
  const megaSpecies = megaSlug ? Generations.get(GEN_NUM).species.get(toID(megaSlug)) : undefined;
  const megaAbility = megaSlug ? getMegaAbility(megaSlug) : undefined;

  return chips.every((chip, i) => {
    const set = chipSets[i];
    if (set === null || set.has(speciesLower)) return true;
    if (chip.category === 'type' && megaSpecies) {
      return megaSpecies.types.some((t) => t.toLowerCase() === chip.value);
    }
    if (chip.category === 'ability' && megaAbility) {
      return normalizeNameForAPI(megaAbility) === chip.value;
    }
    return false;
  });
}
