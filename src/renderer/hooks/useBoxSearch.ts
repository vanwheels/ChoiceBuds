/**
 * useBoxSearch.ts - BoxPage.tsx's chip + text search over its sorted entries.
 *
 * Search (Box Tab: Search Leg 8; chip-based as of Search & Filter: Tag-Chip
 * Redesign Leg 3) filters the already-sorted entries *after* sort-mode
 * selection is applied - so in Custom mode the surviving matches still render
 * in whatever drag order they hold in the underlying array, just with
 * non-matching entries hidden rather than removed. Dragging is disabled
 * outright while `isSearching` (see useBoxSort.ts). Chip resolution
 * (type/move/ability, each chip routed directly by its own category into
 * usePokemonTypeFilter/usePokemonMoveFilter/usePokemonAbilityFilter, matched
 * against the entry's underlying species, Mega-aware via
 * utils/boxChipMatch.ts) and the plain-text query (matched against label OR
 * species) are the same split useAddPokemonTableRows.ts/SpeciesPickerCard.tsx
 * use - see either file's header comment for the full writeup.
 *
 * Two `TagChipInput` instances share this one `chips`/`search` state - the
 * desktop toolbar's (`BoxPageToolbar.tsx`, hidden below `md`) and the mobile
 * popover's (`BoxMobileHeaderControls.tsx`, hidden at `md` and above) - each
 * keeps its own typed-query text locally but both resolve against the same
 * shared chip array.
 */

import { useMemo, useState } from 'react';
import type { SavedPokemonEntry } from '../types/pokemon';
import type { TagChip } from '../types/tagChip';
import { usePokemonTypeFilter } from './usePokemonTypeFilter';
import { usePokemonMoveFilter } from './usePokemonMoveFilter';
import { usePokemonAbilityFilter } from './usePokemonAbilityFilter';
import { useMoveNameList } from './useMoveNameList';
import { useAbilityNameList } from './useAbilityNameList';
import { normalizeNameForAPI } from '../services/pokeapiService';
import { matchesBoxChips } from '../utils/boxChipMatch';

export interface UseBoxSearchReturn {
  search: string;
  setSearch: (query: string) => void;
  chips: TagChip[];
  setChips: (chips: TagChip[]) => void;
  /** Slug-normalized option lists for TagChipInput's move/ability suggestions. */
  moveOptions: string[];
  abilityOptions: string[];
  /** `sortedEntries` with non-matching entries removed, order preserved. */
  displayedEntries: SavedPokemonEntry[];
  /** True while any text query or chip is active. */
  isSearching: boolean;
}

/** Owns Box search state and filters `sortedEntries` by it. */
export function useBoxSearch(sortedEntries: SavedPokemonEntry[]): UseBoxSearchReturn {
  const [search, setSearch] = useState('');
  const [chips, setChips] = useState<TagChip[]>([]);

  const moveNameList = useMoveNameList();
  const abilityNameList = useAbilityNameList();
  const moveOptions = useMemo(() => moveNameList.map(normalizeNameForAPI), [moveNameList]);
  const abilityOptions = useMemo(() => abilityNameList.map(normalizeNameForAPI), [abilityNameList]);

  const typeChipValues = chips.filter((c) => c.category === 'type').map((c) => c.value);
  const moveChipValues = chips.filter((c) => c.category === 'move').map((c) => c.value);
  const abilityChipValues = chips.filter((c) => c.category === 'ability').map((c) => c.value);

  const typeMembers = usePokemonTypeFilter(typeChipValues);
  const moveMembers = usePokemonMoveFilter(moveChipValues);
  const abilityMembers = usePokemonAbilityFilter(abilityChipValues);

  // Each chip's matching species set, or null while its category's hook is
  // still fetching.
  const chipSets = chips.map((chip): Set<string> | null => {
    if (chip.category === 'type') return typeMembers.get(chip.value) ?? null;
    if (chip.category === 'move') return moveMembers.get(chip.value) ?? null;
    return abilityMembers.get(chip.value) ?? null;
  });

  const matchesSearchText = (entry: SavedPokemonEntry): boolean =>
    search.trim().length === 0 ||
    entry.label.toLowerCase().includes(search.toLowerCase()) ||
    entry.pokemon.showdownData.species.toLowerCase().includes(search.toLowerCase());

  const displayedEntries = sortedEntries
    .filter(matchesSearchText)
    .filter((entry) => chips.length === 0 || matchesBoxChips(entry, chips, chipSets));

  return {
    search,
    setSearch,
    chips,
    setChips,
    moveOptions,
    abilityOptions,
    displayedEntries,
    isSearching: search.trim().length > 0 || chips.length > 0,
  };
}
