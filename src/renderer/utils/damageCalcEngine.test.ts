/**
 * Test suite for the pure damage-calc engine - the Champions Damage
 * Calculator's state factories, boost/stat-multiplier math, and the actual
 * @smogon/calc invocation, exercised directly rather than through
 * useCalcState.ts's React state. Generations.get(9) (same call the hook
 * makes) gives a real Gen 9 data object synchronously in a plain Vitest
 * test - no mocking needed since this module is already pure and
 * side-effect-free (see damageCalcEngine.ts's header). Lower-level pieces
 * (buildPokemon, boostMultiplier, the result-entry builders) are covered
 * indirectly through the entry points below rather than tested one by one.
 */

import { describe, expect, it } from 'vitest';
import { Generations } from '@smogon/calc';
import {
  normalizeMoveSlug,
  getNatureStatEffect,
  defaultPokemonState,
  defaultFieldState,
  computeBoostedStats,
  computeEffectiveSpeed,
  computeSideResults,
  type CalcPokemonState,
  type CalcMoveSlot,
} from './damageCalcEngine';

const gen = Generations.get(9);
const field = defaultFieldState();
const ZERO_STATS = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

function pokemonState(overrides: Partial<CalcPokemonState> = {}): CalcPokemonState {
  return { ...defaultPokemonState(), ...overrides };
}

function pokemonWithMove(
  species: string,
  moveName: string,
  moveOverrides: Partial<CalcMoveSlot> = {},
): CalcPokemonState {
  return pokemonState({
    species,
    moves: [
      { name: moveName, isCrit: false, ...moveOverrides },
      { name: '', isCrit: false },
      { name: '', isCrit: false },
      { name: '', isCrit: false },
    ],
  });
}

describe('normalizeMoveSlug', () => {
  it('lowercases and hyphenates punctuation/whitespace, trimming leading/trailing dashes', () => {
    expect(normalizeMoveSlug('Flare Blitz')).toBe('flare-blitz');
    expect(normalizeMoveSlug("King's Shield")).toBe('king-s-shield');
    expect(normalizeMoveSlug('-Flare Blitz-')).toBe('flare-blitz');
    expect(normalizeMoveSlug('U-turn')).toBe('u-turn');
  });
});

describe('getNatureStatEffect', () => {
  it('returns the real plus/minus for a boosting nature', () => {
    expect(getNatureStatEffect(gen, 'Timid')).toEqual({ plus: 'spe', minus: 'atk' });
  });

  it('returns empty for a genuinely neutral nature (plus===minus filtered out)', () => {
    expect(getNatureStatEffect(gen, 'Hardy')).toEqual({});
  });
});

describe('computeBoostedStats / computeEffectiveSpeed', () => {
  it('returns null when no species is set', () => {
    const state = pokemonState();
    expect(computeBoostedStats(gen, state, '')).toBe(null);
    expect(computeEffectiveSpeed(gen, state, '')).toBe(null);
  });

  it('computes base+SPs+nature with no boosts/weather/status applied', () => {
    const state = pokemonState({ species: 'Gengar' });
    expect(computeBoostedStats(gen, state, '')?.spe).toBe(130);
    expect(computeEffectiveSpeed(gen, state, '')).toBe(130);
  });

  it('applies a stat-stage boost multiplier, floored', () => {
    const boostedUp = pokemonState({ species: 'Gengar', boosts: { ...ZERO_STATS, atk: 2 } });
    const boostedDown = pokemonState({ species: 'Gengar', boosts: { ...ZERO_STATS, atk: -2 } });
    expect(computeBoostedStats(gen, boostedUp, '')?.atk).toBe(170); // floor(85 * 2)
    expect(computeBoostedStats(gen, boostedDown, '')?.atk).toBe(42); // floor(85 * 0.5)
  });

  it('doubles Speed for a weather-boosting ability that matches the active weather, not otherwise', () => {
    const state = pokemonState({ species: 'Gengar', ability: 'Swift Swim' });
    expect(computeEffectiveSpeed(gen, state, 'Rain')).toBe(260); // floor(130 * 2)
    expect(computeEffectiveSpeed(gen, state, 'Sun')).toBe(130);
  });

  it('halves Speed for paralysis, applied after any weather boost', () => {
    const paralyzed = pokemonState({ species: 'Gengar', status: 'par' });
    expect(computeEffectiveSpeed(gen, paralyzed, '')).toBe(65); // floor(130 / 2)

    const paralyzedAndBoosted = pokemonState({
      species: 'Gengar',
      status: 'par',
      ability: 'Swift Swim',
    });
    expect(computeEffectiveSpeed(gen, paralyzedAndBoosted, 'Rain')).toBe(130); // floor(floor(130 * 2) / 2)
  });

  it("applies Choice Scarf's 1.5x Speed multiplier - regression test for a Scarf set showing an unmodified Speed Total", () => {
    const scarfed = pokemonState({ species: 'Gengar', item: 'Choice Scarf' });
    expect(computeEffectiveSpeed(gen, scarfed, '')).toBe(195); // floor(130 * 1.5)
  });

  it("applies Iron Ball's 0.5x Speed multiplier", () => {
    const ironBalled = pokemonState({ species: 'Gengar', item: 'Iron Ball' });
    expect(computeEffectiveSpeed(gen, ironBalled, '')).toBe(65); // floor(130 * 0.5)
  });

  it('stacks Choice Scarf with a stat-stage boost and paralysis, matching real modifier order', () => {
    const state = pokemonState({
      species: 'Gengar',
      item: 'Choice Scarf',
      status: 'par',
      boosts: { ...ZERO_STATS, spe: 1 },
    });
    // rawStats.spe(130) -> +1 stage (195) -> Scarf 1.5x (292) -> par 0.5x (146)
    expect(computeEffectiveSpeed(gen, state, '')).toBe(146);
  });

  it("doubles Speed for a Tailwind on this Pokemon's own side, not otherwise - regression test for Tailwind not being threaded into the Calc tab's displayed Speed", () => {
    const state = pokemonState({ species: 'Gengar' });
    const tailwindSide = { ...defaultFieldState().pokemon1Side, isTailwind: true };
    expect(computeEffectiveSpeed(gen, state, '', '', tailwindSide)).toBe(260); // floor(130 * 2)
    expect(computeEffectiveSpeed(gen, state, '')).toBe(130); // no side conditions passed - unaffected
  });
});

describe('computeSideResults', () => {
  const noSide = field.pokemon1Side;

  it('computes a real damage result for a normal move', () => {
    const attacker = pokemonWithMove('Gengar', 'Shadow Ball');
    const defender = pokemonState({ species: 'Garchomp' });

    const [entry] = computeSideResults(gen, attacker, defender, noSide, noSide, 'Doubles', '', '');

    expect(entry.errorMessage).toBe(null);
    expect(entry.range).toEqual([66, 78]);
    expect(entry.percent).toBe('36.1 - 42.6%');
    expect(entry.kochanceText).toBe('guaranteed 3HKO');
    expect(entry.possibleDamages).toEqual([66, 67, 69, 70, 72, 73, 75, 76, 78]);
    expect(entry.multihitRange).toBe(null);
  });

  it('reports the field/ability-resolved move type, not the static one', () => {
    const run = (
      attacker: CalcPokemonState,
      weather: '' | 'Rain' = '',
      terrain: '' | 'Grassy' = '',
    ) =>
      computeSideResults(
        gen,
        attacker,
        pokemonState({ species: 'Garchomp' }),
        noSide,
        noSide,
        'Doubles',
        weather,
        terrain,
      )[0].moveType;

    expect(run(pokemonWithMove('Gengar', 'Weather Ball'))).toBe('Normal');
    expect(run(pokemonWithMove('Gengar', 'Weather Ball'), 'Rain')).toBe('Water');
    expect(run(pokemonWithMove('Gengar', 'Terrain Pulse'), '', 'Grassy')).toBe('Grass');

    const pixilate = pokemonWithMove('Sylveon', 'Hyper Voice');
    pixilate.ability = 'Pixilate';
    expect(run(pixilate)).toBe('Fairy');
    expect(run(pokemonWithMove('Sylveon', 'Hyper Voice'))).toBe('Normal');
  });

  it('still resolves the move type, with no damage, when no defender is loaded', () => {
    const run = (attacker: CalcPokemonState, weather: '' | 'Rain' = '') =>
      computeSideResults(gen, attacker, pokemonState(), noSide, noSide, 'Doubles', weather, '')[0];

    const rain = run(pokemonWithMove('Gengar', 'Weather Ball'), 'Rain');
    expect(rain.moveType).toBe('Water');
    expect(rain.percent).toBeNull();
    expect(run(pokemonWithMove('Gengar', 'Weather Ball')).moveType).toBe('Normal');
  });

  it("describes stat spreads in this app's native SP scale, not @smogon/calc's own EV scale", () => {
    const attacker = pokemonWithMove('Rillaboom', 'Wood Hammer', {});
    attacker.ability = 'Grassy Surge';
    attacker.item = 'Miracle Seed';
    attacker.nature = 'Adamant'; // +atk
    attacker.sps = { ...ZERO_STATS, atk: 32 };
    const defender = pokemonState({
      species: 'Farigiraf',
      nature: 'Impish', // +def
      sps: { ...ZERO_STATS, hp: 29, def: 20 },
    });

    const [entry] = computeSideResults(gen, attacker, defender, noSide, noSide, 'Doubles', '', '');

    // @smogon/calc's own result.desc() would say "256+ Atk" / "232 HP / 160+ Def"
    // (its internal EV scale, SP*8) - this app has no EV concept, so the
    // description should read back in SPs instead.
    expect(entry.desc).toContain('32+ Atk');
    expect(entry.desc).toContain('29 HP');
    expect(entry.desc).toContain('20+ Def');
    expect(entry.desc).not.toContain('256');
    expect(entry.desc).not.toContain('232');
    expect(entry.desc).not.toContain('160');
  });

  it('produces a clean blocked entry (not an error) when the defender is fully immune via an ability', () => {
    const attacker = pokemonWithMove('Garchomp', 'Earthquake');
    const defender = pokemonState({ species: 'Rotom-Wash', ability: 'Levitate' });

    const [entry] = computeSideResults(gen, attacker, defender, noSide, noSide, 'Doubles', '', '');

    expect(entry.errorMessage).toBe(null);
    expect(entry.range).toEqual([0, 0]);
    expect(entry.percent).toBe('0.0 - 0.0%');
    expect(entry.desc).toContain('Levitate');
    expect(entry.possibleDamages).toEqual([0]);
    expect(entry.kochanceText).toBe(null);
  });

  it("exposes a multi-hit move's selectable hit-count range and flattens per-hit damage", () => {
    const defender = pokemonState({ species: 'Garchomp' });

    const [entry] = computeSideResults(
      gen,
      pokemonWithMove('Gengar', 'Bullet Seed'),
      defender,
      noSide,
      noSide,
      'Doubles',
      '',
      '',
    );
    expect(entry.multihitRange).toEqual([2, 5]);
    expect(entry.effectiveHits).toBeGreaterThanOrEqual(2);
    expect(entry.effectiveHits).toBeLessThanOrEqual(5);
    expect(entry.possibleDamages.length).toBeGreaterThan(0);

    const [explicitHits] = computeSideResults(
      gen,
      pokemonWithMove('Gengar', 'Bullet Seed', { hits: 3 }),
      defender,
      noSide,
      noSide,
      'Doubles',
      '',
      '',
    );
    expect(explicitHits.effectiveHits).toBe(3);
  });
});

describe('computeSideResults - Champions ability damage effects', () => {
  it("scales Unseen Fist's through-Protect damage to 25%, not @smogon/calc's un-nerfed 100%", () => {
    const attacker = { ...defaultPokemonState(), species: 'Conkeldurr', ability: 'Unseen Fist' };
    attacker.moves[0] = { name: 'Close Combat', isCrit: false };
    const defender = { ...defaultPokemonState(), species: 'Registeel' };
    const defenderSide = { ...field.pokemon2Side, isProtected: true };

    const [entry] = computeSideResults(
      gen,
      attacker,
      defender,
      field.pokemon1Side,
      defenderSide,
      field.gameType,
      field.weather,
      field.terrain,
    );

    // Unscaled mainline range for this matchup is [128, 152] (@smogon/calc's
    // own bundled Unseen Fist-through-Protect logic, confirmed live) - 25%
    // of that, floored per-element, is [32, 38].
    expect(entry.range).toEqual([32, 38]);
    expect(entry.possibleDamages).toEqual([32, 33, 34, 35, 36, 37, 38]);
    expect(entry.percent).toBe('20.6 - 24.5%');
    expect(entry.desc).toBe(
      "Conkeldurr's Close Combat hits through Registeel's Protect for 25% damage (Unseen Fist)",
    );
    expect(entry.kochanceText).toBe(null);
    expect(entry.errorMessage).toBe(null);
  });

  it('does not apply the through-Protect multiplier when the defender is not actually protected', () => {
    const attacker = { ...defaultPokemonState(), species: 'Conkeldurr', ability: 'Unseen Fist' };
    attacker.moves[0] = { name: 'Close Combat', isCrit: false };
    const defender = { ...defaultPokemonState(), species: 'Registeel' };

    const [entry] = computeSideResults(
      gen,
      attacker,
      defender,
      field.pokemon1Side,
      field.pokemon2Side,
      field.gameType,
      field.weather,
      field.terrain,
    );

    expect(entry.range).toEqual([128, 152]);
    expect(entry.desc).not.toContain('Unseen Fist');
  });

  it('halves damage a contact move deals to a Aura Guard defender', () => {
    const attacker = { ...defaultPokemonState(), species: 'Lucario' };
    attacker.moves[0] = { name: 'Close Combat', isCrit: false };
    const defender = { ...defaultPokemonState(), species: 'Registeel', ability: 'Aura Guard' };

    const [entry] = computeSideResults(
      gen,
      attacker,
      defender,
      field.pokemon1Side,
      field.pokemon2Side,
      field.gameType,
      field.weather,
      field.terrain,
    );

    // Unscaled range for this matchup is [104, 126] (@smogon/calc has no
    // idea Aura Guard exists, so it never reduces this on its own) - halved
    // and floored per-element is [52, 63].
    expect(entry.range).toEqual([52, 63]);
    expect(entry.possibleDamages).toEqual([52, 54, 55, 57, 58, 60, 61, 63]);
    expect(entry.percent).toBe('33.5 - 40.6%');
    expect(entry.desc).toBe("Registeel's Aura Guard reduces the damage from Close Combat to 50%");
    expect(entry.kochanceText).toBe(null);
    expect(entry.errorMessage).toBe(null);
  });

  it('does not apply the contact-damage-taken multiplier for a non-contact move', () => {
    const attacker = { ...defaultPokemonState(), species: 'Lucario' };
    attacker.moves[0] = { name: 'Aura Sphere', isCrit: false };
    const defender = { ...defaultPokemonState(), species: 'Registeel', ability: 'Aura Guard' };

    const [entry] = computeSideResults(
      gen,
      attacker,
      defender,
      field.pokemon1Side,
      field.pokemon2Side,
      field.gameType,
      field.weather,
      field.terrain,
    );

    expect(entry.desc).not.toContain('Aura Guard');
  });
});

describe('computeSideResults at partial defender HP', () => {
  const attacker = pokemonWithMove('Garchomp', 'Tackle');
  const full = pokemonState({ species: 'Blissey' });
  const low = pokemonState({ species: 'Blissey', curHp: 1 });
  const run = (def: CalcPokemonState) =>
    computeSideResults(
      gen,
      attacker,
      def,
      field.pokemon1Side,
      field.pokemon2Side,
      'Singles',
      '',
      '',
    )[0];

  it('keeps damage % relative to max HP but KO text uses current HP', () => {
    const f = run(full);
    const l = run(low);
    expect(l.percent).toBe(f.percent);
    expect(f.kochanceText).not.toMatch(/OHKO/);
    expect(l.kochanceText).toMatch(/guaranteed OHKO/);
  });

  it('ignores a stale curHp above the species max HP', () => {
    expect(run(pokemonState({ species: 'Blissey', curHp: 99999 })).kochanceText).toBe(
      run(full).kochanceText,
    );
  });
});
