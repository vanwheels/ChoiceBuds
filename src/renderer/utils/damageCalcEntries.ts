/**
 * Damage Calc result entries - the per-move result shape the calc renders
 * and the builders computeSideResults (damageCalcEngine.ts) assembles it
 * with, including the fixes for @smogon/calc text that would be wrong or
 * throw for this app (fully blocked moves, Champions-scaled damage, EV
 * mentions shown as SPs). Pure, no React.
 */

import { toID } from '@smogon/calc';
import type { Generation } from '@smogon/calc/dist/data/interface';
import { evToSp } from './championsStats';

export interface CalcMoveResultEntry {
  moveName: string;
  percent: string | null;
  desc: string | null;
  range: [number, number] | null;
  kochanceText: string | null;
  possibleDamages: number[];
  errorMessage: string | null;
  /** [min, max] selectable hit count if this move hits multiple times, else null */
  multihitRange: [number, number] | null;
  /** The hit count actually used for this result (engine default if the slot didn't set one) */
  effectiveHits: number | null;
  /** The type calculate() actually used (Weather Ball, -ate abilities, etc. resolved); absent when no calc ran, so callers fall back to the static `getCalcMoveType`. */
  moveType?: string;
}

export function emptyEntry(moveName: string): CalcMoveResultEntry {
  return {
    moveName,
    percent: null,
    desc: null,
    range: null,
    kochanceText: null,
    possibleDamages: [],
    errorMessage: null,
    multihitRange: null,
    effectiveHits: null,
  };
}

export function errorEntry(moveName: string, err: unknown): CalcMoveResultEntry {
  return {
    moveName,
    percent: null,
    desc: null,
    range: null,
    kochanceText: null,
    possibleDamages: [],
    errorMessage:
      err instanceof Error ? err.message : 'Unable to calculate damage for this matchup',
    multihitRange: null,
    effectiveHits: null,
  };
}

/**
 * `@smogon/calc`'s own `result.desc()`/`result.kochance()` throw
 * ("damage[damage.length - 1] === 0.") whenever a damage-category move's
 * range comes back fully [0, 0] - true for every ability-block case its
 * bundled Gen 9 mechanics already zero out (Levitate, Wonder Guard, Flash
 * Fire, etc. - see gen789.js) and also plain type immunity with no ability
 * involved. Status moves never hit this (desc.js short-circuits on
 * move.category === 'Status' before the throwing path), so this only needs
 * to guard damage-category moves. Building the message from `rawDesc`
 * (populated even when `desc()` itself would throw) avoids a second config
 * table - `defenderAbility` is only set when an ability caused the block, so
 * a plain type immunity falls back to a type-immunity phrasing instead.
 */
export function isFullyBlocked(range: [number, number], category: string): boolean {
  return category !== 'Status' && range[0] === 0 && range[1] === 0;
}

export function blockedEntry(
  moveName: string,
  range: [number, number],
  attackerName: string,
  defenderName: string,
  defenderAbility: string | undefined,
): CalcMoveResultEntry {
  const desc = defenderAbility
    ? `${attackerName}'s ${moveName} is blocked by ${defenderName}'s ${defenderAbility}`
    : `${attackerName}'s ${moveName} does not affect ${defenderName}`;
  return {
    moveName,
    percent: '0.0 - 0.0%',
    desc,
    range,
    kochanceText: null,
    possibleDamages: [0],
    errorMessage: null,
    multihitRange: null,
    effectiveHits: null,
  };
}

/**
 * `result.desc()`/`result.kochance()` compute their text from
 * `@smogon/calc`'s own internal (un-scaled) numbers, so once a Champions
 * ability damage effect (see championsAbilityDamageEffects.ts) scales
 * `range`/`possibleDamages` ourselves, those two strings would describe the
 * wrong number if left alone. Same fix shape as `blockedEntry()` above -
 * hand-written `desc`, `kochanceText` dropped rather than left stale.
 */
export function adjustedEntry(
  moveName: string,
  range: [number, number],
  possibleDamages: number[],
  maxHP: number,
  multihitRange: [number, number] | null,
  effectiveHits: number | null,
  desc: string,
): CalcMoveResultEntry {
  const percent = `${((range[0] / maxHP) * 100).toFixed(1)} - ${((range[1] / maxHP) * 100).toFixed(1)}%`;
  return {
    moveName,
    percent,
    desc,
    range,
    kochanceText: null,
    possibleDamages,
    errorMessage: null,
    multihitRange,
    effectiveHits,
  };
}

/**
 * `result.desc()`'s EV mentions ("232 HP", "160+ Def", "256+ Atk") are built
 * by @smogon/calc's own getStatDescriptionText from `pokemon.evs[stat]` -
 * always this app's SP*8 (see spsToEvs in championsStats.ts), since
 * @smogon/calc has no native SP concept. Champions itself has no EV concept
 * at all, so showing that EV number verbatim (as the real calc's Result
 * section does) is wrong for this app - divides each back down to its
 * native SP by 8 (evToSp), same conversion boundary spsToEvs crosses in the
 * other direction. Matches only the six stat abbreviations so move-BP
 * mentions ("120 BP") and other digit/word pairs in the description are
 * left untouched.
 */
const EV_STAT_PATTERN = /(\d+)([+-]?)( (?:HP|Atk|Def|SpA|SpD|Spe))\b/g;

export function convertDescEvsToSps(desc: string): string {
  return desc.replace(
    EV_STAT_PATTERN,
    (_match, evs: string, sign: string, statPart: string) =>
      `${evToSp(Number(evs))}${sign}${statPart}`,
  );
}

export function flattenDamage(damage: number | number[] | number[][]): number[] {
  if (typeof damage === 'number') return [damage];
  if (damage.length > 0 && Array.isArray(damage[0])) return (damage as number[][]).flat();
  return damage as number[];
}

/**
 * A move's own base data (not the constructed Move instance, which always
 * resolves to a single concrete .hits) exposes "multihit" as: undefined (not
 * multi-hit), a plain number (a fixed hit count, e.g. Triple Axel/Population
 * Bomb - treated as a 1..N pick range so a partial connect can be modeled),
 * or a [min, max] tuple (e.g. Bullet Seed 2-5).
 */
export function getMultihitRange(gen: Generation, moveName: string): [number, number] | null {
  const moveData = gen.moves.get(toID(moveName));
  const multihit = moveData?.multihit;
  if (multihit === undefined) return null;
  if (typeof multihit === 'number') return [1, multihit];
  return [multihit[0], multihit[1]];
}
