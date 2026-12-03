/**
 * useCalcOptions - the damage calc's picker option lists, all sourced from
 * @smogon/calc's own bundled Gen 9 data (see useDamageCalc.ts's header for
 * why not PokeAPI). Internal to useDamageCalc.
 */

import { useCallback, useMemo } from 'react';
import { Generations } from '@smogon/calc';
import type { Generation, NatureName } from '@smogon/calc/dist/data/interface';
import { validateSpeciesLegality, getLegalItems, type RegulationId } from '../utils/pokemonRules';
import { getCalcMoveType } from '../utils/damageCalcEngine';
import type { CalcSpeciesRef } from '../utils/calcFormes';

const GEN_NUM = 9;

export interface CalcOptions {
  gen: Generation;
  /** Every calc species with its base species - feeds getFormeFamily. */
  allSpecies: CalcSpeciesRef[];
  speciesOptions: string[];
  moveOptions: string[];
  itemOptions: string[];
  allItemOptions: string[];
  abilityOptions: string[];
  natureOptions: NatureName[];
  getMoveType: (moveName: string) => string | null;
}

/** Build the calc's option lists for `regulationId`. */
export function useCalcOptions(regulationId: RegulationId): CalcOptions {
  const gen = useMemo(() => Generations.get(GEN_NUM), []);
  const allSpecies = useMemo(
    () => [...gen.species].map((s) => ({ name: s.name, baseSpecies: s.baseSpecies })),
    [gen],
  );

  const speciesOptions = useMemo(
    () =>
      [...gen.species]
        .map((s) => s.name)
        .filter((name) => validateSpeciesLegality(name, regulationId))
        .sort(),
    [gen, regulationId],
  );
  const moveOptions = useMemo(() => [...gen.moves].map((m) => m.name).sort(), [gen]);
  // The selected regulation's Champions pool; names are @smogon/calc's own
  // spelling (asserted in useDamageCalc.options.test.ts) so a pick always resolves.
  const itemOptions = useMemo(() => [...getLegalItems(regulationId)].sort(), [regulationId]);
  // Full mainline list, kept for the later "All" section (Calc Item Picker Leg 5).
  const allItemOptions = useMemo(() => [...gen.items].map((i) => i.name).sort(), [gen]);
  const abilityOptions = useMemo(() => [...gen.abilities].map((a) => a.name).sort(), [gen]);
  const getMoveType = useCallback(
    (moveName: string) => getCalcMoveType(gen, moveName, regulationId),
    [gen, regulationId],
  );
  const natureOptions = useMemo(
    () => [...gen.natures].map((n) => n.name).sort() as NatureName[],
    [gen],
  );

  return {
    gen,
    allSpecies,
    speciesOptions,
    moveOptions,
    itemOptions,
    allItemOptions,
    abilityOptions,
    natureOptions,
    getMoveType,
  };
}
