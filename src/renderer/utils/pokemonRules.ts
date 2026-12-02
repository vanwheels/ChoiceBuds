/**
 * Dynamic ruleset/regulation validation for the Pokémon Champions legality
 * engine. The per-regulation species allowlists, and the sourcing notes for
 * them, live in config/regulationRosters.ts.
 *
 * Both regulation pages explicitly list no banned/restricted items or moves -
 * legality in this format is species-based only, which is why
 * validateMoveLegality/validateItemLegality below are pass-throughs.
 *
 * Distinct from config/pokemonRules.ts, which is the existing static
 * gender-rule table used by the Showdown parser - unrelated concern, kept
 * separate rather than overloaded into the same file.
 */
import type { RegulationLabel } from '../types/pokemon';
import {
  REG_MA_SPECIES,
  REG_MB_ADDED_SPECIES,
  REG_MC_ADDED_SPECIES,
  REG_MD_ADDED_SPECIES,
} from '../config/regulationRosters';

export type RegulationId = 'REG-MA' | 'REG-MB' | 'REG-MC' | 'REG-MD';

/** Every regulation the app knows about, in display order - drives the regulation-picker dropdown */
export const ALL_REGULATION_IDS: RegulationId[] = ['REG-MA', 'REG-MB', 'REG-MC', 'REG-MD'];

/**
 * The most recently added regulation - the roster useInitialSync.ts/
 * useUsageSync.ts bulk-sync against, since both want "everything currently
 * legal," not one specific regulation. Derived from ALL_REGULATION_IDS
 * (rather than a second hardcoded literal) so there's exactly one place to
 * touch when the next regulation ships.
 */
export const LATEST_REGULATION_ID: RegulationId = ALL_REGULATION_IDS[ALL_REGULATION_IDS.length - 1];

/**
 * Whether `regulation` is `since` or a later one, by ALL_REGULATION_IDS
 * order. Decides whether a dated balance patch
 * (config/championsRegulationPatches.ts) applies to a given regulation.
 * An unrecognised regulation counts as the latest: a team saved with an
 * unknown `format` reaches here as `toRegulationId`'s runtime `undefined`,
 * and indexOf's -1 would otherwise pin it to the oldest balance.
 */
export function isRegulationAtOrAfter(regulation: RegulationId, since: RegulationId): boolean {
  const index = ALL_REGULATION_IDS.indexOf(regulation);
  const effective = index === -1 ? ALL_REGULATION_IDS.length - 1 : index;
  return effective >= ALL_REGULATION_IDS.indexOf(since);
}

/**
 * The regulation a team surface's balance data should follow: its own
 * `format` when that's a known regulation, otherwise the latest. Accepts a
 * plain string because public-profile teams carry `format` unvalidated.
 */
export function regulationForFormat(format: string | undefined): RegulationId {
  return format && isRegulationLabel(format) ? toRegulationId(format) : LATEST_REGULATION_ID;
}

export interface ChampionsRuleset {
  id: RegulationId;
  allowedSpecies: string[]; // lowercase-hyphenated base species slugs
  allowedMoves: string[]; // unused by validateMoveLegality - see file header
  allowedItems: string[]; // unused by validateItemLegality - see file header
}

export function normalizeSlug(value: string): string {
  return value.toLowerCase().trim().replace(/['']/g, '').replace(/[.]/g, '').replace(/\s+/g, '-');
}

/**
 * Meowstic/Basculegion/Indeedee are modeled as PokeAPI-style "-male"/"-female"
 * slugs in REG_MA_SPECIES/REG_MC_ADDED_SPECIES (matching the species roster's
 * naming and services/pokeapi.ts's normalizeSpeciesForAPI), but Showdown
 * import text and manual entry use "-F"/"-M"/bare-name conventions instead
 * (see config/pokemonRules.ts's GENDERED_FORM_VARIANTS). Canonicalize both
 * spellings to the same slug before checking legality. Indeedee was added
 * here alongside REG_MC_ADDED_SPECIES's own indeedee-male/indeedee-female
 * entries (Reg M-C) - without it, a bare "Indeedee" or "Indeedee-F" import
 * would silently fail legality despite the species being roster-legal.
 * Oinkologne is the 4th species this same gender-divergence applies to per
 * normalizeSpeciesForAPI, but isn't Champions-legal in any regulation yet,
 * so it's left off this list until it is.
 */
const GENDER_DIVERGENT_BASE_SPECIES = ['basculegion', 'meowstic', 'indeedee'];

function canonicalizeGenderDivergentSlug(slug: string): string {
  for (const base of GENDER_DIVERGENT_BASE_SPECIES) {
    if (slug === base || slug === `${base}-m`) return `${base}-male`;
    if (slug === `${base}-f`) return `${base}-female`;
  }
  return slug;
}

/**
 * Squawkabilly is the one species on the roster with purely cosmetic form
 * variance (per REG_MC_ADDED_SPECIES's own comment above) where PokeAPI still
 * models each color as its own pokemon resource (squawkabilly-{green,blue,
 * yellow,white}-plumage - no bare "squawkabilly" resource at all, same class
 * of gap as Mimikyu/Gourgeist/etc. above). Collapse any of the 4 roster slugs
 * back to the single 'squawkabilly' legality entry rather than listing all 4,
 * since none of them differ in stats/ability the way Gourgeist's or
 * Lycanroc's varieties do.
 */
const SQUAWKABILLY_PLUMAGE_RE = /^squawkabilly-(green|blue|yellow|white)-plumage$/;

function canonicalizeCosmeticVariantSlug(slug: string): string {
  return SQUAWKABILLY_PLUMAGE_RE.test(slug) ? 'squawkabilly' : slug;
}

const REG_MA_SPECIES_SET = new Set(REG_MA_SPECIES.map(normalizeSlug));
const REG_MB_SPECIES_SET = new Set([...REG_MA_SPECIES, ...REG_MB_ADDED_SPECIES].map(normalizeSlug));
const REG_MC_SPECIES_SET = new Set(
  [...REG_MA_SPECIES, ...REG_MB_ADDED_SPECIES, ...REG_MC_ADDED_SPECIES].map(normalizeSlug),
);
const REG_MD_SPECIES_SET = new Set([
  ...REG_MC_SPECIES_SET,
  ...REG_MD_ADDED_SPECIES.map(normalizeSlug),
]);

export const CHAMPIONS_RULESETS: Record<RegulationId, ChampionsRuleset> = {
  'REG-MA': {
    id: 'REG-MA',
    allowedSpecies: [...REG_MA_SPECIES_SET],
    allowedMoves: [],
    allowedItems: [],
  },
  'REG-MB': {
    id: 'REG-MB',
    allowedSpecies: [...REG_MB_SPECIES_SET],
    allowedMoves: [],
    allowedItems: [],
  },
  'REG-MC': {
    id: 'REG-MC',
    allowedSpecies: [...REG_MC_SPECIES_SET],
    allowedMoves: [],
    allowedItems: [],
  },
  'REG-MD': {
    id: 'REG-MD',
    allowedSpecies: [...REG_MD_SPECIES_SET],
    allowedMoves: [],
    allowedItems: [],
  },
};

/** Human-readable label matching the app's existing `Team.format` convention */
const REGULATION_LABEL: Record<RegulationId, RegulationLabel> = {
  'REG-MA': 'Reg M-A',
  'REG-MB': 'Reg M-B',
  'REG-MC': 'Reg M-C',
  'REG-MD': 'Reg M-D',
};

export function getRegulationLabel(rulesetId: RegulationId): RegulationLabel {
  return REGULATION_LABEL[rulesetId];
}

const LABEL_TO_REGULATION_ID: Record<RegulationLabel, RegulationId> = {
  'Reg M-A': 'REG-MA',
  'Reg M-B': 'REG-MB',
  'Reg M-C': 'REG-MC',
  'Reg M-D': 'REG-MD',
};

/** Bridges the app's existing `Team.format` field to a RegulationId */
export function toRegulationId(format: RegulationLabel): RegulationId {
  return LABEL_TO_REGULATION_ID[format];
}

/**
 * Narrows an arbitrary string (e.g. a public profile's `PublicTeam.format`,
 * which the Worker serves as plain `string`) down to a real `RegulationLabel`
 * - used when rebuilding a `Team` from data that didn't originate from this
 * app's own Format dropdown.
 */
export function isRegulationLabel(format: string): format is RegulationLabel {
  return format in LABEL_TO_REGULATION_ID;
}

export function getRuleset(rulesetId: RegulationId): ChampionsRuleset {
  return CHAMPIONS_RULESETS[rulesetId];
}

const SPECIES_SET_BY_REGULATION: Record<RegulationId, Set<string>> = {
  'REG-MA': REG_MA_SPECIES_SET,
  'REG-MB': REG_MB_SPECIES_SET,
  'REG-MC': REG_MC_SPECIES_SET,
  'REG-MD': REG_MD_SPECIES_SET,
};

/**
 * Real species-legality check against the sourced "Newly Useable Pokémon"
 * allowlist for the given regulation (each later regulation is a superset of
 * the previous one - REG-MB adds to REG-MA, REG-MC to REG-MB, REG-MD to REG-MC).
 */
export function validateSpeciesLegality(speciesId: string, rulesetId: RegulationId): boolean {
  const normalized = canonicalizeCosmeticVariantSlug(
    canonicalizeGenderDivergentSlug(normalizeSlug(speciesId)),
  );
  return SPECIES_SET_BY_REGULATION[rulesetId].has(normalized);
}

/**
 * Both regulation pages list no banned/restricted moves - legality here is
 * species-based only (above). This validates the move NAME is a real,
 * well-formed slug (i.e. actually came from the real learnset pipeline) and
 * passes everything else through as legal, logging anything malformed.
 */
export function validateMoveLegality(moveName: string, rulesetId: RegulationId): boolean {
  const normalized = normalizeSlug(moveName);
  if (!normalized || !/^[a-z0-9-]+$/.test(normalized)) {
    console.warn(
      `[pokemonRules] Non-standard move "${moveName}" could not be validated against ${rulesetId}`,
    );
    return false;
  }
  return true;
}

/**
 * Same rationale as validateMoveLegality: both regulation pages list no
 * banned/restricted items, so this only validates the item is a real,
 * well-formed slug rather than checking it against a ban list.
 */
export function validateItemLegality(itemName: string, rulesetId: RegulationId): boolean {
  const normalized = normalizeSlug(itemName);
  if (!normalized || !/^[a-z0-9-]+$/.test(normalized)) {
    console.warn(
      `[pokemonRules] Non-standard item "${itemName}" could not be validated against ${rulesetId}`,
    );
    return false;
  }
  return true;
}
