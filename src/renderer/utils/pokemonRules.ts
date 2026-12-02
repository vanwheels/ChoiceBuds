/**
 * Dynamic ruleset/regulation validation for the Pokémon Champions legality
 * engine. The per-regulation species allowlists, and the sourcing notes for
 * them, live in config/regulationRosters.ts.
 *
 * No regulation page lists banned/restricted moves, so validateMoveLegality
 * below is a pass-through. Items are a positive allowlist like species: each
 * regulation's pool is what it and earlier regulations added (tables and
 * sources in config/regulationItems.ts).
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
  REG_MD_ADDED_FORMS,
} from '../config/regulationRosters';
import {
  REG_MB_ADDED_HOLD_ITEMS,
  REG_MB_ADDED_MEGA_STONES,
  REG_MC_ADDED_HOLD_ITEMS,
  REG_MC_ADDED_MEGA_STONES,
  REG_MD_ADDED_HOLD_ITEMS,
  REG_MD_ADDED_MEGA_STONES,
} from '../config/regulationItems';
import { VGC_ITEMS } from '../config/vgcData';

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
  allowedItems: string[]; // display names, cumulative - see getLegalItems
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
 *
 * Pyroar is the inverse case: gender is cosmetic, but the roster holds
 * PokeAPI's 'pyroar-male' resource rather than a bare slug, so bare Showdown
 * "Pyroar" and every gendered spelling collapse onto that one entry. Unlike
 * GENDER_DIVERGENT_BASE_SPECIES, a female Pyroar must not map to a
 * "-female" slug the roster lacks.
 */
/**
 * Showdown form names whose PokeAPI resource (the roster's legality slug) is
 * spelled differently. Same mapping as services/pokeapi.ts's
 * normalizeSpeciesForAPI; without it a "Greninja-Bond" import fails legality.
 */
const SHOWDOWN_FORM_TO_ROSTER_SLUG: Record<string, string> = {
  'greninja-bond': 'greninja-battle-bond',
};

const SQUAWKABILLY_PLUMAGE_RE = /^squawkabilly-(green|blue|yellow|white)-plumage$/;
const PYROAR_SPELLING_RE = /^pyroar(-(m|f|male|female))?$/;

function canonicalizeCosmeticVariantSlug(slug: string): string {
  if (SQUAWKABILLY_PLUMAGE_RE.test(slug)) return 'squawkabilly';
  if (PYROAR_SPELLING_RE.test(slug)) return 'pyroar-male';
  return slug;
}

const REG_MA_SPECIES_SET = new Set(REG_MA_SPECIES.map(normalizeSlug));
const REG_MB_SPECIES_SET = new Set([...REG_MA_SPECIES, ...REG_MB_ADDED_SPECIES].map(normalizeSlug));
const REG_MC_SPECIES_SET = new Set(
  [...REG_MA_SPECIES, ...REG_MB_ADDED_SPECIES, ...REG_MC_ADDED_SPECIES].map(normalizeSlug),
);
const REG_MD_SPECIES_SET = new Set([
  ...REG_MC_SPECIES_SET,
  ...[...REG_MD_ADDED_SPECIES, ...REG_MD_ADDED_FORMS].map(normalizeSlug),
]);

/**
 * Items each regulation added. M-A's entry is the remainder of vgcData.ts's
 * pool, per config/regulationItems.ts's header.
 */
const LATER_ADDED_ITEMS: readonly string[][] = [
  [...REG_MB_ADDED_HOLD_ITEMS, ...REG_MB_ADDED_MEGA_STONES],
  [...REG_MC_ADDED_HOLD_ITEMS, ...REG_MC_ADDED_MEGA_STONES],
  [...REG_MD_ADDED_HOLD_ITEMS, ...REG_MD_ADDED_MEGA_STONES],
];
const LATER_ADDED_ITEM_SLUGS = new Set(LATER_ADDED_ITEMS.flat().map(normalizeSlug));
const ITEMS_ADDED_BY_REGULATION: readonly (readonly string[])[] = [
  VGC_ITEMS.filter((name) => !LATER_ADDED_ITEM_SLUGS.has(normalizeSlug(name))),
  ...LATER_ADDED_ITEMS,
];

/** Cumulative legal item display names, indexed like ALL_REGULATION_IDS. */
const LEGAL_ITEMS_BY_INDEX: string[][] = ITEMS_ADDED_BY_REGULATION.map((_, index) =>
  ITEMS_ADDED_BY_REGULATION.slice(0, index + 1).flat(),
);
const LEGAL_ITEMS: Record<RegulationId, string[]> = {
  'REG-MA': LEGAL_ITEMS_BY_INDEX[0],
  'REG-MB': LEGAL_ITEMS_BY_INDEX[1],
  'REG-MC': LEGAL_ITEMS_BY_INDEX[2],
  'REG-MD': LEGAL_ITEMS_BY_INDEX[3],
};
const LEGAL_ITEM_SLUGS: Record<RegulationId, Set<string>> = {
  'REG-MA': new Set(LEGAL_ITEMS['REG-MA'].map(normalizeSlug)),
  'REG-MB': new Set(LEGAL_ITEMS['REG-MB'].map(normalizeSlug)),
  'REG-MC': new Set(LEGAL_ITEMS['REG-MC'].map(normalizeSlug)),
  'REG-MD': new Set(LEGAL_ITEMS['REG-MD'].map(normalizeSlug)),
};

/**
 * Every item legal in `rulesetId` (hold items, Mega Stones, berries), as
 * display names.
 */
export function getLegalItems(rulesetId: RegulationId): readonly string[] {
  return LEGAL_ITEMS[rulesetId];
}

export const CHAMPIONS_RULESETS: Record<RegulationId, ChampionsRuleset> = {
  'REG-MA': {
    id: 'REG-MA',
    allowedSpecies: [...REG_MA_SPECIES_SET],
    allowedMoves: [],
    allowedItems: [...LEGAL_ITEMS['REG-MA']],
  },
  'REG-MB': {
    id: 'REG-MB',
    allowedSpecies: [...REG_MB_SPECIES_SET],
    allowedMoves: [],
    allowedItems: [...LEGAL_ITEMS['REG-MB']],
  },
  'REG-MC': {
    id: 'REG-MC',
    allowedSpecies: [...REG_MC_SPECIES_SET],
    allowedMoves: [],
    allowedItems: [...LEGAL_ITEMS['REG-MC']],
  },
  'REG-MD': {
    id: 'REG-MD',
    allowedSpecies: [...REG_MD_SPECIES_SET],
    allowedMoves: [],
    allowedItems: [...LEGAL_ITEMS['REG-MD']],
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
  const slug = normalizeSlug(speciesId);
  const normalized = canonicalizeCosmeticVariantSlug(
    canonicalizeGenderDivergentSlug(SHOWDOWN_FORM_TO_ROSTER_SLUG[slug] ?? slug),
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
 * Whether `itemName` (display name or slug, any casing) is in the
 * regulation's cumulative item pool from config/regulationItems.ts. An item
 * outside every regulation's pool (e.g. Safety Goggles, which isn't in
 * Champions at all) is illegal everywhere.
 */
export function validateItemLegality(itemName: string, rulesetId: RegulationId): boolean {
  return LEGAL_ITEM_SLUGS[rulesetId].has(normalizeSlug(itemName));
}
