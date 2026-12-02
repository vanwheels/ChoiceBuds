/**
 * calcFormes.ts - "Same Pokémon, Alternate Stat Block" Forme Detection
 * For the Calc tab's in-panel forme toggle. Deliberately excludes regional
 * forms (Alola/Galar/Hisui/Paldea) and gendered forms (-F) - those are
 * already independently searchable/selectable species (like Rotom-Wash vs
 * Rotom-Heat), not a togglable "same slot" choice. Stat-block-only formes
 * (e.g. Aegislash Blade/Shield) and Mega Evolution are toggles because the
 * user picks one Pokémon and flips between its alternate battle states.
 *
 * General detector (walks @smogon/calc's own baseSpecies links) rather than
 * a hardcoded species list, so it keeps working if future regulations add
 * more stat-forme species - verified against the current Reg M-A/M-B legal
 * dex to have exactly one real stat-forme case (Aegislash).
 *
 * Mega Evolution is the one exception to "general detector": @smogon/calc's
 * bundled species dex models a broader mainline/Legends Z-A roster than
 * Champions actually supports (confirmed live 2026-08-31 - see TODO.md's
 * "Mega Eligibility Team Builder vs Calc Mismatch" entry), so a name-shape
 * match alone would show Mega toggles for species/forms Champions doesn't
 * have a stone for. megaFormes is therefore additionally gated on
 * config/megaEvolution.ts's CURATED_MEGA_FORM_SLUGS - the same
 * Champions-verified roster the team builder's sprite swap already trusts -
 * so both surfaces agree on what's actually Mega-eligible.
 */

import { CURATED_MEGA_FORM_SLUGS } from '../config/megaEvolution';

const REGIONAL_SUFFIXES = ['-alola', '-galar', '-hisui', '-paldea'];
const GENDER_SUFFIX = '-f';
/** Matches -Mega, -Mega-X/-Y (Charizard/Mewtwo/Raichu) and -Mega-Z (Reg
 * M-C's third Mega form for Absol/Garchomp/Lucario, see
 * config/megaEvolution.ts) - any single-letter suffix, so it keeps matching
 * if more show up. */
const MEGA_SUFFIX_RE = /-mega(-[a-z])?$/i;
const GMAX_SUFFIX_RE = /-gmax$/i;
/** "Aegislash-Both" etc. - a synthetic combined-stats entry the engine uses
 * internally for stance-change auto-detection, not a real forme a player
 * picks - exclude it from the user-facing toggle. */
const SYNTHETIC_SUFFIX_RE = /-both$/i;

type Kind = 'region' | 'gender' | 'mega' | 'gmax' | 'synthetic' | 'other';

function classify(name: string): Kind {
  const lower = name.toLowerCase();
  if (REGIONAL_SUFFIXES.some((suf) => lower.endsWith(suf))) return 'region';
  if (lower.endsWith(GENDER_SUFFIX)) return 'gender';
  if (MEGA_SUFFIX_RE.test(lower)) return 'mega';
  if (GMAX_SUFFIX_RE.test(lower)) return 'gmax';
  if (SYNTHETIC_SUFFIX_RE.test(lower)) return 'synthetic';
  return 'other';
}

export interface CalcSpeciesRef {
  name: string;
  baseSpecies?: string;
}

function findRoot(name: string, byName: Map<string, CalcSpeciesRef>): string {
  let current = name;
  const seen = new Set<string>();
  while (true) {
    const specie = byName.get(current);
    if (!specie?.baseSpecies || seen.has(current)) return current;
    seen.add(current);
    current = specie.baseSpecies;
  }
}

export interface FormeFamily {
  /** The plain, non-region/gender/mega/gmax species this family reverts to */
  root: string;
  /** All "other" (stat-block-only) siblings, including root - length 1 means no toggle needed */
  statFormes: string[];
  /** Mega Evolution siblings, if any (not necessarily Reg-legal, toggle is opt-in) */
  megaFormes: string[];
}

/**
 * The forme family `speciesName` belongs to. `isLegal`, when given, drops
 * stat formes the selected regulation doesn't allow (@smogon/calc's dex has
 * Greninja-Ash, Pikachu caps, Totems...), except `speciesName` itself: a
 * species picked under one regulation stays selectable after switching to
 * one that bans it, so the toggle never loses the current pick.
 */
export function getFormeFamily(
  allSpecies: CalcSpeciesRef[],
  speciesName: string,
  isLegal?: (name: string) => boolean,
): FormeFamily {
  if (!speciesName) return { root: '', statFormes: [], megaFormes: [] };

  const byName = new Map(allSpecies.map((s) => [s.name, s]));
  const root = findRoot(speciesName, byName);
  const family = allSpecies.filter((s) => s.name === root || findRoot(s.name, byName) === root);

  return {
    root,
    statFormes: family
      .filter((s) => classify(s.name) === 'other')
      .filter((s) => !isLegal || s.name === speciesName || isLegal(s.name))
      .map((s) => s.name),
    megaFormes: family
      .filter(
        (s) => classify(s.name) === 'mega' && CURATED_MEGA_FORM_SLUGS.has(s.name.toLowerCase()),
      )
      .map((s) => s.name),
  };
}

/** Common leading "-"-separated segments shared by every name in the group */
function commonPrefixLength(names: string[]): number {
  if (names.length === 0) return 0;
  const partsList = names.map((n) => n.split('-'));
  const minLen = Math.min(...partsList.map((p) => p.length));
  let i = 0;
  while (i < minLen && partsList.every((p) => p[i] === partsList[0][i])) i++;
  return i;
}

/** "Charizard"/"Charizard-Mega-X"/"Charizard-Mega-Y" -> "Base"/"Mega X"/"Mega Y" */
export function formeDisplayLabel(group: string[], name: string): string {
  const prefixLen = commonPrefixLength(group);
  const remainder = name.split('-').slice(prefixLen).join(' ');
  return remainder || 'Base';
}
