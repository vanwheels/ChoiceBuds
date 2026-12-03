/**
 * The calc type override (CalcPokemonState.typeOverride). Rules under test,
 * from docs/investigations/calc-type-override-scope.md: an override replaces
 * the species' whole typing (a single type on a dual type drops the old
 * second type), STAB follows the new typing, and Typeless takes neutral
 * damage from every attacking type. Kept apart from damageCalcEngine.test.ts
 * for file size.
 */

import { describe, expect, it } from 'vitest';
import { Generations } from '@smogon/calc';
import type { TypeName } from '@smogon/calc/dist/data/interface';
import {
  defaultPokemonState,
  computeSideResults,
  toCalcTypes,
  type CalcPokemonState,
} from './damageCalcEngine';
import { defaultSideConditions } from './damageCalcState';

const gen = Generations.get(9);

function mon(
  species: string,
  moveName = '',
  typeOverride: TypeName[] | null = null,
): CalcPokemonState {
  const moves = defaultPokemonState().moves;
  moves[0] = { name: moveName, isCrit: false };
  return { ...defaultPokemonState(), species, moves, typeOverride };
}

/** The attacker's first move's max-roll damage against `defender`. */
function maxDamage(attacker: CalcPokemonState, defender: CalcPokemonState): number {
  const [entry] = computeSideResults(
    gen,
    attacker,
    defender,
    defaultSideConditions(),
    defaultSideConditions(),
    'Doubles',
    '',
    '',
  );
  if (!entry.range) throw new Error(entry.errorMessage ?? 'no damage range');
  return entry.range[1];
}

/** Damage against `defender` relative to the same Charizard overridden to a
 * typing neutral to the move - i.e. the move's effectiveness multiplier. */
function effectiveness(
  attacker: CalcPokemonState,
  defender: CalcPokemonState,
  neutralType: TypeName,
): number {
  return maxDamage(attacker, defender) / maxDamage(attacker, mon('Charizard', '', [neutralType]));
}

describe('toCalcTypes', () => {
  it('pads a single type with the typeless slot so the old second type is dropped', () => {
    expect(toCalcTypes(['Water'])).toEqual(['Water', '???']);
  });

  it('passes a dual typing through unchanged', () => {
    expect(toCalcTypes(['Water', 'Ground'])).toEqual(['Water', 'Ground']);
  });

  it('maps Typeless to a typeless-only typing', () => {
    expect(toCalcTypes(['???'])).toEqual(['???', '???']);
  });
});

describe('calc type override', () => {
  const soakedCharizard = mon('Charizard', '', ['Water']);
  const earthquake = mon('Garchomp', 'Earthquake');
  const thunderbolt = mon('Raichu', 'Thunderbolt');

  it('a single-type override on a dual type drops the old second type', () => {
    // Fire/Flying is immune to Earthquake and takes 2x Thunderbolt; pure
    // Water takes neutral Earthquake and still 2x Thunderbolt.
    expect(maxDamage(earthquake, mon('Charizard'))).toBe(0);
    expect(effectiveness(earthquake, soakedCharizard, 'Normal')).toBeCloseTo(1, 2);
    expect(effectiveness(thunderbolt, soakedCharizard, 'Normal')).toBeCloseTo(2, 1);
  });

  it('a dual-type override replaces both types', () => {
    expect(maxDamage(thunderbolt, mon('Charizard', '', ['Water', 'Ground']))).toBe(0);
  });

  it('STAB moves to the new typing', () => {
    const target = mon('Snorlax');
    const flamethrower = maxDamage(mon('Charizard', 'Flamethrower'), target);
    const soakedFlamethrower = maxDamage(mon('Charizard', 'Flamethrower', ['Water']), target);
    expect(soakedFlamethrower / flamethrower).toBeCloseTo(1 / 1.5, 1);

    const surf = maxDamage(mon('Charizard', 'Surf'), target);
    const soakedSurf = maxDamage(mon('Charizard', 'Surf', ['Water']), target);
    expect(soakedSurf / surf).toBeCloseTo(1.5, 1);
  });

  it('Typeless takes neutral damage from every attacking type', () => {
    const typeless = mon('Charizard', '', ['???']);
    for (const [attacker, move, neutralType] of [
      ['Garchomp', 'Earthquake', 'Normal'],
      ['Raichu', 'Thunderbolt', 'Normal'],
      ['Tyranitar', 'Rock Slide', 'Water'],
      ['Gengar', 'Shadow Ball', 'Fire'],
      ['Snorlax', 'Body Slam', 'Fire'],
    ] as const) {
      expect(effectiveness(mon(attacker, move), typeless, neutralType), move).toBeCloseTo(1, 2);
    }
  });

  it('null leaves the species typing in place', () => {
    expect(effectiveness(thunderbolt, mon('Charizard', '', null), 'Normal')).toBeCloseTo(2, 1);
  });
});
