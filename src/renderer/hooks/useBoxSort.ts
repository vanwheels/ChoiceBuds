/**
 * useBoxSort.ts - BoxPage.tsx's sort mode and drag-reorder state.
 *
 * Sort-mode toggle (Box Tab: Reorder Leg 7): Alphabetical (Box's original
 * always-on species+label sort, still the default), National Dex, or Custom
 * order, persisted as `settings.boxSortMode`. The mode-to-order step is
 * `utils/savedPokemonSort.ts`'s `sortSavedPokemonByMode`. Custom order is plain array order in
 * `savedPokemonState.savedPokemon` itself - no dedicated order field, same as
 * `TeamsDatabase.teams` via `setTeamOrder` - so in Custom mode the grid
 * renders that array as-is. Favorites float to the top after any ordering
 * (Box Tab: Favoriting, `utils/savedPokemonSort.ts`'s
 * `sortSavedPokemonByFavorite`), same composition point as TeamsPage.tsx
 * layering `teamSort.ts`'s `sortTeams` over its own base sort.
 *
 * The very first switch to Custom mode seeds that array order from the
 * current mode's view (`setSortMode`) so flipping modes doesn't visually
 * jump the grid; `settings.boxCustomOrderSeeded` gates that to a one-time seed
 * so a later toggle back to Custom never clobbers an already-dragged order.
 *
 * Reorder (Touch Drag-and-Drop: Framer Motion Reorder Leg 1) is disabled
 * outright while a search filter is active: `setSavedPokemonOrder` persists
 * whatever full order the grid hands it, so reordering a filtered subset
 * would silently move every matching entry ahead of every hidden one.
 */

import { useState } from 'react';
import type { RefObject } from 'react';
import type { BoxSortMode, SavedPokemonEntry } from '../types/pokemon';
import type { UseSavedPokemonReturn } from './useSavedPokemon';
import type { UseSettingsReturn } from './useSettings';
import { useGridReorder } from './useGridReorder';
import type { GridReorderHandlers } from './useGridReorder';
import { sortSavedPokemonByFavorite, sortSavedPokemonByMode } from '../utils/savedPokemonSort';

export interface UseBoxSortModeReturn {
  sortMode: BoxSortMode;
  /** All saved entries in the current mode's order, favorites first. */
  sortedEntries: SavedPokemonEntry[];
  /** Persists the mode, seeding Custom order on its first-ever selection. */
  setSortMode: (mode: BoxSortMode) => Promise<void>;
}

export interface UseBoxReorderReturn {
  orderedEntryIds: string[];
  /** False outside Custom mode or while a search filter is active. */
  canReorder: boolean;
  boxGridRef: RefObject<HTMLDivElement | null>;
  getBoxHandlers: (id: string) => GridReorderHandlers;
}

/** Box's current sort mode, the sorted entry list, and a persisted setter. */
export function useBoxSortMode(
  savedPokemonState: UseSavedPokemonReturn,
  settingsState: UseSettingsReturn,
): UseBoxSortModeReturn {
  const sortMode = settingsState.settings.boxSortMode;
  // Non-custom modes re-derive their order every render; Alphabetical
  // matches CalcBoxPanel.tsx's order so the two surfaces browse alike.
  const sortedEntries = sortSavedPokemonByFavorite(
    sortSavedPokemonByMode(savedPokemonState.savedPokemon, sortMode),
  );

  const setSortMode = async (mode: BoxSortMode) => {
    if (mode === 'custom' && !settingsState.settings.boxCustomOrderSeeded) {
      const currentViewIds = sortSavedPokemonByMode(savedPokemonState.savedPokemon, sortMode).map(
        (e) => e.id,
      );
      await savedPokemonState.setSavedPokemonOrder(currentViewIds);
      await settingsState.updateSettings({ boxSortMode: mode, boxCustomOrderSeeded: true });
    } else {
      await settingsState.updateSettings({ boxSortMode: mode });
    }
  };

  return { sortMode, sortedEntries, setSortMode };
}

/**
 * Local visual order of the displayed entry ids for useGridReorder, committed
 * to `setSavedPokemonOrder` once a drag completes. `canReorder` is false
 * outside Custom mode or while searching.
 */
export function useBoxReorder(
  displayedEntries: SavedPokemonEntry[],
  sortMode: BoxSortMode,
  isSearching: boolean,
  setSavedPokemonOrder: UseSavedPokemonReturn['setSavedPokemonOrder'],
): UseBoxReorderReturn {
  // Synced from displayedEntries via the "adjust state during render"
  // pattern (CalcTeamTray.tsx's preferredTeamId uses the same shape) rather
  // than an effect: displayedEntries is a fresh array every render, so an
  // effect keyed on it would re-fire (and stomp a live drag's in-progress
  // reorder) on every incidental re-render, not just a real change.
  const displayedEntryIdsKey = displayedEntries.map((e) => e.id).join('|');
  const [orderedEntryIds, setOrderedEntryIds] = useState(() => displayedEntries.map((e) => e.id));
  const [prevDisplayedEntryIdsKey, setPrevDisplayedEntryIdsKey] = useState(displayedEntryIdsKey);
  if (displayedEntryIdsKey !== prevDisplayedEntryIdsKey) {
    setPrevDisplayedEntryIdsKey(displayedEntryIdsKey);
    setOrderedEntryIds(displayedEntries.map((e) => e.id));
  }

  const { containerRef, getHandlers } = useGridReorder({
    orderedIds: orderedEntryIds,
    setOrderedIds: setOrderedEntryIds,
    onCommit: (ids) => setSavedPokemonOrder(ids),
  });

  return {
    orderedEntryIds,
    canReorder: sortMode === 'custom' && !isSearching,
    boxGridRef: containerRef,
    getBoxHandlers: getHandlers,
  };
}
