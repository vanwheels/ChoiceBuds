/**
 * Champions replaces traditional 0-252 EVs with 0-32 "Stat Points" (SPs) per
 * stat, 66 total across all six - confirmed twice over: against the real
 * calc.pokemonshowdown.com Champions tab, and directly in-game (max 32/stat,
 * max 66 total). @smogon/calc has no native SP concept, so this converts at
 * the boundary: the standard stat formula's effort term is floor(ev/4), and
 * each Champions SP is worth *2* of that pre-divided term (not 1) - so
 * SP=32 (max) resolves to an effort of 64, not the traditional EV scale's
 * own cap of 63 (=floor(252/4)). Getting this wrong (treating 1 SP as 1
 * effort point, i.e. ev=sp*4) understates every SP's real impact by half;
 * confirmed against live examples: 0/32 SP Modest Mega Lucario Special
 * Attack is 202/237, and 0/32 SP Jolly Garchomp Attack (nature-neutral) is
 * 150/182 - both only come out right with ev=sp*8 (so floor(ev/4)=sp*2).
 * Shared by useDamageCalc.ts (Calc page) and services/teamSheetPdf.ts (VGC
 * Team Sheet PDF's real-stat side-table) - both need @smogon/calc's own
 * stat math from the same SP scale, IVs always maxed (Champions has no IV
 * input anywhere in this app, matching the real game's Hyper-Training-by-
 * default convention).
 */
import type { StatsTable } from '@smogon/calc/dist/data/interface';

export const MAX_IVS: StatsTable = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };

export function spToEv(sp: number): number {
  return sp * 8;
}

export function spsToEvs(sps: StatsTable): StatsTable {
  return {
    hp: spToEv(sps.hp),
    atk: spToEv(sps.atk),
    def: spToEv(sps.def),
    spa: spToEv(sps.spa),
    spd: spToEv(sps.spd),
    spe: spToEv(sps.spe),
  };
}

/** Inverse of spToEv - exact since every EV this app ever hands @smogon/calc
 * came from spToEv in the first place (always a multiple of 8). Used to
 * translate @smogon/calc's own EV-scale result text back to this app's
 * native SP scale for display (see damageCalcEntries.ts's convertDescEvsToSps). */
export function evToSp(ev: number): number {
  return ev / 8;
}

/**
 * @smogon/calc has no bare "Aegislash" species entry - only its Blade/Shield
 * stat-formes (confirmed directly against the bundled Gen 9 dex: Aegislash-
 * Blade is the entry with no baseSpecies pointer, i.e. @smogon/calc's own
 * "base" record, with -Shield pointing back to it as an alternate forme -
 * there's no unnamed/neutral third entry). This app's own storage
 * convention is always bare "Aegislash" (Showdown/Pokepaste exports never
 * say Blade/Shield - Shield is simply its default/roster appearance, Blade
 * a temporary in-battle Stance Change state) - see services/pokeapi.ts's
 * normalizeSpeciesForAPI, which resolves the identical quirk for PokeAPI
 * lookups. Any @smogon/calc species lookup needs this resolved first, or it
 * either fails outright or silently resolves to Blade's very different stat
 * spread (140 Atk/SpA, 50 Def/SpD, vs. Shield's 50/140).
 *
 * Basculegion/Indeedee/Meowstic/Oinkologne have the opposite quirk: real
 * Showdown/Pokepaste exports sometimes spell the male form explicitly as
 * e.g. "Basculegion-M" (services/pokeapi.ts's normalizeSpeciesForAPI already
 * special-cases this exact "-M" spelling for PokeAPI lookups), but
 * @smogon/calc's own species dex has no "-M" entry for any of these four -
 * bare species IS the male default there, only the female form gets its own
 * "-F" entry (see config/pokemonRules.ts's GENDERED_FORM_VARIANTS for the
 * same male-is-unmarked convention this app's own storage already follows).
 * A team import that preserved an explicit "-M" from the original paste text
 * therefore fails every @smogon/calc lookup outright (species not found)
 * unless stripped back to the bare name here first.
 */
const GENDER_DIVERGENT_BASE_SPECIES = ['basculegion', 'indeedee', 'meowstic', 'oinkologne'];

export function resolveCalcSpecies(species: string): string {
  if (species.toLowerCase() === 'aegislash') return 'Aegislash-Shield';
  const base = species.split('-')[0].toLowerCase();
  if (GENDER_DIVERGENT_BASE_SPECIES.includes(base) && /-m$/i.test(species)) {
    return species.slice(0, -'-M'.length);
  }
  return species;
}
