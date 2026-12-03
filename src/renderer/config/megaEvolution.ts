/**
 * Mega Evolution lookups over the stone tables in ./megaEvolutionData.ts.
 * The tables are re-exported here so callers import from one place.
 */
import { MEGA_FORMS } from './megaEvolutionData';

export { MEGA_STONE_TO_SPECIES, MEGA_FORMS } from './megaEvolutionData';
export type { MegaForm } from './megaEvolutionData';

/**
 * Showdown and @smogon/calc name Curly Tatsugiri bare "Tatsugiri", but the
 * stone tables use PokeAPI's `tatsugiri-curly` (there's no bare PokeAPI
 * resource). Without this, a Showdown import holding Tatsugirinite never
 * finds its Mega.
 */
const MEGA_BASE_SPECIES_ALIASES: Record<string, string> = {
  tatsugiri: 'tatsugiri-curly',
  // Battle Bond Greninja (Reg M-D) holds Greninjite like base Greninja and
  // becomes the same Mega Greninja; both spellings (Showdown, PokeAPI) reach it.
  'greninja-bond': 'greninja',
  'greninja-battle-bond': 'greninja',
};

function toMegaBaseSpecies(species: string): string {
  const normalized = species.trim().toLowerCase();
  return MEGA_BASE_SPECIES_ALIASES[normalized] ?? normalized;
}

/**
 * Every real Champions Mega form's full slug ("absol-mega", "charizard-mega-x"),
 * derived from megaEvolutionData.ts's MEGA_FORMS. Used by utils/calcFormes.ts to constrain
 * the Calc tab's Mega toggle to this same Champions-verified roster instead of
 * trusting @smogon/calc's own bundled species dex at face value - that dex
 * models a broader mainline/Legends Z-A roster and, as of @smogon/calc 0.11.0,
 * still includes ~14 species (Mewtwo, Rayquaza, Latias/Latios, etc.) with no
 * Mega Stone anywhere in Champions' real item pool (see vgcData.ts). Confirmed
 * via live diff 2026-08-31 - see TODO.md's "Mega Eligibility Team Builder vs
 * Calc Mismatch" entry. That same diff also flagged @smogon/calc's second
 * "-Mega-Z" entry for Absol/Garchomp/Lucario as spurious (duplicating the
 * real Mega's ability data) - Reg M-C (announced after that diff) confirmed
 * it's real after all, just with different abilities than the ability field
 * on @smogon/calc's own bundled "-Mega-Z" entries shows; see
 * config/megaAbilities.ts for the corrected values. Salamence is the one
 * species that moved out of the "no stone" list above: its mainline Mega was
 * already in @smogon/calc's dex, just newly legal as of Reg M-C.
 */
export const CURATED_MEGA_FORM_SLUGS = new Set(
  MEGA_FORMS.map((entry) => `${entry.species}-${entry.suffix}`),
);

/**
 * Floette exception (Champions Data Leg 6): megaEvolutionData.ts's
 * `floettite` entry uses `floette-eternal` as its species - the real
 * legal Floette per utils/pokemonRules.ts, and what showdownData.species
 * actually holds for a Floette on a team, so getMegaApiSlug/
 * getMegaFormsForSpecies match correctly against that. But @smogon/calc's
 * own bundled species dex (unaware of Champions' Floette/Floette-Eternal
 * legal-form swap) still attaches its "Floette-Mega" entry to base
 * "Floette", not "Floette-Eternal" - so the mechanically-derived
 * "floette-eternal-mega" above would never match what calcFormes.ts actually
 * finds in @smogon/calc's dex, silently hiding the Calc tab's Mega toggle for
 * Floette. Substituted with the slug @smogon/calc itself uses.
 */
const CALC_MEGA_SLUG_ALIASES: Record<string, string> = {
  'floette-eternal-mega': 'floette-mega',
};
for (const [ours, calc] of Object.entries(CALC_MEGA_SLUG_ALIASES)) {
  CURATED_MEGA_FORM_SLUGS.delete(ours);
  CURATED_MEGA_FORM_SLUGS.add(calc);
}

/**
 * The calc treats bare "Floette" as Floette-Mega's base (its dex hangs the
 * Mega off it, and the Calc toggle reverts there), so the calc-side lookup
 * needs it. Kept out of MEGA_BASE_SPECIES_ALIASES so the team builder's
 * getMegaApiSlug still refuses Floettite on the illegal plain Floette.
 */
const CALC_MEGA_BASE_ALIASES: Record<string, string> = {
  floette: 'floette-eternal',
};

/**
 * The lowercase @smogon/calc Mega names `species` (a calc species name) Mega
 * Evolves into: only its own, so Droopy Tatsugiri gets `tatsugiri-droopy-mega`
 * and never Curly's or Stretchy's even though the calc dex files all three
 * under one "Tatsugiri" family. Empty for a species with no Champions stone.
 *
 * A gender-divergent species (FEMALE_MEGA_SPECIES) shares one stone row, but
 * the calc names each gender's Mega apart ("Meowstic-M-Mega"/
 * "Meowstic-F-Mega"), so the male gets an "-m-" infix and the female her own
 * species prefix. Built here rather than in CALC_MEGA_SLUG_ALIASES because
 * that table also rewrites CURATED_MEGA_FORM_SLUGS, whose "meowstic-mega"
 * the sprite prefetch and VGCPastes text parsing rely on.
 */
export function getOwnCalcMegaSlugs(species: string): string[] {
  const normalized = toMegaBaseSpecies(species);
  const femaleOf = FEMALE_MEGA_SPECIES[normalized];
  const owner = femaleOf ?? CALC_MEGA_BASE_ALIASES[normalized] ?? normalized;
  const hasFemaleForm = Object.values(FEMALE_MEGA_SPECIES).includes(owner);
  return MEGA_FORMS.filter((entry) => entry.species === owner).map((entry) => {
    if (femaleOf) return `${normalized}-${entry.suffix}`;
    if (hasFemaleForm) return `${entry.species}-m-${entry.suffix}`;
    const slug = `${entry.species}-${entry.suffix}`;
    return CALC_MEGA_SLUG_ALIASES[slug] ?? slug;
  });
}

/**
 * Mega slugs (the stone tables' `{species}-{suffix}` scheme) whose PokeAPI resource
 * is named differently, so `/pokemon/{slug}` 404s and the Mega sprite/types/
 * stats never load. Found by sweeping every CURATED_MEGA_FORM_SLUGS entry
 * against PokeAPI (2026-10-27): these two were the only misses of 81.
 * Meowstic is gender-divergent on PokeAPI and has no gender-less Mega
 * resource, so the male slug resolves to the male one and the female slug
 * (see FEMALE_MEGA_SPECIES) to the female one.
 */
const POKEAPI_MEGA_RESOURCE_ALIASES: Record<string, string> = {
  'floette-eternal-mega': 'floette-mega',
  'meowstic-mega': 'meowstic-male-mega',
  'meowstic-f-mega': 'meowstic-female-mega',
};

/**
 * Gender-divergent species whose female form is stored as its own species
 * ("Meowstic-F") but holds the same Mega Stone as the male. The stone table
 * keys on the male species, so the female needs its own slug (the Mega's
 * sprite/stats differ) rather than reusing the male's.
 */
const FEMALE_MEGA_SPECIES: Record<string, string> = {
  'meowstic-f': 'meowstic',
};

/** The PokeAPI `/pokemon/` resource name for one of this file's Mega slugs. */
export function toPokeApiMegaResource(megaSlug: string): string {
  return POKEAPI_MEGA_RESOURCE_ALIASES[megaSlug] ?? megaSlug;
}

/**
 * Display label for a Mega form row (Add Pokémon Table: Mega Form Rows Leg
 * 2, see TODO.md) - "Mega {Species}" for a single-form Mega, "Mega {Species}
 * X"/"Y"/"Z" for a split form, matching megaAbilities.ts's own doc-comment
 * naming convention ("Mega Absol Z", etc).
 */
export function formatMegaLabel(baseDisplayName: string, suffix: string): string {
  if (suffix === 'mega') return `Mega ${baseDisplayName}`;
  const variant = suffix.slice('mega-'.length).toUpperCase();
  return `Mega ${baseDisplayName} ${variant}`;
}

/**
 * Resolves the PokeAPI resource slug ("gengar-mega", "charizard-mega-x") for
 * a held item + species pair, or null if that item isn't this species' own
 * Mega Stone. Regional forms (e.g. Slowbro-Galar) never match - Mega
 * Evolution in this data set is only ever the standard form's stone.
 */
export function getMegaApiSlug(heldItem: string | undefined, species: string): string | null {
  if (!heldItem) return null;
  const item = heldItem.trim().toLowerCase();
  const normalized = toMegaBaseSpecies(species);
  for (const entry of MEGA_FORMS) {
    if (entry.item !== item) continue;
    if (entry.species === normalized) return `${entry.species}-${entry.suffix}`;
    if (FEMALE_MEGA_SPECIES[normalized] === entry.species) {
      return `${normalized}-${entry.suffix}`;
    }
  }
  return null;
}

/**
 * Whether a roster slot's `usePokemonFormToggle` state currently points at
 * its OWN held Mega Stone's slug, not just any truthy toggle value - a
 * toggle left over from a since-removed item, or one that (through some
 * future bug) points at a different species' Mega, must not count. The one
 * check every Mega-aware display surface needs before treating a slot as
 * "Mega active": EditablePokemonCore.tsx's team/Box card (sprite/stats/
 * ability panel), hooks/useTeamMoveTypes.ts (Offensive Coverage's move-type
 * resolution), and TypeMatchupPage.tsx's `defensiveSlots` (Defensive
 * Coverage) all resolve the same slug this way - factored out here (Type
 * Matchup Rework Leg 3, see COMPLETED.md) so the rule lives in exactly one place
 * instead of each surface re-deriving `getMegaApiSlug(...) === activeForm`
 * on its own.
 */
export function resolveActiveMegaSlug(
  heldItem: string | undefined,
  species: string,
  activeForm: string | null,
): string | null {
  const megaApiSlug = getMegaApiSlug(heldItem, species);
  return megaApiSlug !== null && activeForm === megaApiSlug ? megaApiSlug : null;
}

/**
 * Every Mega Stone (and therefore every Mega form) available to a species -
 * empty for a non-mega-capable species, one entry for most mega-capable
 * ones, two for Charizard/Raichu's X/Y split. Powers the Battle Logger's
 * Mega button: hidden entirely when empty, resolved automatically when
 * there's exactly one form (even if the holder's item isn't confirmed yet -
 * declaring Mega IS revealing that item), and a small X/Y picker only when
 * there's real ambiguity to resolve.
 */
export function getMegaFormsForSpecies(species: string): { item: string; suffix: string }[] {
  const normalized = toMegaBaseSpecies(species);
  return MEGA_FORMS.filter((entry) => entry.species === normalized).map(({ item, suffix }) => ({
    item,
    suffix,
  }));
}

/**
 * Battle Logger Mega control shape for an opponent Pokemon - the policy
 * getMegaFormsForSpecies's own doc comment above describes, actually
 * implemented: hidden entirely for a non-mega-capable species or one
 * confirmed holding a different item, a plain toggle when there's exactly
 * one possible form, a picker whenever there's real X/Y/Z ambiguity.
 * `single.revealItem` is non-null exactly when the item isn't confirmed yet
 * and marking Mega both sets it on the roster entry and flags the mark -
 * declaring Mega IS revealing the stone; null when the held item already
 * pins the exact form, so nothing new needs setting.
 *
 * A multi-form species always gets `choice`, even once an item is already
 * set to one of its own stones - never `single`. Collapsing to `single`
 * once a form was picked (the original shape) left no way to correct a
 * misclick (Raichu X tapped instead of Y) short of removing and re-adding
 * the Pokemon - confirmed live 2026-10-22. The caller highlights whichever
 * option matches the current item, so the full picker doubles as both
 * "declare which form" and "fix which form" without extra state.
 */
export type OpponentMegaControl =
  | { kind: 'none' }
  | { kind: 'single'; slug: string; revealItem: string | null }
  | { kind: 'choice'; options: { slug: string; item: string; suffix: string }[] };

export function resolveOpponentMegaControl(
  species: string,
  heldItem: string | undefined,
): OpponentMegaControl {
  const forms = getMegaFormsForSpecies(species);
  if (forms.length === 0) return { kind: 'none' };

  const knownSlug = getMegaApiSlug(heldItem, species);
  if (heldItem && !knownSlug) {
    // A confirmed item that isn't this species' own stone rules Mega out
    // entirely - they can't be holding two items at once.
    return { kind: 'none' };
  }

  const base = toMegaBaseSpecies(species);
  if (forms.length > 1) {
    return {
      kind: 'choice',
      options: forms.map((f) => ({ slug: `${base}-${f.suffix}`, item: f.item, suffix: f.suffix })),
    };
  }

  return knownSlug
    ? { kind: 'single', slug: knownSlug, revealItem: null }
    : { kind: 'single', slug: `${base}-${forms[0].suffix}`, revealItem: forms[0].item };
}

/** Single-letter badge label for a Mega form choice button (Battle Logger's X/Y/Z picker) - "M" for an unambiguous suffix-less "mega", else the letter after "mega-" (X/Y/Z). */
export function megaFormBadgeLetter(suffix: string): string {
  return suffix === 'mega' ? 'M' : suffix.slice('mega-'.length).toUpperCase();
}

const MEGA_SPECIES_SUFFIX_PATTERN = /-Mega(-[XY])?$/i;

/**
 * Showdown exports sometimes list a Mega-Evolved Pokemon's species as its Mega
 * form (e.g. "Aerodactyl-Mega") rather than the base species holding its Mega
 * Stone - Mega Evolution isn't a held/set-in-stone form the way a regional
 * variant is, it only happens in-battle, so a set built that way fails legality
 * validation (there's no such standalone species). Detects that specific shape
 * - species name ends in "-Mega"/"-Mega-X"/"-Mega-Y" AND the held item is that
 * exact base species' own Mega Stone - and returns the corrected base species
 * name; returns the species unchanged for every other case (including a "-Mega"
 * suffix with no matching stone held, which is left for team validation to flag
 * rather than silently guessed at here).
 */
export function normalizeMegaSpeciesOnImport(species: string, item: string | undefined): string {
  if (!item) return species;
  const match = species.match(MEGA_SPECIES_SUFFIX_PATTERN);
  if (!match) return species;

  const base = species.slice(0, match.index).trim();
  if (!base) return species;
  const suffix = match[1] ? `mega-${match[1].slice(1).toLowerCase()}` : 'mega';

  const stone = item.trim().toLowerCase();
  const baseSpecies = toMegaBaseSpecies(base);
  const matches = MEGA_FORMS.some(
    (entry) => entry.item === stone && entry.species === baseSpecies && entry.suffix === suffix,
  );
  return matches ? base : species;
}
