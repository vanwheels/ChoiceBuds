import type { BoxSortMode, SavedPokemonEntry } from '../types/pokemon';
import { ALTERNATE_FORM_RESOURCE_ID_FLOOR } from '../config/pokeApiIds';

/**
 * Box's Alphabetical order: species, then label. Shared by BoxPage.tsx and
 * CalcBoxPanel.tsx so the two surfaces can't drift apart. Returns a new array.
 */
export function sortSavedPokemonAlphabetically(entries: SavedPokemonEntry[]): SavedPokemonEntry[] {
  return [...entries].sort((a, b) => {
    const speciesCompare = a.pokemon.showdownData.species.localeCompare(
      b.pokemon.showdownData.species,
    );
    return speciesCompare !== 0 ? speciesCompare : a.label.localeCompare(b.label);
  });
}

/**
 * Box's National Dex order: dex number, then the base form before any
 * alternate form, then species name (so forms of one dex number sort by form
 * name), then label. An alternate form saved before nationalDexNumber existed
 * sorts by its sprite-id (10000+, after every base species) until
 * usePokedexNumberSelfHeal.ts backfills it. Returns a new array.
 */
export function sortSavedPokemonByNatDex(entries: SavedPokemonEntry[]): SavedPokemonEntry[] {
  return [...entries].sort((a, b) => {
    const dexCompare = dexNumberOf(a) - dexNumberOf(b);
    if (dexCompare !== 0) return dexCompare;
    const formCompare = Number(isAlternateForm(a)) - Number(isAlternateForm(b));
    if (formCompare !== 0) return formCompare;
    const speciesCompare = a.pokemon.showdownData.species.localeCompare(
      b.pokemon.showdownData.species,
    );
    return speciesCompare !== 0 ? speciesCompare : a.label.localeCompare(b.label);
  });
}

function dexNumberOf(entry: SavedPokemonEntry): number {
  return entry.pokemon.nationalDexNumber ?? entry.pokemon.pokedexNumber;
}

// Keyed on pokedexNumber, not nationalDexNumber, so it holds before the
// self-heal backfill has run.
function isAlternateForm(entry: SavedPokemonEntry): boolean {
  return entry.pokemon.pokedexNumber >= ALTERNATE_FORM_RESOURCE_ID_FLOOR;
}

/**
 * The Box grid's order for a sort mode, before favorites float up. Custom is
 * the stored array order as-is. Returns a new array except in Custom mode.
 * An unrecognized mode (hand-edited settings, or a downgrade after a newer
 * build added one) falls back to Alphabetical rather than crashing the Box:
 * useSettings.ts merges stored values over defaults without validating them.
 */
export function sortSavedPokemonByMode(
  entries: SavedPokemonEntry[],
  mode: BoxSortMode,
): SavedPokemonEntry[] {
  switch (mode) {
    case 'custom':
      return entries;
    case 'natdex':
      return sortSavedPokemonByNatDex(entries);
    case 'alphabetical':
    default:
      return sortSavedPokemonAlphabetically(entries);
  }
}

/**
 * Sorts Box entries so favorited ones always come first, otherwise
 * preserving each group's existing relative order - mirrors
 * teamSort.ts::sortTeams' favorite handling, just for SavedPokemonEntry
 * instead of Team (Box entries have no regulation to sort by, so there's
 * no equivalent of that function's regulation secondary key here).
 * Composed on top of useBoxSort.ts's sortedEntries
 * (applies after any sort mode's ordering) - see Box Tab:
 * Favoriting in TODO.md. Returns a new array; does not mutate the input.
 */
export function sortSavedPokemonByFavorite(entries: SavedPokemonEntry[]): SavedPokemonEntry[] {
  return [...entries].sort((a, b) => Number(!!b.favorite) - Number(!!a.favorite));
}
