/**
 * useCalcSideStats - one calc side's derived display stats (forme family,
 * nature arrows, base/boosted stats, effective Speed, species typing). useDamageCalc calls
 * it once per side. Internal to useDamageCalc.
 */

import { useMemo } from 'react';
import { toID } from '@smogon/calc';
import type { Generation, StatsTable, TypeName } from '@smogon/calc/dist/data/interface';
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
  /** The species' own typing, ignoring any type override; null with no/unknown species. */
  speciesTypes: TypeName[] | null;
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
  const species = useMemo(
    () =>
      pokemon.species ? gen.species.get(toID(resolveCalcSpecies(pokemon.species))) : undefined,
    [gen, pokemon.species],
  );
  const baseStats = species?.baseStats ?? null;
  const speciesTypes = useMemo(() => (species ? [...species.types] : null), [species]);
  return { formes, natureEffect, baseStats, boostedStats, speed, speciesTypes };
}
