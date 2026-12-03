/**
 * Damage Calc stat math - builds the @smogon/calc Pokemon for a calc state
 * and derives the boosted stat totals the calc's stat table and Speed
 * comparisons show. Pure, no React.
 */

import { Pokemon, Field } from '@smogon/calc';
import { getFinalSpeed } from '@smogon/calc/dist/mechanics/util';
import type {
  StatsTable,
  Weather,
  Terrain,
  Generation,
  TypeName,
} from '@smogon/calc/dist/data/interface';
import { MAX_IVS, spsToEvs, resolveCalcSpecies } from './championsStats';
import {
  defaultSideConditions,
  type CalcPokemonState,
  type CalcSideConditions,
} from './damageCalcState';

/** Standard stage-boost multiplier (-6..+6): >=0 stages are (2+n)/2, negative are 2/(2-n). */
export function boostMultiplier(stage: number): number {
  const clamped = Math.max(-6, Math.min(6, stage));
  return clamped >= 0 ? (2 + clamped) / 2 : 2 / (2 - clamped);
}

/**
 * Base+SPs+nature+stage boost for all 6 stats - what the Calc's stat table
 * shows as a single computed "Total" per row (see CalcStatRows.tsx),
 * matching what the real games display as a Pokemon's current stat (unlike
 * @smogon/calc's own `rawStats`, which is base+nature+SPs only, no boost).
 * Floored per-stat (not just at the end) since that's how the real stat
 * formula rounds a fractional boost multiplier.
 *
 * Speed used to run its own hand-rolled chain here (weather-boosting
 * abilities, then paralysis-halving) that silently missed every Speed-
 * modifying item (Choice Scarf, Iron Ball, Quick Powder+Ditto) and
 * ability-only cases (Unburden, Quick Feet, Slow Start, Quark Drive/
 * Protosynthesis) - confirmed live: a Choice Scarf set's displayed Speed
 * "Total" never reflected the 1.5x boost. Delegates to `getFinalSpeed()`
 * instead (dist/mechanics/util.js, typed in util.d.ts) - the same private-
 * but-reachable function `@smogon/calc`'s own `calculate()` uses internally,
 * already correctly chaining every real Speed modifier with cartridge-
 * accurate rounding. utils/speedTiers.ts already established this exact
 * reuse pattern (see its own header) rather than hand-rolling a second,
 * subtly-different multiplier chain - this brings the Calc tab's/Live
 * Calc's own Speed display in line with it. `side` (this Pokemon's own side
 * conditions - defaults to no conditions set for callers that don't track a
 * side) feeds `getFinalSpeed()`'s Tailwind check the same way
 * `computeSideResults()` already threads `attackerSide`/`defenderSide` into
 * its own `Field` - terrain-keyed abilities (Surge Surfer) were already
 * covered via the `terrain` param above.
 */
export function computeBoostedStats(
  gen: Generation,
  state: CalcPokemonState,
  weather: Weather | '',
  terrain: Terrain | '' = '',
  side: CalcSideConditions = defaultSideConditions(),
): StatsTable | null {
  if (!state.species) return null;
  try {
    const pokemon = buildPokemon(gen, state);
    const field = new Field({
      weather: weather || undefined,
      terrain: terrain || undefined,
      attackerSide: side,
    });
    const keys = Object.keys(pokemon.rawStats) as (keyof StatsTable)[];
    const entries = keys.map((key) => {
      if (key === 'spe')
        return [key, getFinalSpeed(gen, pokemon, field, field.attackerSide)] as const;
      const boosted = Math.floor(pokemon.rawStats[key] * boostMultiplier(state.boosts[key]));
      return [key, boosted] as const;
    });
    return Object.fromEntries(entries) as StatsTable;
  } catch {
    return null;
  }
}

export function computeEffectiveSpeed(
  gen: Generation,
  state: CalcPokemonState,
  weather: Weather | '',
  terrain: Terrain | '' = '',
  side: CalcSideConditions = defaultSideConditions(),
): number | null {
  return computeBoostedStats(gen, state, weather, terrain, side)?.spe ?? null;
}

/**
 * A type override as `@smogon/calc`'s `overrides.types`. The calc deep-merges
 * overrides into the species by array index (again on every internal clone),
 * so a lone `['Water']` over Fire/Flying would come out Water/Flying; padding
 * the second slot with the typeless `'???'`, which is neutral to every
 * attacking type, makes a single type stick.
 */
export function toCalcTypes(override: TypeName[]): [TypeName, TypeName] {
  return [override[0], override[1] ?? '???'];
}

/** Exported for reuse by utils/speedTiers.ts, which builds the same kind
 * of fully-known Pokemon from a CalcPokemonState for its own Speed math
 * rather than duplicating this construction logic. */
export function buildPokemon(
  gen: Generation,
  state: CalcPokemonState,
): InstanceType<typeof Pokemon> {
  return new Pokemon(gen, resolveCalcSpecies(state.species), {
    level: state.level,
    gender: state.gender || undefined,
    item: state.item || undefined,
    ability: state.ability || undefined,
    nature: state.nature,
    status: state.status || undefined,
    evs: spsToEvs(state.sps),
    ivs: MAX_IVS,
    boosts: state.boosts,
    // Pokemon ignores a curHP above its own max, so a stale value left over
    // from a higher-HP species safely falls back to full HP.
    curHP: state.curHp ?? undefined,
    ...(state.typeOverride && { overrides: { types: toCalcTypes(state.typeOverride) } }),
  });
}
