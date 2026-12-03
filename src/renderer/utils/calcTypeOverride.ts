/**
 * calcTypeOverride.ts - Pick rules for the calc's Type row
 * (components/calc/CalcTypeOverride.tsx). A typing here is the same
 * `TypeName[]` that CalcPokemonState.typeOverride stores and
 * damageCalcStats.ts's toCalcTypes feeds to @smogon/calc.
 */

import type { TypeName } from '@smogon/calc/dist/data/interface';
import { ALL_TYPES } from '../config/typeEffectiveness';

/** @smogon/calc's typeless type: Burn Up/Double Shock on a mono type. Neutral to every attacking type. */
export const TYPELESS: TypeName = '???';

/** The 18 types in config/typeEffectiveness.ts's order, capitalized as @smogon/calc names them. */
export const CALC_TYPES: TypeName[] = ALL_TYPES.map(
  (t) => (t[0].toUpperCase() + t.slice(1)) as TypeName,
);

/**
 * Sets Type 1. Typeless is only offered as a whole typing, so it drops
 * Type 2; any other pick keeps Type 2 unless it would duplicate Type 1.
 */
export function pickType1(current: TypeName[], type1: TypeName): TypeName[] {
  if (type1 === TYPELESS) return [TYPELESS];
  const type2 = current[0] === TYPELESS ? undefined : current[1];
  return type2 && type2 !== type1 ? [type1, type2] : [type1];
}

/** Sets Type 2 (null = None). No-op while Typeless, where Type 2 is disabled. */
export function pickType2(current: TypeName[], type2: TypeName | null): TypeName[] {
  const type1 = current[0];
  if (type1 === TYPELESS) return current;
  return type2 && type2 !== type1 ? [type1, type2] : [type1];
}

/** Type 2's choices besides None: every type but Type 1, none at all while Typeless. */
export function type2Options(type1: TypeName): TypeName[] {
  return type1 === TYPELESS ? [] : CALC_TYPES.filter((t) => t !== type1);
}

/**
 * The override to store for a picked typing: null when it's the species'
 * own typing (in any order, since slot order doesn't change damage), so
 * picking the original back clears the "overridden" outline instead of
 * leaving a no-op override behind.
 */
export function resolveTypeOverride(
  picked: TypeName[],
  speciesTypes: TypeName[] | null,
): TypeName[] | null {
  if (!speciesTypes) return picked;
  const same =
    picked.length === speciesTypes.length && picked.every((t) => speciesTypes.includes(t));
  return same ? null : picked;
}

/** "Fire/Flying", or "Typeless" for the typeless type. */
export function formatTyping(types: TypeName[]): string {
  return types.map(typeLabel).join('/');
}

/** A single type's display name. */
export function typeLabel(type: TypeName): string {
  return type === TYPELESS ? 'Typeless' : type;
}
