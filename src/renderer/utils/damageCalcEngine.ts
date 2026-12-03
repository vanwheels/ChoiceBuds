/**
 * Damage Calc Pure Engine - the Champions Damage Calculator's actual
 * @smogon/calc invocation (computeSideResults). Extracted out of
 * useDamageCalc.ts (same pure-logic-out-of-hooks pattern services/parser.ts
 * already established) so it is independently unit-testable. No React here -
 * useDamageCalc.ts owns all state; this module only computes from state it's
 * handed. The rest of the engine is split by concern: state shapes and
 * defaults in damageCalcState.ts, result-entry builders in
 * damageCalcEntries.ts, and Pokemon construction/boosted-stat math in
 * damageCalcStats.ts. This file re-exports their public API so importers of
 * `./damageCalcEngine` (and useDamageCalc.ts's own re-exports) stay one
 * import path. The entry builders are deliberately not re-exported: only
 * computeSideResults should assemble result entries.
 *
 * Species/move/item/ability names are sourced from @smogon/calc's own
 * bundled Gen 9 data (not PokeAPI/useSpeciesRoster/useGameData) because
 * calculate() matches these strings against its own internal data layer -
 * see useDamageCalc.ts's header for the full rationale.
 */

import { calculate, Pokemon, Move, Field, toID } from '@smogon/calc';
import type { GameType, Weather, Terrain, Generation } from '@smogon/calc/dist/data/interface';
import { getChampionsCalcMoveOverride } from '../config/championsMoveOverrides';
import { getChampionsAbilityDamageEffect } from '../config/championsAbilityDamageEffects';
import { normalizeNameForAPI } from '../services/pokeapiService';
import { LATEST_REGULATION_ID, type RegulationId } from './pokemonRules';
import type { CalcPokemonState, CalcSideConditions } from './damageCalcState';
import {
  emptyEntry,
  errorEntry,
  isFullyBlocked,
  blockedEntry,
  adjustedEntry,
  convertDescEvsToSps,
  flattenDamage,
  getMultihitRange,
  type CalcMoveResultEntry,
} from './damageCalcEntries';
import { buildPokemon } from './damageCalcStats';

export {
  WEATHER_OPTIONS,
  TERRAIN_OPTIONS,
  STATUS_OPTIONS,
  STATUS_LABELS,
  GENDER_OPTIONS,
  normalizeMoveSlug,
  getCalcMoveType,
  getNatureStatEffect,
  defaultMoveSlots,
  defaultPokemonState,
  defaultFieldState,
  type NatureStatEffect,
  type CalcMoveSlot,
  type CalcPokemonState,
  type CalcSideConditions,
  type CalcFieldState,
} from './damageCalcState';
export type { CalcMoveResultEntry } from './damageCalcEntries';
export {
  boostMultiplier,
  computeBoostedStats,
  computeEffectiveSpeed,
  buildPokemon,
  toCalcTypes,
} from './damageCalcStats';

/**
 * With no defender loaded there is no damage to show, but the move's resolved type
 * (Weather Ball, Terrain Pulse, -ate abilities) depends only on the attacker and field,
 * so calculate() against the attacker as a stand-in defender is used purely to read it.
 */
function computeMoveTypesOnly(
  gen: Generation,
  attacker: CalcPokemonState,
  attackerSide: CalcSideConditions,
  defenderSide: CalcSideConditions,
  gameType: GameType,
  weather: Weather | '',
  terrain: Terrain | '',
  regulation: RegulationId,
): CalcMoveResultEntry[] {
  let pokemon: InstanceType<typeof Pokemon>;
  try {
    pokemon = buildPokemon(gen, attacker);
  } catch {
    return attacker.moves.map((m) => emptyEntry(m.name));
  }
  const field = new Field({
    gameType,
    weather: weather || undefined,
    terrain: terrain || undefined,
    attackerSide,
    defenderSide,
  });
  return attacker.moves.map((slot) => {
    if (!slot.name) return emptyEntry('');
    try {
      const move = new Move(gen, slot.name, {
        ability: attacker.ability || undefined,
        item: attacker.item || undefined,
        species: attacker.species,
        overrides: getChampionsCalcMoveOverride(slot.name, regulation),
      });
      return {
        ...emptyEntry(slot.name),
        moveType: calculate(gen, pokemon, pokemon, move, field).move.type,
      };
    } catch {
      return emptyEntry(slot.name);
    }
  });
}

/**
 * `regulation` scopes the Champions move overrides
 * (championsRegulationPatches.ts). It defaults to the latest regulation only
 * so the engine's many fixture-style tests stay terse; useDamageCalc always
 * passes the calc's selected regulationId.
 */
export function computeSideResults(
  gen: Generation,
  attacker: CalcPokemonState,
  defender: CalcPokemonState,
  attackerSide: CalcSideConditions,
  defenderSide: CalcSideConditions,
  gameType: GameType,
  weather: Weather | '',
  terrain: Terrain | '',
  regulation: RegulationId = LATEST_REGULATION_ID,
): CalcMoveResultEntry[] {
  if (!attacker.species) {
    return attacker.moves.map((m) => emptyEntry(m.name));
  }
  if (!defender.species) {
    return computeMoveTypesOnly(
      gen,
      attacker,
      attackerSide,
      defenderSide,
      gameType,
      weather,
      terrain,
      regulation,
    );
  }

  let atkPokemon: InstanceType<typeof Pokemon>;
  let defPokemon: InstanceType<typeof Pokemon>;
  try {
    atkPokemon = buildPokemon(gen, attacker);
    defPokemon = buildPokemon(gen, defender);
  } catch (err) {
    return attacker.moves.map((m) => errorEntry(m.name, err));
  }

  const field = new Field({
    gameType,
    weather: weather || undefined,
    terrain: terrain || undefined,
    attackerSide,
    defenderSide,
  });

  return attacker.moves.map((slot) => {
    if (!slot.name) return emptyEntry('');
    const multihitRange = getMultihitRange(gen, slot.name);
    try {
      const move = new Move(gen, slot.name, {
        ability: attacker.ability || undefined,
        item: attacker.item || undefined,
        species: attacker.species,
        isCrit: slot.isCrit,
        hits: slot.hits,
        overrides: getChampionsCalcMoveOverride(slot.name, regulation),
      });
      const result = calculate(gen, atkPokemon, defPokemon, move, field);
      // calculate() resolves the type on its own clone of the move (gen789.js), so read it from result.move.
      const withType = (entry: CalcMoveResultEntry): CalcMoveResultEntry => ({
        ...entry,
        moveType: result.move.type,
      });
      const range = result.range();
      if (isFullyBlocked(range, move.category)) {
        return withType(
          blockedEntry(
            slot.name,
            range,
            attacker.species,
            defender.species,
            result.rawDesc.defenderAbility,
          ),
        );
      }
      const maxHP = defPokemon.maxHP();

      const isContact = !!gen.moves.get(toID(slot.name))?.flags?.contact;
      const attackerEffect = getChampionsAbilityDamageEffect(normalizeNameForAPI(attacker.ability));
      const defenderEffect = getChampionsAbilityDamageEffect(normalizeNameForAPI(defender.ability));
      let multiplier = 1;
      const descParts: string[] = [];
      if (
        defenderSide.isProtected &&
        isContact &&
        attackerEffect?.throughProtectMultiplier != null
      ) {
        multiplier *= attackerEffect.throughProtectMultiplier;
        descParts.push(
          `${attacker.species}'s ${slot.name} hits through ${defender.species}'s Protect for ` +
            `${Math.round(attackerEffect.throughProtectMultiplier * 100)}% damage (${attacker.ability})`,
        );
      }
      if (isContact && defenderEffect?.contactDamageTakenMultiplier != null) {
        multiplier *= defenderEffect.contactDamageTakenMultiplier;
        descParts.push(
          `${defender.species}'s ${defender.ability} reduces the damage from ${slot.name} to ` +
            `${Math.round(defenderEffect.contactDamageTakenMultiplier * 100)}%`,
        );
      }
      if (descParts.length > 0) {
        const adjustedRange: [number, number] = [
          Math.floor(range[0] * multiplier),
          Math.floor(range[1] * multiplier),
        ];
        const adjustedDamages = [
          ...new Set(flattenDamage(result.damage).map((d) => Math.floor(d * multiplier))),
        ].sort((a, b) => a - b);
        return withType(
          adjustedEntry(
            slot.name,
            adjustedRange,
            adjustedDamages,
            maxHP,
            multihitRange,
            multihitRange ? move.hits : null,
            descParts.join(' '),
          ),
        );
      }

      const percent = `${((range[0] / maxHP) * 100).toFixed(1)} - ${((range[1] / maxHP) * 100).toFixed(1)}%`;
      return {
        moveName: slot.name,
        percent,
        desc: convertDescEvsToSps(result.desc()),
        range,
        kochanceText: result.kochance().text,
        possibleDamages: [...new Set(flattenDamage(result.damage))].sort((a, b) => a - b),
        errorMessage: null,
        multihitRange,
        effectiveHits: multihitRange ? move.hits : null,
        moveType: result.move.type,
      };
    } catch (err) {
      return errorEntry(slot.name, err);
    }
  });
}
