import { describe, it, expect } from 'vitest';
import { act } from '@testing-library/react';
import { setup, ZERO_STATS } from './useDamageCalcTestHelpers';

describe('useDamageCalc auto weather/terrain', () => {
  it('sets weather when a species/ability change brings in a setter', () => {
    const { result } = setup();
    act(() => result.current.setPokemon1({ species: 'Torkoal', ability: 'Drought' }));
    expect(result.current.field.weather).toBe('Sun');
  });

  it('lets a manual chip click override it, and leaves it alone on unrelated edits', () => {
    const { result } = setup();
    act(() => result.current.setPokemon1({ species: 'Torkoal', ability: 'Drought' }));
    act(() => result.current.setField({ weather: 'Rain' }));
    act(() => result.current.setPokemon1({ item: 'Charcoal' }));
    expect(result.current.field.weather).toBe('Rain');
  });

  it('applies a Mega-granted setter when only the species changes', () => {
    const { result } = setup();
    act(() => result.current.setPokemon2({ species: 'Tyranitar-Mega' }));
    expect(result.current.field.weather).toBe('Sand');
  });
});

describe('useDamageCalc state and setters', () => {
  it('initializes both Pokemon/field slots to their defaults, keyed off the given default regulation', () => {
    const { result } = setup({}, 'REG-MA');

    expect(result.current.regulationId).toBe('REG-MA');
    expect(result.current.pokemon1).toEqual({
      species: '',
      gender: '',
      level: 50,
      item: '',
      ability: '',
      nature: 'Hardy',
      status: '',
      sps: ZERO_STATS,
      boosts: ZERO_STATS,
      curHp: null,
      typeOverride: null,
      moves: [
        { name: '', isCrit: false },
        { name: '', isCrit: false },
        { name: '', isCrit: false },
        { name: '', isCrit: false },
      ],
    });
    expect(result.current.pokemon2).toEqual(result.current.pokemon1);
    expect(result.current.field.gameType).toBe('Doubles');
    expect(result.current.field.weather).toBe('');
    expect(result.current.field.terrain).toBe('');
    expect(result.current.field.pokemon1Side.spikes).toBe(0);
    expect(result.current.field.pokemon1Side.isReflect).toBe(false);
    expect(result.current.selectedResult).toBe(null);
    expect(result.current.selectedEntry).toBe(null);
  });

  it('setPokemon1/setPokemon2 merge a partial update without disturbing other fields', () => {
    const { result } = setup();

    act(() => result.current.setPokemon1({ species: 'Gengar', level: 100 }));

    expect(result.current.pokemon1.species).toBe('Gengar');
    expect(result.current.pokemon1.level).toBe(100);
    expect(result.current.pokemon1.nature).toBe('Hardy');
    expect(result.current.pokemon2.species).toBe('');
  });

  it('setPokemon1Move/setPokemon2Move update only the targeted slot', () => {
    const { result } = setup();

    act(() => result.current.setPokemon1Move(1, { name: 'Shadow Ball', isCrit: true }));

    expect(result.current.pokemon1.moves[0]).toEqual({ name: '', isCrit: false });
    expect(result.current.pokemon1.moves[1]).toEqual({ name: 'Shadow Ball', isCrit: true });
    expect(result.current.pokemon1.moves[2]).toEqual({ name: '', isCrit: false });
    expect(result.current.pokemon2.moves[1]).toEqual({ name: '', isCrit: false });
  });

  it('setField merges gameType/weather/terrain without touching side conditions', () => {
    const { result } = setup();
    act(() => result.current.setPokemon1Side({ isTailwind: true }));

    act(() => result.current.setField({ weather: 'Rain', terrain: 'Electric' }));

    expect(result.current.field.weather).toBe('Rain');
    expect(result.current.field.terrain).toBe('Electric');
    expect(result.current.field.gameType).toBe('Doubles');
    expect(result.current.field.pokemon1Side.isTailwind).toBe(true);
  });

  it('setPokemon1Side/setPokemon2Side merge into their own side only', () => {
    const { result } = setup();

    act(() => result.current.setPokemon1Side({ spikes: 2, isReflect: true }));

    expect(result.current.field.pokemon1Side.spikes).toBe(2);
    expect(result.current.field.pokemon1Side.isReflect).toBe(true);
    expect(result.current.field.pokemon2Side.spikes).toBe(0);
  });
});

// Rule (calc-type-override-scope.md): a species change replaces the typing,
// like Mega Evolution or a forme change in-game, so it clears the override;
// any other edit keeps it.
describe('useDamageCalc type override', () => {
  it('a species change clears the override', () => {
    const { result } = setup();
    act(() => result.current.setPokemon1({ species: 'Charizard', typeOverride: ['Water'] }));
    expect(result.current.pokemon1.typeOverride).toEqual(['Water']);
    act(() => result.current.setPokemon1({ species: 'Charizard-Mega-Y' }));
    expect(result.current.pokemon1.typeOverride).toBe(null);
  });

  it('a non-species update keeps it, as does re-setting the same species', () => {
    const { result } = setup();
    act(() => result.current.setPokemon2({ species: 'Charizard', typeOverride: ['???'] }));
    act(() => result.current.setPokemon2({ item: 'Charcoal', level: 100 }));
    act(() => result.current.setPokemon2({ species: 'Charizard' }));
    expect(result.current.pokemon2.typeOverride).toEqual(['???']);
  });

  it('an update that sets both species and override keeps the new override', () => {
    const { result } = setup();
    act(() => result.current.setPokemon1({ species: 'Charizard', typeOverride: ['Water'] }));
    act(() => result.current.setPokemon1({ species: 'Garchomp', typeOverride: ['Fire'] }));
    expect(result.current.pokemon1.typeOverride).toEqual(['Fire']);
  });
});
