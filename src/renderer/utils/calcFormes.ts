/**
 * calcFormes.ts - In-Battle Forme Toggle Detection
 * For the Calc tab's in-panel forme toggle. The toggle offers only states a
 * Pokémon changes into mid-battle: battle-only formes from
 * config/inBattleFormes.ts (Aegislash's stances) and Mega Evolution. Every
 * forme picked at team building (regional, gendered, Rotom appliances,
 * Tauros-Paldea breeds, Lycanroc, Greninja-Bond...) is its own species
 * search, so it never shows up as a toggle sibling.
 *
 * Mega Evolution is gated on config/megaEvolution.ts's getOwnCalcMegaSlugs
 * rather than the name shape alone: @smogon/calc's bundled dex models a
 * broader mainline/Legends Z-A roster than Champions supports (confirmed live
 * 2026-08-31), so a name match would show Mega toggles for species Champions
 * has no stone for. It also files every Tatsugiri Mega under one family, so
 * the family alone would offer each form all three. The same stone tables
 * drive the team builder's sprite swap, so both surfaces agree.
 */

import { getOwnCalcMegaSlugs } from '../config/megaEvolution';
import { IN_BATTLE_FORME_SOURCES } from '../config/inBattleFormes';

/** Matches -Mega, -Mega-X/-Y (Charizard/Mewtwo/Raichu) and -Mega-Z (Reg
 * M-C's third Mega form for Absol/Garchomp/Lucario, see
 * config/megaEvolutionData.ts) - any single-letter suffix, so it keeps matching
 * if more show up. */
const MEGA_SUFFIX_RE = /-mega(-[a-z])?$/i;
const GMAX_SUFFIX_RE = /-gmax$/i;

/** The team-building forme `name` is played as: a battle forme maps back to
 * its (first) source, a Mega to the forme that owns it (Tatsugiri-Droopy-Mega
 * to Tatsugiri-Droopy, not the root, or the toggle would revert to Curly), a
 * Gmax or an unowned Mega to the family root. */
function teamBuildForme(name: string, root: string, byName: Map<string, CalcSpeciesRef>): string {
  if (GMAX_SUFFIX_RE.test(name)) return root;
  if (MEGA_SUFFIX_RE.test(name)) {
    const stripped = name.replace(MEGA_SUFFIX_RE, '');
    const megaSlug = name.toLowerCase();
    const owner = [stripped, root].find(
      (candidate) => byName.has(candidate) && getOwnCalcMegaSlugs(candidate).includes(megaSlug),
    );
    return owner ?? root;
  }
  return IN_BATTLE_FORME_SOURCES[name]?.[0] ?? name;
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
  /** The team-building forme plus the battle formes it changes into - length 1 means no toggle needed */
  statFormes: string[];
  /** The forme the Mega toggle reverts to: the team-building forme that owns `megaFormes` */
  megaBase: string;
  /** This forme's own Mega Evolutions, if any (not necessarily Reg-legal, toggle is opt-in) */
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
  if (!speciesName) return { root: '', megaBase: '', statFormes: [], megaFormes: [] };

  const byName = new Map(allSpecies.map((s) => [s.name, s]));
  const root = findRoot(speciesName, byName);
  const family = allSpecies.filter((s) => s.name === root || findRoot(s.name, byName) === root);

  const base = teamBuildForme(speciesName, root, byName);
  const battleFormes = family
    .map((s) => s.name)
    .filter((name) => IN_BATTLE_FORME_SOURCES[name]?.includes(base));
  const ownMegas = new Set(getOwnCalcMegaSlugs(base));

  return {
    root,
    megaBase: base,
    statFormes: [base, ...battleFormes].filter(
      (name) => !isLegal || name === speciesName || isLegal(name),
    ),
    megaFormes: family
      .filter((s) => MEGA_SUFFIX_RE.test(s.name) && ownMegas.has(s.name.toLowerCase()))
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
