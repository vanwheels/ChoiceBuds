/**
 * The Flash Fire side flag (CalcSideConditions.isFlashFire), honored through
 * the patch-package patch on @smogon/calc. Rule under test: an activated
 * Flash Fire boost is a status on the attacker, 1.5x attack on Fire moves,
 * independent of the attacker's current ability - so it applies to a Mega
 * that lost Flash Fire (Houndoom-Mega has Solar Power) and stacks with Solar
 * Power in Sun. Kept apart from damageCalcEngine.test.ts for file size.
 */

import { describe, expect, it } from 'vitest';
import { Generations } from '@smogon/calc';
import {
  defaultPokemonState,
  computeSideResults,
  type CalcPokemonState,
  type CalcFieldState,
} from './damageCalcEngine';
import { defaultSideConditions } from './damageCalcState';

const gen = Generations.get(9);

function attacker(moveName: string): CalcPokemonState {
  return {
    ...defaultPokemonState(),
    species: 'Houndoom-Mega',
    ability: 'Solar Power',
    moves: [
      { name: moveName, isCrit: false },
      { name: '', isCrit: false },
      { name: '', isCrit: false },
      { name: '', isCrit: false },
    ],
  };
}

const defender: CalcPokemonState = { ...defaultPokemonState(), species: 'Garchomp' };

function maxDamage(
  moveName: string,
  isFlashFire: boolean,
  weather: CalcFieldState['weather'] = '',
): number {
  const [entry] = computeSideResults(
    gen,
    attacker(moveName),
    defender,
    { ...defaultSideConditions(), isFlashFire },
    defaultSideConditions(),
    'Doubles',
    weather,
    '',
  );
  if (!entry.range) throw new Error(entry.errorMessage ?? 'no damage range');
  return entry.range[1];
}

describe('Flash Fire side flag', () => {
  it('boosts a Fire move about 1.5x for a Mega without the Flash Fire ability', () => {
    const ratio = maxDamage('Flamethrower', true) / maxDamage('Flamethrower', false);
    expect(ratio).toBeGreaterThan(1.45);
    expect(ratio).toBeLessThan(1.55);
  });

  it('names the boost in the result description', () => {
    const [entry] = computeSideResults(
      gen,
      attacker('Flamethrower'),
      defender,
      { ...defaultSideConditions(), isFlashFire: true },
      defaultSideConditions(),
      'Doubles',
      '',
      '',
    );
    expect(entry.desc).toContain('Flash Fire boosted');
  });

  it('leaves non-Fire moves alone', () => {
    expect(maxDamage('Dark Pulse', true)).toBe(maxDamage('Dark Pulse', false));
  });

  it('stacks with Solar Power in Sun rather than replacing it', () => {
    const ratio = maxDamage('Flamethrower', true, 'Sun') / maxDamage('Flamethrower', false, 'Sun');
    expect(ratio).toBeGreaterThan(1.45);
    expect(ratio).toBeLessThan(1.55);
    // Sun's own 1.5x Fire boost can't pass 2.1x alone, so Solar Power must still apply under the flag.
    expect(maxDamage('Flamethrower', true, 'Sun')).toBeGreaterThan(
      maxDamage('Flamethrower', true) * 1.5 * 1.4,
    );
  });
});
