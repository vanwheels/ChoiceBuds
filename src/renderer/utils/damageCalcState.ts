/**
 * Damage Calc state shapes - the Pokemon/side/field state the calc edits,
 * its blank defaults, the field option lists, and the small per-name lookups
 * (move slug matching, move type, nature effect) the calc UI reads off that
 * state. Pure, no React; see damageCalcEngine.ts for how the pieces fit.
 */

import { Move, toID } from '@smogon/calc';
import type {
  StatsTable,
  GameType,
  Weather,
  Terrain,
  NatureName,
  GenderName,
  StatusName,
  Generation,
  StatID,
  TypeName,
} from '@smogon/calc/dist/data/interface';
import { getChampionsCalcMoveOverride } from '../config/championsMoveOverrides';
import type { RegulationId } from './pokemonRules';

const MOVE_SLOT_COUNT = 4;

const ZERO_STATS: StatsTable = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

// 'Hail' omitted - Gen 9 replaced it game-wide with 'Snow' (Ice Body/Snow
// Warning etc. key off Snow, not Hail), so it's never a real Gen 9 state.
// Harsh Sunshine/Heavy Rain/Strong Winds omitted - they only come from
// Primal Groudon/Kyogre and Mega Rayquaza, none of which are in Champions.
export const WEATHER_OPTIONS: Weather[] = ['Sun', 'Rain', 'Sand', 'Snow'];
export const TERRAIN_OPTIONS: Terrain[] = ['Electric', 'Grassy', 'Psychic', 'Misty'];
export const STATUS_OPTIONS: StatusName[] = ['slp', 'psn', 'brn', 'frz', 'par', 'tox'];
export const STATUS_LABELS: Record<StatusName, string> = {
  slp: 'Asleep',
  psn: 'Poisoned',
  brn: 'Burned',
  frz: 'Frozen',
  par: 'Paralyzed',
  tox: 'Badly Poisoned',
};
export const GENDER_OPTIONS: GenderName[] = ['M', 'F', 'N'];

/** Comparable form for matching PokeAPI's lowercase-hyphenated move slugs
 * (e.g. "flare-blitz") against @smogon/calc's Title Case names ("Flare Blitz"). */
export function normalizeMoveSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/**
 * A move's type as the calc will actually use it (Champions type overrides
 * for `regulation` applied), for type-coloring move rows. Null for an
 * empty/unknown name.
 */
export function getCalcMoveType(
  gen: Generation,
  moveName: string,
  regulation: RegulationId,
): string | null {
  if (!moveName) return null;
  try {
    return new Move(gen, moveName, {
      overrides: getChampionsCalcMoveOverride(moveName, regulation),
    }).type;
  } catch {
    return null;
  }
}

/**
 * Which stat a nature boosts/lowers (both undefined for a genuinely neutral
 * nature - Hardy/Docile/Serious/Bashful/Quirky). @smogon/calc's own Nature
 * data always sets both `plus`/`minus` to a StatID even for these, using the
 * SAME stat for both as its way of encoding "no effect" - a plus===minus
 * match is filtered out here rather than shown as simultaneously boosted
 * and lowered. Powers the nature color-coding on CalcStatRows.tsx.
 */
export interface NatureStatEffect {
  plus?: StatID;
  minus?: StatID;
}
export function getNatureStatEffect(gen: Generation, natureName: NatureName): NatureStatEffect {
  const nature = gen.natures.get(toID(natureName));
  if (!nature || nature.plus === nature.minus) return {};
  return { plus: nature.plus, minus: nature.minus };
}

export interface CalcMoveSlot {
  name: string;
  isCrit: boolean;
  /** Explicit hit count for multi-hit moves - undefined lets the engine use its own default (see getMultihitRange) */
  hits?: number;
}

/** A blank 4-slot move grid shape, usable without going through a whole `defaultPokemonState()`. */
export function defaultMoveSlots(): CalcMoveSlot[] {
  return Array.from({ length: MOVE_SLOT_COUNT }, () => ({ name: '', isCrit: false }));
}

export interface CalcPokemonState {
  species: string;
  gender: GenderName | '';
  level: number;
  item: string;
  ability: string;
  nature: NatureName;
  status: StatusName | '';
  sps: StatsTable;
  boosts: StatsTable;
  /** Flat current HP; null = full HP. % is derived from this (see calcCurrentHp.ts). */
  curHp: number | null;
  moves: CalcMoveSlot[];
  /**
   * The Pokemon's current typing when changed mid-battle (Soak, Protean,
   * Burn Up...); null = the species' own typing. One or two types, or
   * `['???']` for Typeless. Cleared by a species change (useCalcState).
   */
  typeOverride: TypeName[] | null;
}

export function defaultPokemonState(): CalcPokemonState {
  return {
    species: '',
    gender: '',
    level: 50,
    item: '',
    ability: '',
    nature: 'Hardy',
    status: '',
    sps: { ...ZERO_STATS },
    boosts: { ...ZERO_STATS },
    curHp: null,
    moves: defaultMoveSlots(),
    typeOverride: null,
  };
}

export interface CalcSideConditions {
  spikes: number;
  isReflect: boolean;
  isLightScreen: boolean;
  isAuroraVeil: boolean;
  isFriendGuard: boolean;
  isHelpingHand: boolean;
  isSR: boolean;
  isTailwind: boolean;
  isProtected: boolean;
  isSeeded: boolean;
  isSaltCured: boolean;
  isFlowerGift: boolean;
  isBattery: boolean;
  isPowerSpot: boolean;
  isSteelySpirit: boolean;
  /**
   * This side's Pokemon has an activated Flash Fire boost (1.5x attack on
   * Fire moves). Kept as a side status, not read off the ability, because the
   * boost persists after Mega Evolving into a form without Flash Fire
   * (Houndoom, Heatran) and, in Champions, stacks with Mega Houndoom's Solar
   * Power. Honored by the patched @smogon/calc (patches/@smogon+calc+*.patch).
   */
  isFlashFire: boolean;
}

/** All side conditions off - also the default `side` for callers of
 * computeBoostedStats that don't track a side. */
export function defaultSideConditions(): CalcSideConditions {
  return {
    spikes: 0,
    isReflect: false,
    isLightScreen: false,
    isAuroraVeil: false,
    isFriendGuard: false,
    isHelpingHand: false,
    isSR: false,
    isTailwind: false,
    isProtected: false,
    isSeeded: false,
    isSaltCured: false,
    isFlowerGift: false,
    isBattery: false,
    isPowerSpot: false,
    isSteelySpirit: false,
    isFlashFire: false,
  };
}

export interface CalcFieldState {
  gameType: GameType;
  weather: Weather | '';
  terrain: Terrain | '';
  pokemon1Side: CalcSideConditions;
  pokemon2Side: CalcSideConditions;
}

export function defaultFieldState(): CalcFieldState {
  return {
    gameType: 'Doubles',
    weather: '',
    terrain: '',
    pokemon1Side: defaultSideConditions(),
    pokemon2Side: defaultSideConditions(),
  };
}
