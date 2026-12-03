/**
 * Calc section resets. Rule under test: each reset clears only its own
 * section - Clear All both Pokemon and the field, Field reset only weather/
 * terrain/side conditions, a boost reset only that Pokemon's boosts. The game
 * type and regulation are format choices and survive every reset. A type
 * override belongs to the Pokemon, so only Clear All drops it.
 */

import { describe, it, expect } from 'vitest';
import { act } from '@testing-library/react';
import { setup, ZERO_STATS } from './useDamageCalcTestHelpers';
import { defaultFieldState, defaultPokemonState } from '../utils/damageCalcEngine';

const BOOSTS = { hp: 0, atk: 2, def: -1, spa: 0, spd: 0, spe: 1 };

/** Puts every section into a non-default state so a reset that over-reaches shows up. */
function dirty(result: ReturnType<typeof setup>['result']) {
  act(() => result.current.setRegulationId('REG-MA'));
  act(() =>
    result.current.setPokemon1({
      species: 'Houndoom-Mega',
      item: 'Charcoal',
      boosts: BOOSTS,
      typeOverride: ['Water'],
    }),
  );
  act(() => result.current.setPokemon2({ species: 'Garchomp', boosts: { ...BOOSTS, spe: -2 } }));
  act(() => result.current.setPokemon1Move(0, { name: 'Flamethrower' }));
  act(() => result.current.setField({ gameType: 'Singles', weather: 'Rain', terrain: 'Grassy' }));
  act(() => result.current.setPokemon1Side({ isFlashFire: true, isReflect: true }));
  act(() => result.current.setPokemon2Side({ isTailwind: true, spikes: 2 }));
  act(() => result.current.setSelectedResult({ side: 'p1', index: 0 }));
}

describe('useDamageCalc resets', () => {
  it('Clear All blanks both Pokemon and the field, keeping game type and regulation', () => {
    const { result } = setup();
    dirty(result);
    act(() => result.current.clearAll());

    expect(result.current.pokemon1).toEqual(defaultPokemonState());
    expect(result.current.pokemon2).toEqual(defaultPokemonState());
    expect(result.current.field).toEqual({ ...defaultFieldState(), gameType: 'Singles' });
    expect(result.current.regulationId).toBe('REG-MA');
    expect(result.current.selectedResult).toBe(null);
  });

  it('Field reset clears weather, terrain and both sides only', () => {
    const { result } = setup();
    dirty(result);
    const { pokemon1, pokemon2 } = result.current;
    act(() => result.current.resetField());

    expect(result.current.field).toEqual({ ...defaultFieldState(), gameType: 'Singles' });
    expect(result.current.field.pokemon1Side.isFlashFire).toBe(false);
    expect(result.current.pokemon1).toEqual(pokemon1);
    expect(result.current.pokemon2).toEqual(pokemon2);
    expect(result.current.selectedResult).toEqual({ side: 'p1', index: 0 });
  });

  it("a boost reset zeroes only that Pokemon's boosts", () => {
    const { result } = setup();
    dirty(result);
    const { pokemon1, pokemon2, field } = result.current;
    act(() => result.current.resetPokemon1Boosts());

    expect(result.current.pokemon1).toEqual({ ...pokemon1, boosts: ZERO_STATS });
    expect(result.current.pokemon2).toEqual(pokemon2);
    expect(result.current.field).toEqual(field);

    act(() => result.current.resetPokemon2Boosts());
    expect(result.current.pokemon2).toEqual({ ...pokemon2, boosts: ZERO_STATS });
    expect(result.current.pokemon1.boosts).toEqual(ZERO_STATS);
  });
});
