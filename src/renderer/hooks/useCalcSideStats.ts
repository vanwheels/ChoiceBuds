/**
 * useCalcSideStats - one calc side's derived display stats (forme family,
 * nature arrows, base/boosted stats, effective Speed). useDamageCalc calls
 * it once per side. Internal to useDamageCalc.
 */

import { useMemo } from 'react';
import { toID } from '@smogon/calc';
import type { Generation, StatsTable } from '@smogon/calc/dist/data/interface';
import { getFormeFamily, type CalcSpeciesRef, type FormeFamily } from '../utils/calcFormes';
import { resolveCalcSpecies } from '../utils/championsStats';
import { validateSpeciesLegality, type RegulationId } from '../utils/pokemonRules';
import {
  getNatureStatEffect,
  computeBoostedStats,
  computeEffectiveSpeed,
  type NatureStatEffect,
  type CalcPokemonState,
  type CalcSideConditions,
  type CalcFieldState,
} from '../utils/damageCalcEngine';

export interface CalcSideStats {
  formes: FormeFamily;
  natureEffect: NatureStatEffect;
  baseStats: StatsTable | null;
  boostedStats: StatsTable | null;
  speed: number | null;
}

/** Derive `pokemon`'s display stats under the shared field and its own side's conditions. */
export function useCalcSideStats(
  gen: Generation,
  allSpecies: CalcSpeciesRef[],
  regulationId: RegulationId,
  pokemon: CalcPokemonState,
  weather: CalcFieldState['weather'],
  terrain: CalcFieldState['terrain'],
  side: CalcSideConditions,
): CalcSideStats {
  const formes = useMemo(
    () =>
      getFormeFamily(allSpecies, pokemon.species, (name) =>
        validateSpeciesLegality(name, regulationId),
      ),
    [allSpecies, pokemon.species, regulationId],
  );
  const natureEffect = useMemo(
    () => getNatureStatEffect(gen, pokemon.nature),
    [gen, pokemon.nature],
  );
  const speed = useMemo(
    () => computeEffectiveSpeed(gen, pokemon, weather, terrain, side),
    [gen, pokemon, weather, terrain, side],
  );
  const boostedStats = useMemo(
    () => computeBoostedStats(gen, pokemon, weather, terrain, side),
    [gen, pokemon, weather, terrain, side],
  );
  const baseStats = useMemo(
    () =>
      pokemon.species
        ? (gen.species.get(toID(resolveCalcSpecies(pokemon.species)))?.baseStats ?? null)
        : null,
    [gen, pokemon.species],
  );
  return { formes, natureEffect, baseStats, boostedStats, speed };
}
