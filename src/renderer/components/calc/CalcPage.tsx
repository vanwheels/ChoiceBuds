/**
 * CalcPage.tsx - Champions Damage Calculator Tab
 * Layout matches the real calc.pokemonshowdown.com Champions mode: two
 * move grids (one per Pokémon) up top, a shared result detail panel below
 * them, then a 3-column row (Pokémon 1 | Field | Pokémon 2). Not yet wired
 * into the teams database - see useDamageCalc.ts.
 *
 * useDamageCalc (and its @smogon/calc import - the heaviest dependency in
 * the app) is instantiated here rather than in App.tsx specifically so that
 * this whole module stays behind App.tsx's React.lazy() boundary - a
 * Teams-only session never has to parse/load the calc engine.
 */

import { useState } from 'react';
import { useDamageCalc } from '../../hooks/useDamageCalc';
import { useOpponentEntryLink } from '../../hooks/useOpponentEntryLink';
import { useVgcPastesCache } from '../../hooks/useVgcPastesCache';
import { useVgcRealSetsCache } from '../../hooks/useVgcRealSetsCache';
import { useMegaSpritePrefetch } from '../../hooks/useMegaSprite';
import type { OpponentPokemonEntry } from '../../types/pokemon';
import type { UseGameDataReturn } from '../../hooks/useGameData';
import type { UseTeamsReturn } from '../../hooks/useTeams';
import type { UseDatabaseReturn } from '../../hooks/useDatabase';
import type { UseSavedPokemonReturn } from '../../hooks/useSavedPokemon';
import type { UseSpriteCacheReturn } from '../../hooks/useSpriteCache';
import type { UseSettingsReturn } from '../../hooks/useSettings';
import type { UseSpeciesRosterReturn } from '../../hooks/useSpeciesRoster';
import { getRegulationLabel, toRegulationId } from '../../utils/pokemonRules';
import { teamPokemonToCalcUpdates } from '../../utils/calcTeamImport';
import CalcPokemonPanel from './CalcPokemonPanel';
import CalcMovesRow from './CalcMovesRow';
import CalcFieldPanel from './CalcFieldPanel';
import CalcResultPanel from './CalcResultPanel';
import CalcBoxPanel from './CalcBoxPanel';
import CalcRegulationButtons from './CalcRegulationButtons';

interface CalcPageProps {
  gameDataState: UseGameDataReturn;
  teamsState: UseTeamsReturn;
  databaseState: UseDatabaseReturn;
  savedPokemonState: UseSavedPokemonReturn;
  spriteCacheState: UseSpriteCacheReturn;
  settingsState: UseSettingsReturn;
  /** Shared single instance (App.tsx's own, not a new one) - lets each CalcPokemonPanel resolve a live sprite preview for `state.species` on the fly, since Calc's own species strings (sourced from @smogon/calc's bundled dex, see useDamageCalc.ts) carry no national dex id of their own (see utils/calcSpriteResolve.ts). */
  speciesRosterState: UseSpeciesRosterReturn;
  /** The currently open Battle Log session's live opponent roster, if any (Regular Calc Battle Log Integration Leg 3, see App.tsx's battleLogSession doc) - passed only to the Pokemon 2 panel below, which is reserved for the opponent during a Battle Log session (Leg 4 - see this file's render for why Pokemon 1 never receives it). Undefined outside that flow (e.g. the plain floating launcher opened with no Battle Log session active). */
  battleLogOpponentRoster?: OpponentPokemonEntry[];
  /** Merges a write back into a specific opponent-roster entry by id (Regular Calc Battle Log Integration Leg 2/3) - useOpponentEntryLink calls this whenever pokemon2's moves/ability/item change, but only once the Pokemon 2 panel has actually loaded an opponent entry via its tray (see hooks/useOpponentEntryLink.ts). Undefined outside a Battle Log session, same as battleLogOpponentRoster. */
  onUpdateOpponentEntry?: (entryId: string, updates: Partial<OpponentPokemonEntry>) => void;
  /** The currently open Battle Log session's own team id, if any (Regular Calc Battle Log Integration Leg 4) - passed only to the Pokemon 1 panel below as its preferred "Load from Team" default, since Pokemon 1 is reserved for the player's own side during a Battle Log session. Undefined outside that flow, same as battleLogOpponentRoster. */
  battleLogPlayerTeamId?: string;
  /** Element in the host's header row (CalcPopup's, beside the close X) that the regulation buttons portal into; the regulation state lives here, so the buttons can't simply be rendered by the host. Buttons are omitted until it mounts. */
  regulationSlot?: HTMLElement | null;
}

export default function CalcPage({
  gameDataState,
  teamsState,
  databaseState,
  savedPokemonState,
  spriteCacheState,
  settingsState,
  speciesRosterState,
  battleLogOpponentRoster,
  onUpdateOpponentEntry,
  battleLogPlayerTeamId,
  regulationSlot,
}: CalcPageProps) {
  // Warms hooks/useMegaSprite.ts's shared module-level cache for every
  // Champions-legal Mega form - same mounted-once pattern TeamCard.tsx/
  // TypeMatchupPage.tsx already use, needed here so each panel's own
  // species sprite preview (utils/calcSpriteResolve.ts) can resolve a Mega
  // forme's sprite without a per-panel fetch.
  useMegaSpritePrefetch();
  // Computed inside each side's CalcPokemonPanel (that's where the fetched
  // ChampionsUsageEntry lives) and lifted up here purely to reach the move
  // grids in CalcMovesRow, a sibling of CalcPokemonPanel rather than its
  // child - see hooks/useCalcPanelUsage.ts's header comment.
  const [pokemon1MovePercentByName, setPokemon1MovePercentByName] = useState<
    Record<string, number>
  >({});
  const [pokemon2MovePercentByName, setPokemon2MovePercentByName] = useState<
    Record<string, number>
  >({});
  const calcState = useDamageCalc(
    gameDataState,
    toRegulationId(settingsState.settings.defaultRegulation),
  );
  // Mounted once here (not per-panel) and threaded down to both
  // CalcPokemonPanel instances as a shared instance, matching how
  // gameDataState/databaseState are already threaded in from App.tsx -
  // VGCPastes Per-Species Real-Set Extraction: Calc Panel Real Sets UI, see
  // CalcPokemonPanel.tsx's header comment for why a per-panel instance would
  // race on its own persisted-cache writes instead.
  const vgcPastesState = useVgcPastesCache();
  const vgcRealSetsState = useVgcRealSetsCache();
  const {
    regulationId,
    setRegulationId,
    pokemon1,
    pokemon2,
    setPokemon1,
    setPokemon2,
    field,
    setField,
    setPokemon1Side,
    setPokemon2Side,
    clearAll,
    resetField,
    resetPokemon1Boosts,
    resetPokemon2Boosts,
    speciesOptions,
    pokemon1MoveOptions,
    pokemon2MoveOptions,
    pokemon1Legal,
    pokemon2Legal,
    itemOptions,
    abilityOptions,
    natureOptions,
    pokemon1Formes,
    pokemon2Formes,
    pokemon1BaseStats,
    pokemon2BaseStats,
    pokemon1SpeciesTypes,
    pokemon2SpeciesTypes,
    pokemon1BoostedStats,
    pokemon2BoostedStats,
    pokemon1NatureEffect,
    pokemon2NatureEffect,
    pokemon1Speed,
    pokemon2Speed,
    selectedEntry,
  } = calcState;

  const { setLinkedEntryId } = useOpponentEntryLink(
    onUpdateOpponentEntry,
    pokemon2.moves,
    pokemon2.ability,
    pokemon2.item,
  );

  return (
    <div className="flex flex-col gap-2">
      <CalcRegulationButtons
        slot={regulationSlot}
        regulationId={regulationId}
        onSelect={setRegulationId}
      />

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            // Unlink first: a blanked Pokemon 2 would otherwise be written back
            // into the linked Battle Log opponent entry as cleared fields.
            setLinkedEntryId(null);
            clearAll();
          }}
          title="Reset both Pokémon and the field (regulation and game type kept)"
          className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide rounded bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-100 transition-colors cursor-pointer"
        >
          Clear All
        </button>
      </div>

      <CalcMovesRow
        calcState={calcState}
        gameDataState={gameDataState}
        roster={speciesRosterState.roster}
        resolveSprite={spriteCacheState.resolveSprite}
        pokemon1MovePercentByName={pokemon1MovePercentByName}
        pokemon2MovePercentByName={pokemon2MovePercentByName}
      />

      <CalcResultPanel entry={selectedEntry} />

      <div className="flex flex-wrap gap-3">
        <div className="flex-1 min-w-[280px] flex flex-col gap-3">
          <CalcPokemonPanel
            title="Pokémon 1"
            state={pokemon1}
            speciesOptions={speciesOptions}
            itemOptions={itemOptions}
            abilityOptions={abilityOptions}
            legalAbilityOptions={pokemon1Legal.abilities}
            natureOptions={natureOptions}
            moveOptions={pokemon1MoveOptions}
            formes={pokemon1Formes}
            speciesTypes={pokemon1SpeciesTypes}
            baseStats={pokemon1BaseStats}
            boostedStats={pokemon1BoostedStats}
            natureEffect={pokemon1NatureEffect}
            teams={teamsState.teams}
            preferredTeamId={battleLogPlayerTeamId}
            savedPokemonState={savedPokemonState}
            gameDataState={gameDataState}
            databaseState={databaseState}
            speciesRosterState={speciesRosterState}
            regulation={getRegulationLabel(regulationId)}
            vgcPastesState={vgcPastesState}
            vgcRealSetsState={vgcRealSetsState}
            resolveSprite={spriteCacheState.resolveSprite}
            onChange={setPokemon1}
            onResetBoosts={resetPokemon1Boosts}
            onMoveUsageChange={setPokemon1MovePercentByName}
          />
          <CalcBoxPanel
            title="Pokémon 1 Box"
            entries={savedPokemonState.savedPokemon}
            currentSpecies={pokemon1.species}
            resolveSprite={spriteCacheState.resolveSprite}
            onLoadEntry={(entry) => setPokemon1(teamPokemonToCalcUpdates(entry.pokemon))}
          />
        </div>
        <CalcFieldPanel
          field={field}
          onChangeField={setField}
          onChangePokemon1Side={setPokemon1Side}
          onChangePokemon2Side={setPokemon2Side}
          pokemon1Ability={pokemon1.ability}
          pokemon2Ability={pokemon2.ability}
          pokemon1Speed={pokemon1Speed}
          pokemon2Speed={pokemon2Speed}
          onReset={resetField}
        />
        <div className="flex-1 min-w-[280px] flex flex-col gap-3">
          <CalcPokemonPanel
            title="Pokémon 2"
            state={pokemon2}
            speciesOptions={speciesOptions}
            itemOptions={itemOptions}
            abilityOptions={abilityOptions}
            legalAbilityOptions={pokemon2Legal.abilities}
            natureOptions={natureOptions}
            moveOptions={pokemon2MoveOptions}
            formes={pokemon2Formes}
            speciesTypes={pokemon2SpeciesTypes}
            baseStats={pokemon2BaseStats}
            boostedStats={pokemon2BoostedStats}
            natureEffect={pokemon2NatureEffect}
            teams={teamsState.teams}
            opponentRoster={battleLogOpponentRoster}
            onLoadOpponentEntry={setLinkedEntryId}
            savedPokemonState={savedPokemonState}
            gameDataState={gameDataState}
            databaseState={databaseState}
            speciesRosterState={speciesRosterState}
            regulation={getRegulationLabel(regulationId)}
            vgcPastesState={vgcPastesState}
            vgcRealSetsState={vgcRealSetsState}
            resolveSprite={spriteCacheState.resolveSprite}
            onChange={setPokemon2}
            onResetBoosts={resetPokemon2Boosts}
            onMoveUsageChange={setPokemon2MovePercentByName}
          />
          <CalcBoxPanel
            title="Pokémon 2 Box"
            entries={savedPokemonState.savedPokemon}
            currentSpecies={pokemon2.species}
            resolveSprite={spriteCacheState.resolveSprite}
            onLoadEntry={(entry) => {
              // A Box set replaces whatever opponent entry Pokemon 2 was linked to;
              // leaving the link would write this set's moves/ability/item back
              // into that opponent's Battle Log roster entry.
              setLinkedEntryId(null);
              setPokemon2(teamPokemonToCalcUpdates(entry.pokemon));
            }}
          />
        </div>
      </div>

      <p className="text-center text-[10px] text-zinc-600">Powered by @smogon/calc</p>
    </div>
  );
}
