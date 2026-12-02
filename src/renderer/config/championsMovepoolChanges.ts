/**
 * Champions Movepool Changes
 * Champions gives some species moves mainline Scarlet/Violet doesn't, and
 * takes others away. PokeAPI's own "champions" version-group tag is trusted
 * wherever it exists, so the hand-curated corrections here split by
 * whether they can be superseded:
 *
 * - applyChampionsMovepoolChanges: only for species PokeAPI hasn't tagged
 *   yet (`hasChampionsMoveData === false`, gated in utils/gameDataReadBoundary.ts). Applying
 *   it to tagged species introduced errors PokeAPI already had right.
 *   Data: championsGloballyRemovedMoves.ts, championsSpeciesMovepoolChanges.ts.
 *   Species on an interim movepool (championsInterimMovepools.ts) skip it.
 * - applyChampionsPatchRemovals / applyDatedMovepoolAdditions: always on,
 *   since a post-launch balance patch postdates PokeAPI's snapshot and
 *   PokeAPI can never un-teach it.
 *
 * Sources and the dated audit trail (spreadsheet origin, Showdown mod
 * legs, prunes): docs/investigations/champions-showdown-mod-audit.md.
 */

import { isRegulationAtOrAfter, type RegulationId } from '../utils/pokemonRules';
import { GLOBALLY_REMOVED_MOVES } from './championsGloballyRemovedMoves';
import { usesInterimMovepool } from './championsInterimMovepools';
import { CHAMPIONS_DATED_MOVEPOOL_ADDITIONS } from './championsRegulationPatches';
import {
  CHAMPIONS_MOVEPOOL_ADDITIONS,
  CHAMPIONS_MOVEPOOL_REMOVALS,
} from './championsSpeciesMovepoolChanges';

/**
 * Untagged-species fallback: global removals, then per-species adds/removes.
 * An interim-movepool species gets its moves back untouched: the tables
 * were built from the pre-M-D roster (see championsInterimMovepools.ts).
 */
export function applyChampionsMovepoolChanges(speciesSlug: string, moves: string[]): string[] {
  if (usesInterimMovepool(speciesSlug)) return moves;
  const additions = CHAMPIONS_MOVEPOOL_ADDITIONS[speciesSlug];
  const removals = CHAMPIONS_MOVEPOOL_REMOVALS[speciesSlug];

  const merged = new Set(moves);
  GLOBALLY_REMOVED_MOVES.forEach((move) => merged.delete(move));
  additions?.forEach((move) => merged.add(move));
  removals?.forEach((move) => merged.delete(move));
  return [...merged];
}

/**
 * Post-launch balance-patch removals, applied regardless of
 * hasChampionsMoveData (see header). Tera Blast is repeated here because
 * GLOBALLY_REMOVED_MOVES only runs on the untagged path, and PokeAPI offers
 * it as a universal TM for nearly every tagged species too.
 */
const CHAMPIONS_PATCH_GLOBALLY_REMOVED_MOVES = ['tera-blast'];

export const CHAMPIONS_PATCH_MOVEPOOL_REMOVALS: Record<string, string[]> = {
  // User-confirmed 2026-09-09; PokeAPI's tagged data still lists both.
  archaludon: ['mirror-coat', 'metal-burst'],
};

export function applyChampionsPatchRemovals(speciesSlug: string, moves: string[]): string[] {
  const removals = CHAMPIONS_PATCH_MOVEPOOL_REMOVALS[speciesSlug];
  const removeSet = new Set([...CHAMPIONS_PATCH_GLOBALLY_REMOVED_MOVES, ...(removals ?? [])]);
  return moves.filter((move) => !removeSet.has(move));
}

/**
 * Adds every dated movepool addition active in `regulation`
 * (championsRegulationPatches.ts). Must run after every removal above so a
 * patch can re-grant a move an older table removes; ungated by
 * hasChampionsMoveData for the same reason as applyChampionsPatchRemovals.
 */
export function applyDatedMovepoolAdditions(
  speciesSlug: string,
  moves: string[],
  regulation: RegulationId,
): string[] {
  const added = (CHAMPIONS_DATED_MOVEPOOL_ADDITIONS[speciesSlug] ?? [])
    .filter((p) => isRegulationAtOrAfter(regulation, p.since))
    .flatMap((p) => p.change);
  return added.length === 0 ? moves : [...new Set([...moves, ...added])];
}
