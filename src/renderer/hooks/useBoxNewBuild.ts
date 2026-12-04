/**
 * useBoxNewBuild.ts - BoxPage.tsx's "+ New Build" flow (Box Tab Leg 2).
 *
 * A dashed tile opens AddPokemonStatTable.tsx as a modal, except there's no
 * team/slot to write into: species -> useRosterActions.ts's buildSlot (same
 * usage-based default a fresh roster slot gets) -> SaveToLibraryDialog's name
 * prompt -> addSavedPokemonBatch, then toggleCardExpansion opens the
 * brand-new entry straight into edit. The entry's id is generated up front
 * (rather than left to addSavedPokemonBatch's own default) so it's known
 * before the save resolves and can be handed to toggleCardExpansion the
 * instant it does.
 *
 * useRosterActions needs an `updateTeam` to construct (only used by its other
 * actions - swapSlot/addSlot/etc - none of which this flow calls), so a no-op
 * stub stands in; buildSlot itself never touches it.
 */

import { useState } from 'react';
import type { ImportedPokemonInfo, SpeciesRosterEntry } from '../types/pokemon';
import type { UseSavedPokemonReturn } from './useSavedPokemon';
import type { UseGameDataReturn } from './useGameData';
import type { UseDatabaseReturn } from './useDatabase';
import { useRosterActions } from './useRosterActions';
import { LATEST_REGULATION_ID } from '../utils/pokemonRules';

const NOOP_UPDATE_TEAM = async () => false;

/** A freshly built Pokémon and its pre-generated id, awaiting a save name. */
export interface PendingNewBuild {
  id: string;
  pokemon: ImportedPokemonInfo;
}

export interface UseBoxNewBuildReturn {
  isPickerOpen: boolean;
  openPicker: () => void;
  closePicker: () => void;
  /** True while buildSlot is fetching the chosen species' default build. */
  isBuildingSpecies: boolean;
  pendingNewBuild: PendingNewBuild | null;
  clearPendingNewBuild: () => void;
  selectSpecies: (species: SpeciesRosterEntry, itemOverride?: string) => Promise<void>;
  /** Saves the pending build under `label`, then expands it on success. */
  saveNewBuild: (label: string) => Promise<boolean>;
}

/** Picker/building/pending-save state plus handlers for Box's "+ New Build". */
export function useBoxNewBuild(
  savedPokemonState: UseSavedPokemonReturn,
  gameDataState: UseGameDataReturn,
  databaseState: UseDatabaseReturn,
): UseBoxNewBuildReturn {
  const rosterActions = useRosterActions(
    NOOP_UPDATE_TEAM,
    databaseState.getCachedEntry,
    databaseState.setCacheEntry,
    gameDataState.getEnrichedSpeciesOptions,
    gameDataState.getChampionsUsage,
    LATEST_REGULATION_ID,
  );

  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isBuildingSpecies, setIsBuildingSpecies] = useState(false);
  // Held between buildSlot resolving and the save-name dialog closing.
  const [pendingNewBuild, setPendingNewBuild] = useState<PendingNewBuild | null>(null);

  const selectSpecies = async (species: SpeciesRosterEntry, itemOverride?: string) => {
    setIsPickerOpen(false);
    setIsBuildingSpecies(true);
    try {
      const pokemon = await rosterActions.buildSlot(species.name, itemOverride);
      setPendingNewBuild({ id: crypto.randomUUID(), pokemon });
    } finally {
      setIsBuildingSpecies(false);
    }
  };

  const saveNewBuild = async (label: string): Promise<boolean> => {
    if (!pendingNewBuild) return false;
    const success = await savedPokemonState.addSavedPokemonBatch(
      [pendingNewBuild.pokemon],
      [label],
      [pendingNewBuild.id],
    );
    if (success) savedPokemonState.toggleCardExpansion(pendingNewBuild.id);
    return success;
  };

  return {
    isPickerOpen,
    openPicker: () => setIsPickerOpen(true),
    closePicker: () => setIsPickerOpen(false),
    isBuildingSpecies,
    pendingNewBuild,
    clearPendingNewBuild: () => setPendingNewBuild(null),
    selectSpecies,
    saveNewBuild,
  };
}
