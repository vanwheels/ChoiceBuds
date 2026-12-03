/**
 * useCalcPanelUsage - One Calc Panel's Ranked-Ladder Usage State
 * Owns the species' `ChampionsUsageEntry` (services/championsBattleData.ts,
 * same source as the Battle Logger's "Likely Set" popover) for a single
 * CalcPokemonPanel instance, plus the two auto-fill paths that write from it.
 *
 * The entry is kept in state rather than discarded once applied, so
 * `applyUsageWeighting()` (utils/liveCalcUsageWeighting.ts) re-ranks
 * item/ability/nature/move against it on every render: the Item/Ability
 * pickers and the Nature picker show every ranked alternative with its
 * ladder %, not just the #1 pick. The move pickers live in CalcMoveGrid (a
 * sibling of the panel, under CalcMovesRow), so the move % map is lifted up
 * through `onMoveUsageChange` instead of returned. Stat Points don't fit the
 * annotate-a-dropdown shape (usage ranks whole 6-stat spreads), so the panel
 * renders `usage.statSpreads` as CalcStatSpreadChips instead.
 *
 * `requestRef` guards both auto-fill paths: a slower, superseded fetch must
 * never clobber a faster one when the user swaps species before the first
 * resolves.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import type { NatureName } from '@smogon/calc/dist/data/interface';
import type { CalcPokemonState } from './useDamageCalc';
import type { UseGameDataReturn } from './useGameData';
import type { ChampionsUsageEntry } from '../types/gameData';
import { applyUsageWeighting, type UsageRankedCandidate } from '../utils/liveCalcUsageWeighting';
import { normalizeSlug } from '../utils/pokemonRules';

/** The base option lists usage re-ranks; the panel's own props. */
export interface CalcPanelUsageOptions {
  species: string;
  speciesOptions: string[];
  natureOptions: NatureName[];
  abilityOptions: string[];
  itemOptions: string[];
  moveOptions: string[];
}

/** What a battle log has already revealed about an opponent; empty means unseen. */
export interface RevealedOpponentFields {
  ability?: string;
  item?: string;
}

export interface UseCalcPanelUsageReturn {
  usage: ChampionsUsageEntry | null;
  abilityPercentByName: Record<string, number>;
  itemPercentByName: Record<string, number>;
  naturePercentByName: Record<string, number>;
  /** `natureOptions` most-used first. The native-style picker can't badge an option, so it sorts and labels instead. */
  sortedNatureOptions: NatureName[];
  /** Fresh species pick: fills ability/item/nature/SPs/moves from each axis's #1 entry. */
  autoFillFromUsage: (species: string) => Promise<void>;
  /** Opponent-tray load: fills nature/SPs (never revealed by a battle log) and ability/item only where `revealed` lacks them, so a seen value is never overwritten by a generic ladder pick. */
  fillOpponentGaps: (species: string, revealed: RevealedOpponentFields) => Promise<void>;
}

// percentage 0 only ever means "no reliable data" (usage is null, or
// rankCandidates()'s never-empty-axis fallback); a real ladder % never
// rounds to exactly 0, so dropping it can't hide a genuine low %.
function percentByName(candidates: UsageRankedCandidate[]): Record<string, number> {
  return Object.fromEntries(
    candidates.filter((c) => c.percentage > 0).map((c) => [normalizeSlug(c.value), c.percentage]),
  );
}

export function useCalcPanelUsage(
  options: CalcPanelUsageOptions,
  gameDataState: UseGameDataReturn,
  onChange: (updates: Partial<CalcPokemonState>) => void,
  onMoveUsageChange?: (percentByName: Record<string, number>) => void,
): UseCalcPanelUsageReturn {
  const { species, speciesOptions, natureOptions, abilityOptions, itemOptions, moveOptions } =
    options;
  const [usage, setUsage] = useState<ChampionsUsageEntry | null>(null);
  const requestRef = useRef(0);

  // Team/Box/saved-set loads set species without either auto-fill path,
  // which are the only other fetches; without this those Pokémon showed no
  // usage % or spread chips. Gated on the option list so half-typed species
  // text never triggers a fetch.
  useEffect(() => {
    if (!species || !speciesOptions.includes(species)) return;
    let cancelled = false;
    gameDataState.getChampionsUsage(species).then((entry) => {
      if (!cancelled) setUsage(entry);
    });
    return () => {
      cancelled = true;
    };
    // gameDataState is a fresh object each render; only a species change should refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [species, speciesOptions]);

  // Clears the previous species' usage first so no stale ranking shows while
  // the fetch is in flight. Resolves null when superseded or missing.
  const fetchLatest = async (forSpecies: string): Promise<ChampionsUsageEntry | null> => {
    const requestId = ++requestRef.current;
    setUsage(null);
    const entry = await gameDataState.getChampionsUsage(forSpecies);
    if (requestRef.current !== requestId) return null;
    setUsage(entry);
    return entry;
  };

  const autoFillFromUsage = async (forSpecies: string) => {
    const entry = await fetchLatest(forSpecies);
    if (!entry) return;
    const updates: Partial<CalcPokemonState> = {};
    if (entry.abilities[0]) updates.ability = entry.abilities[0].name;
    if (entry.items[0]) updates.item = entry.items[0].name;
    if (entry.natures[0]) updates.nature = entry.natures[0].name as NatureName;
    if (entry.statSpreads[0]) updates.sps = entry.statSpreads[0].points;
    if (entry.moves.length > 0) {
      updates.moves = Array.from({ length: 4 }, (_, i) => ({
        name: entry.moves[i]?.name ?? '',
        isCrit: false,
      }));
    }
    onChange(updates);
  };

  const fillOpponentGaps = async (forSpecies: string, revealed: RevealedOpponentFields) => {
    const entry = await fetchLatest(forSpecies);
    if (!entry) return;
    const updates: Partial<CalcPokemonState> = {};
    if (entry.natures[0]) updates.nature = entry.natures[0].name as NatureName;
    if (entry.statSpreads[0]) updates.sps = entry.statSpreads[0].points;
    if (!revealed.ability && entry.abilities[0]) updates.ability = entry.abilities[0].name;
    if (!revealed.item && entry.items[0]) updates.item = entry.items[0].name;
    onChange(updates);
  };

  // A no-op mirror of the base option lists while usage is null.
  const weighted = useMemo(
    () =>
      applyUsageWeighting(
        {
          natureCandidates: natureOptions,
          abilityCandidates: abilityOptions,
          itemCandidates: itemOptions,
          moveCandidates: moveOptions,
          natureUsageCandidates: [],
          abilityUsageCandidates: [],
          itemUsageCandidates: [],
          moveUsageCandidates: [],
        },
        usage,
      ),
    [usage, natureOptions, abilityOptions, itemOptions, moveOptions],
  );

  const abilityPercentByName = useMemo(
    () => percentByName(weighted.abilityUsageCandidates),
    [weighted.abilityUsageCandidates],
  );
  const itemPercentByName = useMemo(
    () => percentByName(weighted.itemUsageCandidates),
    [weighted.itemUsageCandidates],
  );
  const naturePercentByName = useMemo(
    () => percentByName(weighted.natureUsageCandidates),
    [weighted.natureUsageCandidates],
  );
  const movePercentByName = useMemo(
    () => percentByName(weighted.moveUsageCandidates),
    [weighted.moveUsageCandidates],
  );

  useEffect(() => {
    onMoveUsageChange?.(movePercentByName);
  }, [movePercentByName, onMoveUsageChange]);

  const sortedNatureOptions = useMemo(
    () =>
      [...natureOptions].sort(
        (a, b) =>
          (naturePercentByName[normalizeSlug(b)] ?? -1) -
          (naturePercentByName[normalizeSlug(a)] ?? -1),
      ),
    [natureOptions, naturePercentByName],
  );

  return {
    usage,
    abilityPercentByName,
    itemPercentByName,
    naturePercentByName,
    sortedNatureOptions,
    autoFillFromUsage,
    fillOpponentGaps,
  };
}
