/**
 * useDamageCalc Hook - Champions Damage Calculator Scratchpad State
 * Owns two Pokémon (each with its own 4-move set), shared field conditions
 * (each Pokémon has its own side), and a regulation toggle - and derives
 * @smogon/calc Results for both directions (P1's moves vs P2, P2's moves vs
 * P1) on every change. Purely in-memory (matches useGameData's
 * non-persisted pattern) - saving a calc setup into a team is a later
 * milestone, not handled here.
 *
 * Species/move/item/ability names are sourced from @smogon/calc's own
 * bundled Gen 9 data (not PokeAPI/useSpeciesRoster/useGameData) because
 * calculate() matches these strings against its own internal data layer -
 * feeding it PokeAPI-sourced names risks naming mismatches (aliases,
 * hyphenation). The species list is filtered down to what's legal for the
 * selected regulation via validateSpeciesLegality (utils/pokemonRules.ts) -
 * the same Reg M-A/M-B allowlists the Teams tab uses. Items/abilities/moves
 * are left unfiltered: per that file's own sourcing notes, the regulation
 * pages list no item/move bans, species legality is the only real
 * restriction. Like the real Showdown calculator, this is otherwise a
 * free-form sandbox - nothing here validates a moveset against a species.
 *
 * The actual calc engine (state factories, boost/stat-multiplier math,
 * buildPokemon/computeSideResults) lives in utils/damageCalcEngine.ts, kept
 * pure and React-free so it's independently unit-testable; the option lists
 * live in useCalcOptions.ts and each side's derived stats in
 * useCalcSideStats.ts - this file only owns the state and re-exports the engine's types/constants so existing
 * `from '../../hooks/useDamageCalc'` imports across the calc components
 * keep working unchanged.
 */

import { useMemo, useState } from 'react';
import { ALL_REGULATION_IDS, type RegulationId } from '../utils/pokemonRules';
import { resolveAutoField } from '../utils/calcAutoField';
import { useCalcLegalOptions } from './useCalcLegalOptions';
import { useCalcOptions } from './useCalcOptions';
import { useCalcSideStats } from './useCalcSideStats';
import { getMegaAbility } from '../config/megaAbilities';
import type { UseGameDataReturn } from './useGameData';
import type { SelectedResultRef, UseDamageCalcReturn } from './useDamageCalc.types';
import {
  defaultPokemonState,
  defaultFieldState,
  computeEffectiveSpeed,
  computeSideResults,
  type CalcMoveSlot,
  type CalcPokemonState,
  type CalcSideConditions,
  type CalcFieldState,
} from '../utils/damageCalcEngine';

export {
  WEATHER_OPTIONS,
  TERRAIN_OPTIONS,
  STATUS_OPTIONS,
  STATUS_LABELS,
  GENDER_OPTIONS,
} from '../utils/damageCalcEngine';
export type {
  NatureStatEffect,
  CalcMoveSlot,
  CalcPokemonState,
  CalcSideConditions,
  CalcFieldState,
  CalcMoveResultEntry,
} from '../utils/damageCalcEngine';

export type { SelectedResultRef, UseDamageCalcReturn } from './useDamageCalc.types';

export function useDamageCalc(
  gameDataState: UseGameDataReturn,
  defaultRegulation: RegulationId,
): UseDamageCalcReturn {
  const [regulationId, setRegulationId] = useState<RegulationId>(defaultRegulation);
  const [pokemon1, setPokemon1State] = useState<CalcPokemonState>(defaultPokemonState);
  const [pokemon2, setPokemon2State] = useState<CalcPokemonState>(defaultPokemonState);
  const [field, setFieldState] = useState<CalcFieldState>(defaultFieldState);
  const [selectedResult, setSelectedResult] = useState<SelectedResultRef | null>(null);

  const options = useCalcOptions(regulationId);
  const { gen, allSpecies, moveOptions, abilityOptions } = options;

  const p1Stats = useCalcSideStats(
    gen,
    allSpecies,
    regulationId,
    pokemon1,
    field.weather,
    field.terrain,
    field.pokemon1Side,
  );
  const p2Stats = useCalcSideStats(
    gen,
    allSpecies,
    regulationId,
    pokemon2,
    field.weather,
    field.terrain,
    field.pokemon2Side,
  );
  const pokemon1Speed = p1Stats.speed;
  const pokemon2Speed = p2Stats.speed;

  const { getEnrichedSpeciesOptions } = gameDataState;
  const pokemon1Legal = useCalcLegalOptions(
    pokemon1.species,
    pokemon1.gender,
    getEnrichedSpeciesOptions,
    regulationId,
    moveOptions,
    abilityOptions,
  );
  const pokemon2Legal = useCalcLegalOptions(
    pokemon2.species,
    pokemon2.gender,
    getEnrichedSpeciesOptions,
    regulationId,
    moveOptions,
    abilityOptions,
  );

  const pokemon1MoveOptions = pokemon1Legal.moves.length > 0 ? pokemon1Legal.moves : moveOptions;
  const pokemon2MoveOptions = pokemon2Legal.moves.length > 0 ? pokemon2Legal.moves : moveOptions;

  // A species/ability change re-applies the entering Pokemon's weather/terrain
  // (Calc Page Rework: Auto Weather & Terrain) as a one-shot write, so a later
  // manual chip click simply overrides it. Other edits never touch the field.
  const applyAutoField = (
    side: 'p1' | 'p2',
    prev: CalcPokemonState,
    updates: Partial<CalcPokemonState>,
  ) => {
    const next = { ...prev, ...updates };
    if (next.species === prev.species && next.ability === prev.ability) return;
    const [p1, p2] = side === 'p1' ? [next, pokemon2] : [pokemon1, next];
    const abilityOf = (p: CalcPokemonState) =>
      p.ability || getMegaAbility(p.species.toLowerCase()) || '';
    const fieldUpdates = resolveAutoField({
      changedSide: side,
      p1Ability: abilityOf(p1),
      p2Ability: abilityOf(p2),
      p1Speed: computeEffectiveSpeed(gen, p1, '', '', field.pokemon1Side),
      p2Speed: computeEffectiveSpeed(gen, p2, '', '', field.pokemon2Side),
      gameType: field.gameType,
    });
    if (Object.keys(fieldUpdates).length > 0) setFieldState((f) => ({ ...f, ...fieldUpdates }));
  };

  const setPokemon1 = (updates: Partial<CalcPokemonState>) => {
    applyAutoField('p1', pokemon1, updates);
    setPokemon1State((prev) => ({ ...prev, ...updates }));
  };
  const setPokemon2 = (updates: Partial<CalcPokemonState>) => {
    applyAutoField('p2', pokemon2, updates);
    setPokemon2State((prev) => ({ ...prev, ...updates }));
  };

  const setMoveAt = (side: 'p1' | 'p2', index: number, updates: Partial<CalcMoveSlot>) => {
    const setter = side === 'p1' ? setPokemon1State : setPokemon2State;
    setter((prev) => ({
      ...prev,
      moves: prev.moves.map((slot, i) => (i === index ? { ...slot, ...updates } : slot)),
    }));
  };
  const setPokemon1Move = (index: number, updates: Partial<CalcMoveSlot>) =>
    setMoveAt('p1', index, updates);
  const setPokemon2Move = (index: number, updates: Partial<CalcMoveSlot>) =>
    setMoveAt('p2', index, updates);

  const setField = (updates: Partial<Pick<CalcFieldState, 'gameType' | 'weather' | 'terrain'>>) =>
    setFieldState((prev) => ({ ...prev, ...updates }));
  const setPokemon1Side = (updates: Partial<CalcSideConditions>) =>
    setFieldState((prev) => ({ ...prev, pokemon1Side: { ...prev.pokemon1Side, ...updates } }));
  const setPokemon2Side = (updates: Partial<CalcSideConditions>) =>
    setFieldState((prev) => ({ ...prev, pokemon2Side: { ...prev.pokemon2Side, ...updates } }));

  const p1Results = useMemo(
    () =>
      computeSideResults(
        gen,
        pokemon1,
        pokemon2,
        field.pokemon1Side,
        field.pokemon2Side,
        field.gameType,
        field.weather,
        field.terrain,
        regulationId,
      ),
    [gen, pokemon1, pokemon2, field, regulationId],
  );
  const p2Results = useMemo(
    () =>
      computeSideResults(
        gen,
        pokemon2,
        pokemon1,
        field.pokemon2Side,
        field.pokemon1Side,
        field.gameType,
        field.weather,
        field.terrain,
        regulationId,
      ),
    [gen, pokemon1, pokemon2, field, regulationId],
  );

  // Default pick once both Pokemon are set up and neither move grid has been
  // clicked yet - the faster side's highest-average-damage move (average of
  // its range, matching the scalar the move grid itself already sorts
  // on-screen by). A speed tie favors p1; real Showdown ties resolve
  // randomly, so there's no single "correct" side to prefer here.
  const defaultBestResult = useMemo<SelectedResultRef | null>(() => {
    if (!pokemon1.species || !pokemon2.species) return null;
    if (pokemon1Speed === null || pokemon2Speed === null) return null;
    const side: 'p1' | 'p2' = pokemon1Speed >= pokemon2Speed ? 'p1' : 'p2';
    const results = side === 'p1' ? p1Results : p2Results;
    let bestIndex: number | null = null;
    let bestAvgDamage = -Infinity;
    results.forEach((entry, index) => {
      if (!entry.range || entry.errorMessage) return;
      const avgDamage = (entry.range[0] + entry.range[1]) / 2;
      if (avgDamage > bestAvgDamage) {
        bestAvgDamage = avgDamage;
        bestIndex = index;
      }
    });
    return bestIndex === null ? null : { side, index: bestIndex };
  }, [pokemon1.species, pokemon2.species, pokemon1Speed, pokemon2Speed, p1Results, p2Results]);

  const effectiveSelectedResult = selectedResult ?? defaultBestResult;

  const selectedEntry = useMemo(() => {
    if (!effectiveSelectedResult) return null;
    const list = effectiveSelectedResult.side === 'p1' ? p1Results : p2Results;
    return list[effectiveSelectedResult.index] ?? null;
  }, [effectiveSelectedResult, p1Results, p2Results]);

  return {
    regulationId,
    setRegulationId,
    pokemon1,
    pokemon2,
    setPokemon1,
    setPokemon2,
    setPokemon1Move,
    setPokemon2Move,
    field,
    setField,
    setPokemon1Side,
    setPokemon2Side,
    speciesOptions: options.speciesOptions,
    itemOptions: options.itemOptions,
    allItemOptions: options.allItemOptions,
    abilityOptions,
    natureOptions: options.natureOptions,
    getMoveType: options.getMoveType,
    moveOptions,
    pokemon1MoveOptions,
    pokemon2MoveOptions,
    pokemon1Legal,
    pokemon2Legal,
    pokemon1Formes: p1Stats.formes,
    pokemon2Formes: p2Stats.formes,
    pokemon1BaseStats: p1Stats.baseStats,
    pokemon2BaseStats: p2Stats.baseStats,
    pokemon1BoostedStats: p1Stats.boostedStats,
    pokemon2BoostedStats: p2Stats.boostedStats,
    pokemon1NatureEffect: p1Stats.natureEffect,
    pokemon2NatureEffect: p2Stats.natureEffect,
    pokemon1Speed,
    pokemon2Speed,
    p1Results,
    p2Results,
    selectedResult,
    setSelectedResult,
    effectiveSelectedResult,
    selectedEntry,
  };
}

export { ALL_REGULATION_IDS };
export type { RegulationId };
