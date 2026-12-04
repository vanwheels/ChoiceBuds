/**
 * BoxPage.tsx - Saved Builds Library Browser
 *
 * Box Tab Leg 1 (see TODO.md's Saved Builds Box milestone). A discoverable
 * home for useSavedPokemon.ts's flat library (the Calc page only offers a
 * per-side picker, CalcBoxPanel.tsx, for loading from it). Every entry renders as a
 * BoxCard.tsx, collapsed by default (sprite + label), expanding in place to
 * a full editable card on click - no fixed pagination/page-size, a plain
 * flex-wrap so collapsed tiles and one or more wider expanded cards reflow
 * together in the same continuous grid (decided 2026-09-10 over a
 * PC-box-style paginated layout).
 *
 * No team/format to derive a ruleset from (unlike TeamCard.tsx's roster
 * slots), so rulesetId falls back to the app's own defaultRegulation
 * setting, same source CalcPage.tsx uses for its own ruleset-less context.
 *
 * This file wires the page's hooks to its view components; each concern's
 * rules live with its hook: sort mode, favorites and drag-reorder in
 * hooks/useBoxSort.ts, chip/text search in hooks/useBoxSearch.ts (Mega-aware
 * chip matching in utils/boxChipMatch.ts), "+ New Build" in
 * hooks/useBoxNewBuild.ts, and the grid's right-click paste menu in
 * hooks/useBoxPasteActions.ts.
 *
 * "Add to Team…" (Box Tab Leg 4, see TODO.md): a BoxCard's context menu
 * opens AddToTeamDialog, tracked here as which entry's dialog is open (not a
 * boolean - only one can be open at a time). Picking a team there clones the
 * entry's pokemon (`utils/clonePokemon.ts::cloneSavedPokemon`, the same clone
 * TeamCard.tsx::handlePasteNewPokemon uses for a clipboard paste) and
 * appends it via `teamsState.updateTeam` - a copy, not a move, so the Box
 * entry itself is untouched.
 */

import { useState } from 'react';
import type { ImportedPokemonInfo } from '../types/pokemon';
import type { UseSavedPokemonReturn } from '../hooks/useSavedPokemon';
import type { UseGameDataReturn } from '../hooks/useGameData';
import type { UseDatabaseReturn } from '../hooks/useDatabase';
import type { UseSpeciesRosterReturn } from '../hooks/useSpeciesRoster';
import type { UseSpriteCacheReturn } from '../hooks/useSpriteCache';
import type { UseSettingsReturn } from '../hooks/useSettings';
import type { UseTeamsReturn } from '../hooks/useTeams';
import { useBoxSortMode, useBoxReorder } from '../hooks/useBoxSort';
import { useBoxSearch } from '../hooks/useBoxSearch';
import { useBoxNewBuild } from '../hooks/useBoxNewBuild';
import { useBoxPasteActions } from '../hooks/useBoxPasteActions';
import { useMobileHeaderActions } from '../hooks/useMobileHeaderActions';
import { ALL_TYPES } from '../config/typeEffectiveness';
import { toRegulationId } from '../utils/pokemonRules';
import BoxPageToolbar from './BoxPageToolbar';
import BoxPageGrid from './BoxPageGrid';
import BoxPageOverlays from './BoxPageOverlays';
import BoxMobileHeaderControls from './BoxMobileHeaderControls';

interface BoxPageProps {
  savedPokemonState: UseSavedPokemonReturn;
  gameDataState: UseGameDataReturn;
  databaseState: UseDatabaseReturn;
  speciesRosterState: UseSpeciesRosterReturn;
  spriteCacheState: UseSpriteCacheReturn;
  settingsState: UseSettingsReturn;
  teamsState: UseTeamsReturn;
}

export default function BoxPage({
  savedPokemonState,
  gameDataState,
  databaseState,
  speciesRosterState,
  spriteCacheState,
  settingsState,
  teamsState,
}: BoxPageProps) {
  const rulesetId = toRegulationId(settingsState.settings.defaultRegulation);

  const { sortMode, sortedEntries, setSortMode } = useBoxSortMode(savedPokemonState, settingsState);
  const search = useBoxSearch(sortedEntries);
  const { displayedEntries, isSearching } = search;
  const { orderedEntryIds, canReorder, boxGridRef, getBoxHandlers } = useBoxReorder(
    displayedEntries,
    sortMode,
    isSearching,
    savedPokemonState.setSavedPokemonOrder,
  );
  const newBuild = useBoxNewBuild(savedPokemonState, gameDataState, databaseState);
  const paste = useBoxPasteActions(savedPokemonState, databaseState);

  // Which Box entry's "Add to Team…" dialog is open - see header comment.
  const [addToTeamEntryId, setAddToTeamEntryId] = useState<string | null>(null);
  const addToTeamEntry = addToTeamEntryId
    ? (savedPokemonState.savedPokemon.find((e) => e.id === addToTeamEntryId) ?? null)
    : null;

  const handleAddToTeam = async (teamId: string, cloned: ImportedPokemonInfo): Promise<boolean> => {
    const team = teamsState.teams.find((t) => t.id === teamId);
    if (!team) return false;
    return teamsState.updateTeam(teamId, { pokemon: [...team.pokemon, cloned] });
  };

  // Shared between the desktop grid and MobileBoxGrid.tsx so both surfaces
  // render the exact same empty-state copy.
  const emptyStateContent =
    displayedEntries.length === 0 ? (
      isSearching ? (
        <p className="text-lg">No builds match search</p>
      ) : (
        <>
          <p className="text-lg">No saved builds yet</p>
          <p className="text-sm mt-2">
            Save a Pokémon to the library from Teams or Calc, or start one with "+ New Build"
          </p>
        </>
      )
    ) : null;

  // Publishes title/action buttons into Sidebar.tsx's mobile top bar in place
  // of the toolbar below, which is hidden below `md`. Saved-build count
  // intentionally doesn't carry over, same as TeamsPage.tsx's registration.
  useMobileHeaderActions(
    'box',
    'Box',
    <BoxMobileHeaderControls
      isSearching={isSearching}
      chips={search.chips}
      onChipsChange={search.setChips}
      moveOptions={search.moveOptions}
      abilityOptions={search.abilityOptions}
      onQueryChange={search.setSearch}
      sortMode={sortMode}
      onSetSortMode={setSortMode}
    />,
  );

  return (
    <div className="h-full flex flex-col">
      <BoxPageToolbar
        displayedCount={displayedEntries.length}
        chips={search.chips}
        onChipsChange={search.setChips}
        typeOptions={[...ALL_TYPES]}
        moveOptions={search.moveOptions}
        abilityOptions={search.abilityOptions}
        onQueryChange={search.setSearch}
        sortMode={sortMode}
        onSetSortMode={setSortMode}
      />

      <BoxPageGrid
        isLoading={savedPokemonState.isLoading}
        error={savedPokemonState.error}
        displayedEntries={displayedEntries}
        savedPokemonState={savedPokemonState}
        gameDataState={gameDataState}
        spriteCacheState={spriteCacheState}
        settingsState={settingsState}
        rulesetId={rulesetId}
        emptyStateContent={emptyStateContent}
        onAddToTeam={(entryId) => setAddToTeamEntryId(entryId)}
        onNewBuild={newBuild.openPicker}
        isBuildingSpecies={newBuild.isBuildingSpecies}
        boxGridRef={boxGridRef}
        getBoxHandlers={getBoxHandlers}
        orderedEntryIds={orderedEntryIds}
        canReorder={canReorder}
        onGridContextMenu={paste.openPasteMenu}
      />

      <BoxPageOverlays
        isPickerOpen={newBuild.isPickerOpen}
        onClosePicker={newBuild.closePicker}
        roster={speciesRosterState.roster}
        rulesetId={rulesetId}
        resolveSprite={spriteCacheState.resolveSprite}
        getCachedEntry={databaseState.getCachedEntry}
        onSelectSpecies={newBuild.selectSpecies}
        pendingNewBuild={newBuild.pendingNewBuild}
        onSaveNewBuild={newBuild.saveNewBuild}
        onClosePendingBuild={newBuild.clearPendingNewBuild}
        addToTeamEntry={addToTeamEntry}
        teams={teamsState.teams}
        onAddToTeam={handleAddToTeam}
        onCloseAddToTeam={() => setAddToTeamEntryId(null)}
        pasteContextMenuPos={paste.pasteContextMenuPos}
        onClosePasteMenu={paste.closePasteMenu}
        onPastePokemon={paste.pastePokemon}
        onPasteShowdownText={paste.pasteShowdownText}
      />
    </div>
  );
}
