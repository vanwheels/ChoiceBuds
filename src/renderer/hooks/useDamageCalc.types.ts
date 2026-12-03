/**
 * useDamageCalc's public contract, kept apart from the hook body. Re-exported
 * from useDamageCalc.ts, which is where the calc components import it from.
 */

import type { StatsTable, NatureName, TypeName } from '@smogon/calc/dist/data/interface';
import type { RegulationId } from '../utils/pokemonRules';
import type { FormeFamily } from '../utils/calcFormes';
import type { CalcLegalOptions } from './useCalcLegalOptions';
import type {
  NatureStatEffect,
  CalcMoveSlot,
  CalcPokemonState,
  CalcSideConditions,
  CalcFieldState,
  CalcMoveResultEntry,
} from '../utils/damageCalcEngine';

export interface SelectedResultRef {
  side: 'p1' | 'p2';
  index: number;
}

export interface UseDamageCalcReturn {
  regulationId: RegulationId;
  setRegulationId: (id: RegulationId) => void;
  pokemon1: CalcPokemonState;
  pokemon2: CalcPokemonState;
  setPokemon1: (updates: Partial<CalcPokemonState>) => void;
  setPokemon2: (updates: Partial<CalcPokemonState>) => void;
  setPokemon1Move: (index: number, updates: Partial<CalcMoveSlot>) => void;
  setPokemon2Move: (index: number, updates: Partial<CalcMoveSlot>) => void;
  field: CalcFieldState;
  setField: (updates: Partial<Pick<CalcFieldState, 'gameType' | 'weather' | 'terrain'>>) => void;
  setPokemon1Side: (updates: Partial<CalcSideConditions>) => void;
  setPokemon2Side: (updates: Partial<CalcSideConditions>) => void;
  /** Both Pokemon and the field back to defaults (game type and regulation kept); also clears the clicked result. */
  clearAll: () => void;
  /** Weather, terrain and both sides' conditions back to defaults; the Pokemon and game type are untouched. */
  resetField: () => void;
  /** That Pokemon's stat boosts back to +0; nothing else changes. */
  resetPokemon1Boosts: () => void;
  resetPokemon2Boosts: () => void;
  speciesOptions: string[];
  itemOptions: string[];
  /** Every item @smogon/calc knows, not just the Champions pool in `itemOptions`. */
  allItemOptions: string[];
  abilityOptions: string[];
  natureOptions: NatureName[];
  /** A move's calc type (e.g. "Fire"), or null if unknown - drives move-row type coloring. */
  getMoveType: (moveName: string) => string | null;
  /** Every calc move name - the pickers' unrestricted pool; the per-side lists below are the species-legal subset (or this same list while unresolved). */
  moveOptions: string[];
  pokemon1MoveOptions: string[];
  pokemon2MoveOptions: string[];
  /** Per-side species-legal moves/abilities (empty until the learnset resolves) - sort first in the pickers. */
  pokemon1Legal: CalcLegalOptions;
  pokemon2Legal: CalcLegalOptions;
  pokemon1Formes: FormeFamily;
  pokemon2Formes: FormeFamily;
  pokemon1BaseStats: StatsTable | null;
  pokemon2BaseStats: StatsTable | null;
  pokemon1BoostedStats: StatsTable | null;
  pokemon2BoostedStats: StatsTable | null;
  pokemon1NatureEffect: NatureStatEffect;
  pokemon2NatureEffect: NatureStatEffect;
  pokemon1Speed: number | null;
  pokemon2Speed: number | null;
  /** Each side's species typing, ignoring its type override - what the Type row shows and resets to. */
  pokemon1SpeciesTypes: TypeName[] | null;
  pokemon2SpeciesTypes: TypeName[] | null;
  p1Results: CalcMoveResultEntry[];
  p2Results: CalcMoveResultEntry[];
  selectedResult: SelectedResultRef | null;
  setSelectedResult: (ref: SelectedResultRef | null) => void;
  /** `selectedResult` once a move's been clicked, otherwise the faster side's
   * highest-damaging move (Calc Auto Damage-Roll Display) - what the move
   * grids/result panel should actually render as "selected", so a manual
   * click always wins over the auto pick without needing an effect to
   * reconcile the two. */
  effectiveSelectedResult: SelectedResultRef | null;
  selectedEntry: CalcMoveResultEntry | null;
}
