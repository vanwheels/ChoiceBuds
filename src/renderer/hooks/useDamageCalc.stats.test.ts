import { describe, it, expect } from 'vitest';
import { act } from '@testing-library/react';
import { setup, ZERO_STATS } from './useDamageCalcTestHelpers';

describe('useDamageCalc derived stats', () => {
  it('pokemon*BaseStats is null with no species selected, and the real base stat table once one is', () => {
    const { result } = setup();
    expect(result.current.pokemon1BaseStats).toBe(null);

    act(() => result.current.setPokemon1({ species: 'Gengar' }));

    expect(result.current.pokemon1BaseStats).toEqual({
      hp: 60,
      atk: 65,
      def: 60,
      spa: 130,
      spd: 75,
      spe: 110,
    });
  });

  it('pokemon*NatureEffect is empty for a genuinely neutral nature and the real plus/minus otherwise', () => {
    const { result } = setup();

    expect(result.current.pokemon1NatureEffect).toEqual({});

    act(() => result.current.setPokemon1({ nature: 'Timid' }));

    expect(result.current.pokemon1NatureEffect).toEqual({ plus: 'spe', minus: 'atk' });
  });

  it('pokemon*Speed/BoostedStats are null until a species is selected', () => {
    const { result } = setup();
    expect(result.current.pokemon1Speed).toBe(null);
    expect(result.current.pokemon1BoostedStats).toBe(null);
  });

  it('computes boosted stats as base+SPs+nature with no boosts/weather/status applied', () => {
    const { result } = setup();
    act(() => result.current.setPokemon1({ species: 'Gengar' }));

    // Gengar, level 50, 0 SPs, neutral nature, max IVs - a known @smogon/calc value.
    expect(result.current.pokemon1BoostedStats?.spe).toBe(130);
    expect(result.current.pokemon1Speed).toBe(130);
  });

  it('applies a stat-stage boost multiplier, floored', () => {
    const { result } = setup();
    act(() => result.current.setPokemon1({ species: 'Gengar' }));

    act(() => result.current.setPokemon1({ boosts: { ...ZERO_STATS, atk: 2 } }));
    expect(result.current.pokemon1BoostedStats?.atk).toBe(170); // floor(85 * 2)

    act(() => result.current.setPokemon1({ boosts: { ...ZERO_STATS, atk: -2 } }));
    expect(result.current.pokemon1BoostedStats?.atk).toBe(42); // floor(85 * 0.5)
  });

  it('doubles Speed for a weather-boosting ability that matches the active field weather', () => {
    const { result } = setup();
    act(() => result.current.setPokemon1({ species: 'Gengar', ability: 'Swift Swim' }));
    act(() => result.current.setField({ weather: 'Rain' }));

    expect(result.current.pokemon1Speed).toBe(260); // floor(130 * 2)
  });

  it('does not boost Speed when the weather-boosting ability does not match the active weather', () => {
    const { result } = setup();
    act(() => result.current.setPokemon1({ species: 'Gengar', ability: 'Swift Swim' }));
    act(() => result.current.setField({ weather: 'Sun' }));

    expect(result.current.pokemon1Speed).toBe(130);
  });

  it('halves Speed for paralysis', () => {
    const { result } = setup();
    act(() => result.current.setPokemon1({ species: 'Gengar', status: 'par' }));

    expect(result.current.pokemon1Speed).toBe(65); // floor(130 / 2)
  });

  it('applies weather-boost before paralysis-halving, matching in-game modifier order', () => {
    const { result } = setup();
    act(() =>
      result.current.setPokemon1({ species: 'Gengar', ability: 'Swift Swim', status: 'par' }),
    );
    act(() => result.current.setField({ weather: 'Rain' }));

    expect(result.current.pokemon1Speed).toBe(130); // floor(floor(130 * 2) / 2)
  });

  it('pokemon*Formes is empty for no species, and includes the real Mega siblings for a Mega-capable species', () => {
    const { result } = setup();
    expect(result.current.pokemon1Formes).toEqual({
      root: '',
      megaBase: '',
      statFormes: [],
      megaFormes: [],
    });

    act(() => result.current.setPokemon1({ species: 'Charizard' }));

    expect(result.current.pokemon1Formes.root).toBe('Charizard');
    expect(result.current.pokemon1Formes.megaFormes).toEqual(
      expect.arrayContaining(['Charizard-Mega-X', 'Charizard-Mega-Y']),
    );
  });
});

describe('useDamageCalc species types', () => {
  it("is null with no species, the species' own typing once set, and ignores the override", () => {
    const { result } = setup();
    expect(result.current.pokemon1SpeciesTypes).toBe(null);
    act(() => result.current.setPokemon1({ species: 'Charizard' }));
    expect(result.current.pokemon1SpeciesTypes).toEqual(['Fire', 'Flying']);
    act(() => result.current.setPokemon1({ typeOverride: ['Water'] }));
    expect(result.current.pokemon1SpeciesTypes).toEqual(['Fire', 'Flying']);
    act(() => result.current.setPokemon2({ species: 'Charizard-Mega-X' }));
    expect(result.current.pokemon2SpeciesTypes).toEqual(['Fire', 'Dragon']);
  });
});
