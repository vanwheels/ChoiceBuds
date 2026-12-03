/**
 * useGameData Hook - Dynamic Move & Item Data Cache Manager
 * Thin React orchestration layer only: delegates raw PokeAPI fetching to
 * services/pokeapiService and cache read/merge/fetch handling to utils/cacheManager
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import type {
  MoveData,
  AbilityData,
  SpeciesLearnsetEntry,
  ChampionsUsageEntry,
} from '../types/pokemon';
import { normalizeSpeciesForAPI } from '../services/pokeapi';
import {
  normalizeNameForAPI,
  fetchMoveData,
  fetchAbilityData,
  fetchSpeciesLearnset,
} from '../services/pokeapiService';
import { fetchChampionsUsage, normalizeUsageCacheKey } from '../services/championsBattleData';
import type { RegulationId } from '../utils/pokemonRules';
import { readCacheEntry, runCachedFetch, createEmptyGameDataCache } from '../utils/cacheManager';
import { applyChampionsAbilityOverride } from '../config/championsAbilityOverrides';
import {
  applyMoveReadBoundary,
  applyMovepoolChangesIfNeeded,
  sortOptionsByUsage,
} from '../utils/gameDataReadBoundary';
import { isMissingEffectChance } from '../utils/moveEffectChance';
import { useGameDataPersistence } from './useGameDataPersistence';
import { useGameDataItems } from './useGameDataItems';
import type { Gender, UseGameDataReturn } from './useGameData.types';

export type { UseGameDataReturn } from './useGameData.types';

/**
 * Custom hook for managing game data (moves, items, abilities, learnsets)
 */
export function useGameData(): UseGameDataReturn {
  const { cache, setCache, isInitialized, getUnsyncedSpecies, markSpeciesSynced } =
    useGameDataPersistence();
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Latest-value ref so the getters below can read the current cache without
  // closing over the `cache` state value itself - every public getter
  // (getCachedMove/getMoveData/etc.) used to list `cache` as a useCallback
  // dependency, which gave each one a brand-new identity on *every* setCache
  // call anywhere in the app, not just ones touching its own species/move/
  // item. Consumers listing these getters in their own effect dependency
  // arrays (e.g. EditOverlays.tsx) then had those effects re-fire on every
  // unrelated cache write, which cascaded into an infinite update loop with
  // several concurrently-mounted cards hitting real cache misses at once -
  // see docs/investigations/web-teamcard-expand-infinite-loop.md. Synced via
  // effect rather than written during render (react-hooks/refs forbids
  // mutating a ref mid-render) - every getter is only ever invoked from an
  // event handler, another effect, or a promise continuation, all of which
  // run after this effect has already applied the latest value, so there's
  // no window where a getter would read a stale ref.
  const cacheRef = useRef(cache);
  useEffect(() => {
    cacheRef.current = cache;
  }, [cache]);

  // Read-time corrections live in utils/gameDataReadBoundary.ts.
  //
  // `target` was added to MoveData after `flags`, and `meta` after `target` -
  // an entry cached before either addition (still valid for 30 days) is
  // missing that field despite the type now claiming it's required. Treating
  // that as a cache miss (rather than silently falling back to a wrong/
  // unknown target category, or no status/flinch/crit data for the Battle
  // Logger's status-infliction chip) forces one live re-fetch, which then
  // self-heals the cache entry going forward - same self-healing philosophy
  // as the read-boundary overrides, just for fields PokeAPI itself supplies instead
  // of a hand-authored correction table.
  const getCachedMove = useCallback(
    (moveName: string, regulation: RegulationId): MoveData | null => {
      const move = readCacheEntry(cacheRef.current?.moves, normalizeNameForAPI(moveName));
      if (!move || !move.target || !move.meta) return null;
      return applyMoveReadBoundary(move, regulation);
    },
    [],
  );

  const { getItems, getItemData, getCachedItem } = useGameDataItems({
    cache,
    cacheRef,
    setCache,
    setIsLoading,
    setError,
    isInitialized,
  });

  const getCachedAbility = useCallback(
    (abilityName: string, regulation: RegulationId): AbilityData | null => {
      const ability = readCacheEntry(cacheRef.current?.abilities, normalizeNameForAPI(abilityName));
      return ability ? applyChampionsAbilityOverride(ability, regulation) : null;
    },
    [],
  );

  const getCachedSpeciesLearnset = useCallback(
    (
      species: string,
      gender: Gender | undefined,
      regulation: RegulationId,
    ): SpeciesLearnsetEntry | null => {
      const learnset = readCacheEntry(
        cacheRef.current?.learnsets,
        normalizeSpeciesForAPI(species, gender),
      );
      // hasChampionsMoveData was added 2026-07-19 - an entry cached before that
      // (still valid for 30 days) predates the field despite the type now
      // claiming it's required. Same self-healing treatment as getCachedMove's
      // target/meta check above: treat it as a cache miss so users get the
      // corrected trust-PokeAPI-first behavior on next fetch rather than
      // silently defaulting to "apply the hand table" for up to 30 days.
      //
      // `=== false` gets the same forced-miss treatment (added 2026-09-01,
      // Prune Dead championsMovepoolChanges.ts Entries Leg 1): a NEVER_EXPIRES
      // entry cached back when PokeAPI hadn't yet back-filled a species'
      // "champions"-tagged moves would otherwise stay false forever with no
      // TTL to force a re-check. Champions Data Leg 4a/6's audits confirmed
      // every current-roster species now has real PokeAPI champions move data,
      // so the one live re-fetch this forces self-heals the entry to true.
      if (!learnset || learnset.hasChampionsMoveData !== true) return null;
      return applyMovepoolChangesIfNeeded(learnset, regulation);
    },
    [],
  );

  const effectChanceRefetched = useRef(new Set<string>());

  const getMoveData = useCallback(
    async (moveName: string, regulation: RegulationId): Promise<MoveData | null> => {
      // An entry cached before effectChance was stored still renders (the
      // calc's cache-only getCachedMove path relies on that), but this async
      // path re-fetches it once per session so its chance text gains the
      // number, keeping the old entry if that fetch fails. The attempted-set
      // stops an offline user re-firing that fetch on every picker open;
      // a failure isn't written back, so the next session tries again.
      const cached = getCachedMove(moveName, regulation);
      const normalizedName = normalizeNameForAPI(moveName);
      if (cached) {
        if (!isMissingEffectChance(cached) || effectChanceRefetched.current.has(normalizedName)) {
          return cached;
        }
        effectChanceRefetched.current.add(normalizedName);
      }
      const fresh = await runCachedFetch(
        setCache,
        setIsLoading,
        setError,
        'moves',
        normalizedName,
        () => fetchMoveData(normalizedName),
        `Failed to fetch move "${moveName}"`,
      );
      return fresh ? applyMoveReadBoundary(fresh, regulation) : cached;
    },
    [getCachedMove, setCache],
  );

  const getAbilityData = useCallback(
    async (abilityName: string, regulation: RegulationId): Promise<AbilityData | null> => {
      const cached = getCachedAbility(abilityName, regulation);
      if (cached) return cached;
      const normalizedName = normalizeNameForAPI(abilityName);
      const fresh = await runCachedFetch(
        setCache,
        setIsLoading,
        setError,
        'abilities',
        normalizedName,
        () => fetchAbilityData(normalizedName),
        `Failed to fetch ability "${abilityName}"`,
      );
      return fresh ? applyChampionsAbilityOverride(fresh, regulation) : null;
    },
    [getCachedAbility, setCache],
  );

  // Cache-only (never triggers a live fetch) - moved above
  // getEnrichedSpeciesOptions since that reads it synchronously for the
  // most-used-first sort below; see getChampionsUsage further down for the
  // on-demand fetch-and-cache version callers use when they need to
  // guarantee fresh data for one specific species.
  const getCachedChampionsUsage = useCallback(
    (species: string): ChampionsUsageEntry | null =>
      readCacheEntry(cacheRef.current?.usage, normalizeUsageCacheKey(species)),
    [],
  );

  const getSpeciesLearnset = useCallback(
    async (
      species: string,
      gender: Gender | undefined,
      regulation: RegulationId,
    ): Promise<SpeciesLearnsetEntry | null> => {
      const cached = getCachedSpeciesLearnset(species, gender, regulation);
      if (cached) return cached;
      const normalizedSpecies = normalizeSpeciesForAPI(species, gender);
      const fresh = await runCachedFetch(
        setCache,
        setIsLoading,
        setError,
        'learnsets',
        normalizedSpecies,
        () => fetchSpeciesLearnset(species, gender),
        `Failed to fetch learnset for "${species}"`,
      );
      return fresh ? applyMovepoolChangesIfNeeded(fresh, regulation) : null;
    },
    [getCachedSpeciesLearnset, setCache],
  );

  /**
   * Resolve a species' full legal option set: its real learnable moves and real
   * possible abilities, each enriched with full metadata via the move/ability caches.
   *
   * Sorted most-used-first whenever Champions ranked-ladder usage data for
   * this species is already cached (getCachedChampionsUsage - never a live
   * fetch here, since this function is also called in bulk across the
   * whole legal roster during useInitialSync's first-launch sync, where a
   * per-species usage fetch would be a real network-cost regression).
   * Anything with no cached usage entry keeps its original learnset order,
   * pushed after every ranked entry. This is what makes a freshly-added
   * team slot's "first legal ability"/"first 4 legal moves" defaults
   * (useRosterActions.ts's buildSlot) usage-driven rather than arbitrary,
   * and what the team editor's Ability/Move picker panels sort by too
   * (EditOverlays.tsx separately live-fetches usage for the % badges those
   * panels show, then re-sorts client-side with that fresher data - see
   * its own comment for why a live fetch is fine there but not here).
   */
  const getEnrichedSpeciesOptions = useCallback(
    async (
      species: string,
      gender: Gender | undefined,
      regulation: RegulationId,
    ): Promise<{ moves: MoveData[]; abilities: AbilityData[] }> => {
      const learnset = await getSpeciesLearnset(species, gender, regulation);
      if (!learnset) {
        return { moves: [], abilities: [] };
      }

      const [moveResults, abilityResults] = await Promise.all([
        Promise.all(learnset.moves.map((name) => getMoveData(name, regulation))),
        Promise.all(learnset.abilities.map((name) => getAbilityData(name, regulation))),
      ]);

      const moves = moveResults.filter((move): move is MoveData => move !== null);
      const abilities = abilityResults.filter((a): a is AbilityData => a !== null);

      return sortOptionsByUsage(moves, abilities, getCachedChampionsUsage(species));
    },
    [getSpeciesLearnset, getMoveData, getAbilityData, getCachedChampionsUsage],
  );

  const getChampionsUsage = useCallback(
    async (species: string): Promise<ChampionsUsageEntry | null> => {
      const cached = getCachedChampionsUsage(species);
      if (cached) return cached;
      return runCachedFetch(
        setCache,
        setIsLoading,
        setError,
        'usage',
        normalizeUsageCacheKey(species),
        () => fetchChampionsUsage(species),
        `Failed to fetch usage data for "${species}"`,
      );
    },
    [getCachedChampionsUsage, setCache],
  );

  const clearCache = useCallback(async (): Promise<boolean> => {
    setCache(createEmptyGameDataCache());
    setError(null);
    return true;
  }, [setCache]);

  return {
    cache,
    isInitialized,
    isLoading,
    error,
    getItems,
    getMoveData,
    getCachedMove,
    getItemData,
    getCachedItem,
    getAbilityData,
    getCachedAbility,
    getSpeciesLearnset,
    getCachedSpeciesLearnset,
    getEnrichedSpeciesOptions,
    getChampionsUsage,
    getCachedChampionsUsage,
    clearCache,
    getUnsyncedSpecies,
    markSpeciesSynced,
  };
}
