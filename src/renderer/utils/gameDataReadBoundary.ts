/**
 * Corrections useGameData layers onto cached PokeAPI move and learnset data
 * at read time. Pure and React-free.
 *
 * Champions overrides are applied at this read boundary (not baked into
 * what's fetched/cached) so corrections are self-healing against data
 * already sitting in a user's game-data-cache.json, and any future tweak to
 * the override tables takes effect immediately - see
 * config/championsMoveOverrides.ts.
 */

import type {
  MoveData,
  AbilityData,
  SpeciesLearnsetEntry,
  ChampionsUsageEntry,
} from '../types/pokemon';
import { normalizeSlug, type RegulationId } from './pokemonRules';
import { applyChampionsMoveOverride } from '../config/championsMoveOverrides';
import { applyMissingMoveDescriptionFallback } from '../config/missingMoveDescriptions';
import { applyMoveFlags } from '../config/moveFlags';
import { applyEffectChance } from './moveEffectChance';
import {
  applyChampionsMovepoolChanges,
  applyChampionsPatchRemovals,
  applyDatedMovepoolAdditions,
} from '../config/championsMovepoolChanges';
import { REG_MD_MOVEPOOLS } from '../config/championsRegMdMovepools';

/**
 * Apply every read-time correction to a cached or freshly fetched move.
 *
 * applyMissingMoveDescriptionFallback (config/missingMoveDescriptions.ts)
 * fills a PokeAPI data gap (empty effect_entries on ~52 Gen 9 moves), not a
 * Champions balance difference, so it applies unconditionally and runs after
 * the Champions override so a future Champions-specific description would
 * still win.
 *
 * applyEffectChance (utils/moveEffectChance.ts) runs first, so a Champions
 * description override carrying its own percentage (Rock Slide's 20% under
 * Reg M-D) replaces the mainline number rather than being rewritten by it.
 */
export function applyMoveReadBoundary(move: MoveData, regulation: RegulationId): MoveData {
  return applyMoveFlags(
    applyMissingMoveDescriptionFallback(
      applyChampionsMoveOverride(applyEffectChance(move), regulation),
    ),
  );
}

/**
 * Apply the hand-curated movepool tables to a learnset for `regulation`.
 *
 * The championsMovepoolChanges.ts corrections only layer on when PokeAPI
 * itself has no "champions"-tagged move data for this species yet - see
 * hasChampionsMoveData's doc comment in types/pokemon.ts. Live PokeAPI data
 * is trusted over the hand table whenever it's available: a live audit
 * (2026-07-19) found PokeAPI's own champions tag for Sharpedo correctly
 * includes Thief (confirmed in-game), while the hand table (sourced from a
 * community spreadsheet of mixed reliability) incorrectly had it removed -
 * applying both unconditionally was actively introducing errors on species
 * PokeAPI already had right.
 *
 * applyChampionsPatchRemovals runs unconditionally, before the
 * hasChampionsMoveData gate - see its own header comment in
 * championsMovepoolChanges.ts for why a post-launch balance-patch removal is
 * never superseded by PokeAPI's champions-tag data, tagged or not.
 * applyDatedMovepoolAdditions runs last, after every removal, so a
 * regulation's patch can re-grant a move an older table removes.
 *
 * A Reg M-D species with an exact game-data movepool
 * (config/championsRegMdMovepools.ts) takes that list in place of whatever
 * PokeAPI returned, tagged or not, and skips the untagged-path hand tables.
 * Later patch removals and dated additions still layer on top.
 */
export function applyMovepoolChangesIfNeeded(
  learnset: SpeciesLearnsetEntry,
  regulation: RegulationId,
): SpeciesLearnsetEntry {
  const exact = REG_MD_MOVEPOOLS[learnset.species];
  const patched = applyChampionsPatchRemovals(learnset.species, [...(exact ?? learnset.moves)]);
  const gated =
    exact || learnset.hasChampionsMoveData
      ? patched
      : applyChampionsMovepoolChanges(learnset.species, patched);
  return {
    ...learnset,
    moves: applyDatedMovepoolAdditions(learnset.species, gated, regulation),
  };
}

/**
 * Sort a species' resolved moves/abilities most-used-first by its Champions
 * usage entry, in place. Entries with no usage percentage keep their original
 * (learnset) order after every ranked one; a null `usage` leaves both lists
 * untouched.
 */
export function sortOptionsByUsage(
  moves: MoveData[],
  abilities: AbilityData[],
  usage: ChampionsUsageEntry | null,
): { moves: MoveData[]; abilities: AbilityData[] } {
  if (usage) {
    const moveRank = new Map(usage.moves.map((m) => [normalizeSlug(m.name), m.percentage]));
    const abilityRank = new Map(usage.abilities.map((a) => [normalizeSlug(a.name), a.percentage]));
    moves.sort((a, b) => (moveRank.get(b.name) ?? -1) - (moveRank.get(a.name) ?? -1));
    abilities.sort((a, b) => (abilityRank.get(b.name) ?? -1) - (abilityRank.get(a.name) ?? -1));
  }
  return { moves, abilities };
}
