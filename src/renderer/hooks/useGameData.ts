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
  fetchAbilityData,
  fetchSpeciesLearnset,
} from '../services/pokeapiService';
import { fetchChampionsUsage, normalizeUsageCacheKey } from '../services/championsBattleData';
import type { RegulationId } from '../utils/pokemonRules';
import { readCacheEntry, runCachedFetch, createEmptyGameDataCache } from '../utils/cacheManager';
import { applyChampionsAbilityOverride } from '../config/championsAbilityOverrides';
import { applyMovepoolChangesIfNeeded, sortOptionsByUsage } from '../utils/gameDataReadBoundary';
import { useGameDataPersistence } from './useGameDataPersistence';
import { useGameDataItems } from './useGameDataItems';
import { useGameDataMoves } from './useGameDataMoves';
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

  // Latest-value ref that every cache getter reads (here and in the
  // useGameDataMoves/useGameDataItems slices it's passed to), so no getter
  // lists `cache` as a useCallback dependency. A getter that did would get a
  // new identity on every setCache anywhere in the app, re-firing consumer
  // effects that depend on it (e.g. EditOverlays.tsx) and cascading into an
  // infinite update loop - see
  // docs/investigations/web-teamcard-expand-infinite-loop.md. Synced via
  // effect because react-hooks/refs forbids mutating a ref mid-render; getters
  // only run from handlers, effects or promise continuations, all after this
  // effect applies, so none reads a stale ref.
  const cacheRef = useRef(cache);
  useEffect(() => {
    cacheRef.current = cache;
  }, [cache]);

  // Read-time corrections live in utils/gameDataReadBoundary.ts.
  const { getCachedMove, getMoveData } = useGameDataMoves({
    cacheRef,
    setCache,
    setIsLoading,
    setError,
  });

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
      // target/meta check (useGameDataMoves.ts): treat it as a cache miss so users get the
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
