/**
 * useCalcState - the Damage Calculator's editable state: both Pokemon, the
 * shared field (with each Pokemon's own side), and their merge setters.
 * Split from useDamageCalc.ts so that hook only derives stats/results/
 * selection from this state; state-shaping actions (e.g. section resets)
 * belong here.
 */

import { useState } from 'react';
import type { Generation } from '@smogon/calc/dist/data/interface';
import { resolveAutoField } from '../utils/calcAutoField';
import { getMegaAbility } from '../config/megaAbilities';
import {
  defaultPokemonState,
  defaultFieldState,
  computeEffectiveSpeed,
  type CalcMoveSlot,
  type CalcPokemonState,
  type CalcSideConditions,
  type CalcFieldState,
} from '../utils/damageCalcEngine';
import type { UseDamageCalcReturn } from './useDamageCalc.types';

/** The slice of {@link UseDamageCalcReturn} that useCalcState owns. */
export type UseCalcStateReturn = Pick<
  UseDamageCalcReturn,
  | 'pokemon1'
  | 'pokemon2'
  | 'setPokemon1'
  | 'setPokemon2'
  | 'setPokemon1Move'
  | 'setPokemon2Move'
  | 'field'
  | 'setField'
  | 'setPokemon1Side'
  | 'setPokemon2Side'
  | 'clearAll'
  | 'resetField'
  | 'resetPokemon1Boosts'
  | 'resetPokemon2Boosts'
>;

/**
 * Owns both Pokemon and the field. `gen` is needed only to resolve speed
 * order for the auto weather/terrain write on a species/ability change.
 */
export function useCalcState(gen: Generation): UseCalcStateReturn {
  const [pokemon1, setPokemon1State] = useState<CalcPokemonState>(defaultPokemonState);
  const [pokemon2, setPokemon2State] = useState<CalcPokemonState>(defaultPokemonState);
  const [field, setFieldState] = useState<CalcFieldState>(defaultFieldState);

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

  // A species change replaces the typing (Mega Evolution, a forme change), so
  // it drops a type override unless the same update sets one. Every load path
  // (Team, Box, trays, real sets, drag-drop) comes through these setters.
  const mergePokemon = (
    prev: CalcPokemonState,
    updates: Partial<CalcPokemonState>,
  ): CalcPokemonState => {
    const next = { ...prev, ...updates };
    if (next.species !== prev.species && !('typeOverride' in updates)) next.typeOverride = null;
    return next;
  };
  const setPokemon1 = (updates: Partial<CalcPokemonState>) => {
    applyAutoField('p1', pokemon1, updates);
    setPokemon1State((prev) => mergePokemon(prev, updates));
  };
  const setPokemon2 = (updates: Partial<CalcPokemonState>) => {
    applyAutoField('p2', pokemon2, updates);
    setPokemon2State((prev) => mergePokemon(prev, updates));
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

  // Resets keep the game type: it's a format choice like the regulation,
  // not a battle condition, so clearing the board shouldn't flip Singles back.
  const blankField = (prev: CalcFieldState): CalcFieldState => ({
    ...defaultFieldState(),
    gameType: prev.gameType,
  });
  const clearAll = () => {
    setPokemon1State(defaultPokemonState());
    setPokemon2State(defaultPokemonState());
    setFieldState(blankField);
  };
  const resetField = () => setFieldState(blankField);
  const resetPokemon1Boosts = () =>
    setPokemon1State((prev) => ({ ...prev, boosts: defaultPokemonState().boosts }));
  const resetPokemon2Boosts = () =>
    setPokemon2State((prev) => ({ ...prev, boosts: defaultPokemonState().boosts }));

  return {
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
    clearAll,
    resetField,
    resetPokemon1Boosts,
    resetPokemon2Boosts,
  };
}
