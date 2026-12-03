/**
 * CalcPokemonPanel.tsx - One Pokémon's Damage Calc Config
 * Reused for both Pokémon. Typing an exact regional/gendered forme name
 * ("Ninetales-Alola", "Meowstic-F") selects it directly. No Level field (VGC
 * is always Lv50), no IV editor (fixed at max, see useDamageCalc), no Tera.
 *
 * Same-species alternate-stat-block formes (e.g. Aegislash Blade/Shield) get
 * their own toggle row below the top row; the Mega toggle sits in the top
 * row beside the species field - see utils/calcFormes.ts for why
 * regional/gendered forms are excluded from both (they're independently
 * searchable). Moves live in CalcMoveGrid, not here.
 *
 * A real dropdown-list species pick (handleSpeciesSelect - never a
 * mid-typing character) auto-fills ability/item/nature/SPs/moves from the
 * species' top ranked-ladder entries as a starting point the saved-set
 * picker or manual edits can override. That usage entry, its per-axis
 * ranking and the move % lift-up live in hooks/useCalcPanelUsage.ts.
 *
 * A species pick (or opponent-tray load, or Mega toggle) also kicks off a
 * separate VGCPastes real-set lookup (hooks/useCalcRealSetsLookup.ts).
 * Deliberately NOT folded into the usage ranking: real sets are whole
 * bundles observed together in tournament pastes, not independent per-axis
 * percentages, so CalcRealSetsSection renders them as their own
 * pick-a-bundle list. The shared vgcPastesState/vgcRealSetsState caches are
 * mounted once in CalcPage.tsx; a per-panel instance would race on its own
 * persisted-cache writes.
 */

import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import type { DragEvent } from 'react';
import type { CalcPokemonState, NatureStatEffect } from '../../hooks/useDamageCalc';
import type { FormeFamily } from '../../utils/calcFormes';
import type { NatureName, StatsTable, TypeName } from '@smogon/calc/dist/data/interface';
import type {
  Team,
  SavedPokemonEntry,
  OpponentPokemonEntry,
  RegulationLabel,
} from '../../types/pokemon';
import type { UseSavedPokemonReturn } from '../../hooks/useSavedPokemon';
import type { UseGameDataReturn } from '../../hooks/useGameData';
import type { UseDatabaseReturn } from '../../hooks/useDatabase';
import type { UseVgcPastesCacheReturn } from '../../hooks/useVgcPastesCache';
import type { UseVgcRealSetsCacheReturn } from '../../hooks/useVgcRealSetsCache';
import type { UseSpeciesRosterReturn } from '../../hooks/useSpeciesRoster';
import { useCalcRealSetsLookup } from '../../hooks/useCalcRealSetsLookup';
import { useCalcPanelUsage } from '../../hooks/useCalcPanelUsage';
import { useCalcMegaToggle } from '../../hooks/useCalcMegaToggle';
import { useCalcPanelExport } from '../../hooks/useCalcPanelExport';
import {
  CALC_TEAM_POKEMON_DRAG_TYPE,
  type CalcTeamPokemonDragPayload,
} from '../../utils/calcDragTypes';
import { teamPokemonToCalcUpdates, opponentEntryToCalcUpdates } from '../../utils/calcTeamImport';
import { sortTeamsForCalc } from '../../utils/teamSort';
import SaveToLibraryDialog from '../SaveToLibraryDialog';
import CalcTeamTray from './CalcTeamTray';
import CalcOpponentTray from './CalcOpponentTray';
import CalcPokemonPanelFields from './CalcPokemonPanelFields';
import CalcPanelHeader from './CalcPanelHeader';

interface CalcPokemonPanelProps {
  title: string;
  state: CalcPokemonState;
  speciesOptions: string[];
  itemOptions: string[];
  abilityOptions: string[];
  /** Species-legal abilities (Champions overrides applied), listed first in the Ability picker. */
  legalAbilityOptions: string[];
  natureOptions: NatureName[];
  /** This panel's own move-slot options (CalcPage's pokemon1MoveOptions/pokemon2MoveOptions) - used only to rank the move axis via applyUsageWeighting(); the move pickers themselves live in the sibling CalcMoveGrid, not here. */
  moveOptions: string[];
  formes: FormeFamily;
  /** The species' own typing for the Type row (useCalcSideStats). */
  speciesTypes: TypeName[] | null;
  baseStats: StatsTable | null;
  boostedStats: StatsTable | null;
  natureEffect: NatureStatEffect;
  teams: Team[];
  /** The preferred team id to default this panel's "Load from Team" tray to (Regular Calc Battle Log Integration Leg 4) - only passed to the Pokemon 1 panel, as the Battle Log session's own selected team. Undefined on Pokemon 2 and outside a Battle Log session, where the tray just starts on its own "Select a team..." placeholder. */
  preferredTeamId?: string;
  /** The current Battle Log session's live opponent roster, if any (see App.tsx's battleLogSession doc) - only passed to the Pokemon 2 panel, which is reserved for the opponent during a Battle Log session (Leg 4): its presence (even as an empty array) both renders CalcOpponentTray and hides this panel's own CalcTeamTray, since Pokemon 1 already covers the player's side. Undefined on Pokemon 1 and outside a Battle Log session, where this panel behaves exactly as a plain Calc panel always has. */
  opponentRoster?: OpponentPokemonEntry[];
  /** Reports the id of whichever opponent-roster entry this panel's tray just loaded - only passed to the Pokemon 2 panel (see hooks/useOpponentEntryLink.ts), since Calc's write-back link is scoped to that slot. */
  onLoadOpponentEntry?: (entryId: string) => void;
  savedPokemonState: UseSavedPokemonReturn;
  gameDataState: UseGameDataReturn;
  databaseState: UseDatabaseReturn;
  /** Shared single instance (App.tsx's own) - see CalcPage.tsx's prop doc; threaded straight through to CalcPokemonPanelFields for its species sprite preview. */
  speciesRosterState: UseSpeciesRosterReturn;
  /** The current Calc tab's regulation, keying both caches below the same way useVgcPastesCache.ts/useVgcRealSetsCache.ts already do (RegulationLabel, not the internal RegulationId) - see CalcPage.tsx's getRegulationLabel(regulationId) call site. */
  regulation: RegulationLabel;
  /** Shared single instance (mounted once in CalcPage.tsx, not per-panel) - see this file's header comment. Read-only from this panel's perspective except for the Refresh Catalog action CalcRealSetsSection's empty state offers. */
  vgcPastesState: UseVgcPastesCacheReturn;
  vgcRealSetsState: UseVgcRealSetsCacheReturn;
  resolveSprite: (remoteUrl: string) => string;
  onChange: (updates: Partial<CalcPokemonState>) => void;
  /** This panel's stat boosts back to +0 (useCalcState's per-Pokémon boost reset). */
  onResetBoosts: () => void;
  /** Lifts this panel's usage-ranked move percentages (keyed by normalizeSlug(name)) up to CalcPage, which forwards them through CalcMovesRow into CalcMoveGrid - see hooks/useCalcPanelUsage.ts. */
  onMoveUsageChange?: (percentByName: Record<string, number>) => void;
}

const GENDER_CYCLE: Array<CalcPokemonState['gender']> = ['M', 'F', ''];

export default function CalcPokemonPanel({
  title,
  state,
  speciesOptions,
  itemOptions,
  abilityOptions,
  legalAbilityOptions,
  natureOptions,
  moveOptions,
  formes,
  speciesTypes,
  baseStats,
  boostedStats,
  natureEffect,
  teams,
  preferredTeamId,
  opponentRoster,
  onLoadOpponentEntry,
  savedPokemonState,
  gameDataState,
  databaseState,
  speciesRosterState,
  regulation,
  vgcPastesState,
  vgcRealSetsState,
  resolveSprite,
  onChange,
  onResetBoosts,
  onMoveUsageChange,
}: CalcPokemonPanelProps) {
  const [savedSetPickerSpecies, setSavedSetPickerSpecies] = useState<string | null>(null);
  const realSets = useCalcRealSetsLookup(regulation, vgcPastesState, vgcRealSetsState);
  const usageState = useCalcPanelUsage(
    {
      species: state.species,
      speciesOptions,
      natureOptions,
      abilityOptions,
      itemOptions,
      moveOptions,
    },
    gameDataState,
    onChange,
    onMoveUsageChange,
  );
  const applyMegaToggle = useCalcMegaToggle(formes.root, state.ability, onChange);
  const exportState = useCalcPanelExport(state, savedPokemonState, databaseState);

  // Only fires on a real dropdown-list click (see CalcAutocomplete.tsx's
  // onSelect), never while typing - species is already applied via onChange
  // either way; this decides whether to also offer a saved-set choice, and
  // starts the usage auto-fill the saved-set picker can still override.
  const handleSpeciesSelect = (species: string) => {
    onChange({ curHp: null });
    const sets = savedPokemonState.getSavedSetsForSpecies(species);
    if (sets.length > 0) setSavedSetPickerSpecies(species);
    usageState.autoFillFromUsage(species);
    realSets.lookup(species);
  };

  // Applies whatever the opponent entry reveals (species always,
  // ability/item/moves only once seen), then layers usage guesses on top for
  // only the fields still unknown - see useCalcPanelUsage's fillOpponentGaps.
  const handleLoadOpponent = (entry: OpponentPokemonEntry) => {
    onChange(opponentEntryToCalcUpdates(entry));
    onLoadOpponentEntry?.(entry.id);
    realSets.lookup(entry.species);
    usageState.fillOpponentGaps(entry.species, { ability: entry.ability, item: entry.item });
  };

  const handlePickSavedSet = (entry: SavedPokemonEntry) => {
    onChange(teamPokemonToCalcUpdates(entry.pokemon));
    setSavedSetPickerSpecies(null);
  };

  const closeSavedSetPicker = () => setSavedSetPickerSpecies(null);

  // Toggling Mega changes state.species without going through
  // handleSpeciesSelect/handleLoadOpponent, so the real-set lookup must be
  // re-triggered here too or the panel keeps the last forme's real sets.
  const handleMegaToggle = (species: string) => {
    applyMegaToggle(species);
    realSets.lookup(species);
  };

  const cycleGender = () => {
    const currentIndex = GENDER_CYCLE.indexOf(state.gender);
    const next = GENDER_CYCLE[(currentIndex + 1) % GENDER_CYCLE.length];
    onChange({ gender: next });
  };

  const megaGroup = formes.megaFormes.length > 0 ? [formes.megaBase, ...formes.megaFormes] : [];

  // Accepts a drag from either panel's own CalcTeamTray (or the other panel's -
  // dragging across sides is a deliberate way to quick-swap which Pokemon
  // loads into which slot, unlike a click which always targets its own tray).
  const handleDrop = (e: DragEvent) => {
    const raw = e.dataTransfer.getData(CALC_TEAM_POKEMON_DRAG_TYPE);
    if (!raw) return;
    e.preventDefault();
    try {
      const payload: CalcTeamPokemonDragPayload = JSON.parse(raw);
      const team = teams.find((t) => t.id === payload.teamId);
      const pokemon = team?.pokemon[payload.pokemonIndex];
      if (pokemon) onChange(teamPokemonToCalcUpdates(pokemon));
    } catch {
      // malformed/foreign drag payload - ignore
    }
  };

  return (
    <div
      className="w-full flex-1 bg-zinc-900/40 border border-zinc-800/80 rounded-xl p-3 flex flex-col gap-2"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes(CALC_TEAM_POKEMON_DRAG_TYPE)) e.preventDefault();
      }}
      onDrop={handleDrop}
    >
      <CalcPanelHeader
        title={title}
        hasSpecies={!!state.species}
        justCopied={exportState.justCopied}
        isSaving={exportState.isSaving}
        justSaved={exportState.justSaved}
        onCopyText={exportState.copyText}
        onSaveSet={exportState.startSave}
      />

      {/* opponentRoster is only ever passed to the Pokemon 2 panel (see this
          file's prop doc) - its presence means a Battle Log session has
          reserved this slot for the opponent, so CalcTeamTray steps aside
          entirely rather than offering a second, conflicting source. */}
      {!opponentRoster && (
        <CalcTeamTray
          teams={sortTeamsForCalc(teams, regulation)}
          preferredTeamId={preferredTeamId}
          currentSpecies={state.species}
          resolveSprite={resolveSprite}
          onLoadPokemon={(p) => onChange(teamPokemonToCalcUpdates(p))}
        />
      )}
      {opponentRoster && (
        <CalcOpponentTray
          opponentRoster={opponentRoster}
          currentSpecies={state.species}
          resolveSprite={resolveSprite}
          onLoadPokemon={handleLoadOpponent}
        />
      )}

      <CalcPokemonPanelFields
        state={state}
        speciesOptions={speciesOptions}
        itemOptions={itemOptions}
        abilityOptions={abilityOptions}
        legalAbilityOptions={legalAbilityOptions}
        sortedNatureOptions={usageState.sortedNatureOptions}
        formes={formes}
        megaGroup={megaGroup}
        speciesTypes={speciesTypes}
        baseStats={baseStats}
        boostedStats={boostedStats}
        natureEffect={natureEffect}
        usage={usageState.usage}
        itemPercentByName={usageState.itemPercentByName}
        abilityPercentByName={usageState.abilityPercentByName}
        naturePercentByName={usageState.naturePercentByName}
        savedSetPickerSpecies={savedSetPickerSpecies}
        savedPokemonState={savedPokemonState}
        gameDataState={gameDataState}
        speciesRosterState={speciesRosterState}
        resolveSprite={resolveSprite}
        regulation={regulation}
        vgcPastesState={vgcPastesState}
        realSets={realSets}
        onChange={onChange}
        onResetBoosts={onResetBoosts}
        onSpeciesSelect={handleSpeciesSelect}
        onPickSavedSet={handlePickSavedSet}
        onCloseSavedSetPicker={closeSavedSetPicker}
        onMegaToggle={handleMegaToggle}
        onCycleGender={cycleGender}
      />

      <AnimatePresence>
        {exportState.pendingSave && (
          <SaveToLibraryDialog
            pokemon={exportState.pendingSave}
            resolveSprite={resolveSprite}
            onSave={exportState.confirmSave}
            onClose={exportState.cancelSave}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
