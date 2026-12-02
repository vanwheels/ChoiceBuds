/**
 * useGameData Hook - Dynamic Move & Item Data Cache Manager
 * Thin React orchestration layer only: delegates raw PokeAPI fetching to
 * services/pokeapiService and cache read/merge/fetch handling to utils/cacheManager
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import type {
  GameDataCache,
  MoveData,
  ItemData,
  AbilityData,
  SpeciesLearnsetEntry,
  ChampionsUsageEntry,
  SpeciesRosterEntry,
} from '../types/pokemon';
import { VGC_ITEMS } from '../config/vgcData';
import { normalizeSpeciesForAPI } from '../services/pokeapi';
import {
  normalizeNameForAPI,
  fetchMoveData,
  fetchItemData,
  fetchAbilityData,
  fetchSpeciesLearnset,
} from '../services/pokeapiService';
import { fetchChampionsUsage, normalizeUsageCacheKey } from '../services/championsBattleData';
import {
  normalizeSlug,
  validateItemLegality,
  type RegulationId,
} from '../utils/pokemonRules';
import {
  readCacheEntry,
  runCachedFetch,
  withCacheEntry,
  createEmptyGameDataCache,
  migrateGameDataCache,
} from '../utils/cacheManager';
import { useDebouncedWrite } from './useDebouncedWrite';
import { getStorageAdapter } from '../services/storage';
import { NEVER_EXPIRES } from '../utils/cacheExpiry';
import { applyChampionsMoveOverride } from '../config/championsMoveOverrides';
import { applyMissingMoveDescriptionFallback } from '../config/missingMoveDescriptions';
import { applyMoveFlags } from '../config/moveFlags';
import { applyChampionsAbilityOverride } from '../config/championsAbilityOverrides';
import {
  applyChampionsMovepoolChanges,
  applyChampionsPatchRemovals,
  applyDatedMovepoolAdditions,
} from '../config/championsMovepoolChanges';

type Gender = 'M' | 'F' | 'N' | '';

export interface UseGameDataReturn {
  cache: GameDataCache | null;
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;

  // The item picker's pool: the items legal in `regulation`
  // (utils/pokemonRules.ts's validateItemLegality) enriched with cached
  // PokeAPI metadata. Same required-regulation rule as the getters below.
  getItems: (regulation: RegulationId) => ItemData[];

  // Every move/ability/learnset getter takes the regulation whose balance
  // patches to apply (config/championsRegulationPatches.ts). Required, not
  // defaulted, so a new caller has to decide: the calc passes its
  // regulationId, team surfaces their team's format, and surfaces with no
  // regulation of their own (Box, bulk sync) LATEST_REGULATION_ID.
  getMoveData: (moveName: string, regulation: RegulationId) => Promise<MoveData | null>;
  getCachedMove: (moveName: string, regulation: RegulationId) => MoveData | null;

  getItemData: (itemName: string) => Promise<ItemData | null>;
  getCachedItem: (itemName: string) => ItemData | null;

  getAbilityData: (abilityName: string, regulation: RegulationId) => Promise<AbilityData | null>;
  getCachedAbility: (abilityName: string, regulation: RegulationId) => AbilityData | null;

  // Species learnset operations (validates real legal movepool/abilities per species)
  getSpeciesLearnset: (
    species: string,
    gender: Gender | undefined,
    regulation: RegulationId,
  ) => Promise<SpeciesLearnsetEntry | null>;
  // Cache-only (never triggers a live fetch) - lets a caller seed a species'
  // real ability pool from this pipeline instead of @smogon/calc's own
  // bundled (and sometimes stale/incomplete) species data.
  getCachedSpeciesLearnset: (
    species: string,
    gender: Gender | undefined,
    regulation: RegulationId,
  ) => SpeciesLearnsetEntry | null;
  getEnrichedSpeciesOptions: (
    species: string,
    gender: Gender | undefined,
    regulation: RegulationId,
  ) => Promise<{ moves: MoveData[]; abilities: AbilityData[] }>;

  // Pokemon Champions ranked-usage suggestions (championsbattledata.com) -
  // null means the species has no Champions usage page, not an error
  getChampionsUsage: (species: string) => Promise<ChampionsUsageEntry | null>;
  getCachedChampionsUsage: (species: string) => ChampionsUsageEntry | null;

  clearCache: () => Promise<boolean>;

  // First-launch/delta sync tracking (see useInitialSync.ts) - which legal
  // species have already been fully synced (sprites/moves/abilities/
  // learnset/species stats), diffed against the current legal roster each
  // launch so species added by a future regulation update get synced too.
  getUnsyncedSpecies: (legalRoster: SpeciesRosterEntry[]) => SpeciesRosterEntry[];
  markSpeciesSynced: (names: string[]) => void;
}

/**
 * Custom hook for managing game data (moves, items, abilities, learnsets)
 */
export function useGameData(): UseGameDataReturn {
  const [cache, setCache] = useState<GameDataCache | null>(null);
  const [isInitialized, setIsInitialized] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Snapshot of what was actually on disk at mount (undefined when there
  // was nothing to read) - see useDebouncedWrite.ts's header. State rather
  // than a ref since it's read during render (to pass to useDebouncedWrite
  // below) and React forbids reading a ref's value there; it's set in the
  // same batch as the setCache calls below so it's never stale by the time
  // the write-through effect first runs.
  const [diskSnapshot, setDiskSnapshot] = useState<string | undefined>(undefined);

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

  // Read the persisted cache from disk on mount (SWR-style, matching
  // useDatabase.ts) - previously this always reset to empty on every launch,
  // meaning move/item/ability/learnset data could never survive a restart.
  useEffect(() => {
    let cancelled = false;
    getStorageAdapter()
      .read<GameDataCache>('game-data-cache')
      .then((persisted: GameDataCache | null) => {
        if (cancelled) return;
        setDiskSnapshot(persisted ? JSON.stringify(persisted) : undefined);
        // migrateGameDataCache backfills schemaVersion and
        // lastSyncedSpeciesNames (the latter was called
        // initialBulkSyncCompletedAt and predates the field entirely) for a
        // cache written before either existed, right here, once, rather
        // than defending against undefined everywhere else.
        setCache(persisted ? migrateGameDataCache(persisted) : createEmptyGameDataCache());
        setIsInitialized(true);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error('Error reading game data cache:', err);
        setDiskSnapshot(undefined);
        setCache(createEmptyGameDataCache());
        setIsInitialized(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced write-through to disk, once initialized - see
  // useDebouncedWrite.ts's header for why this is debounced rather than
  // firing on every single mutation (a burst of cache-miss fetches, e.g.
  // useUsageSync.ts's TTL-expiry wave, used to serialize into one full
  // multi-MB write per mutation) - and for why diskSnapshot is passed
  // through, to skip the redundant rewrite of a cache loaded unchanged.
  useDebouncedWrite(
    cache,
    isInitialized,
    (value) => getStorageAdapter().write('game-data-cache', value),
    'Error persisting game data cache:',
    undefined,
    diskSnapshot,
  );

  // Champions overrides are applied at this read boundary (not baked into
  // what's fetched/cached) so corrections are self-healing against data
  // already sitting in a user's 30-day game-data-cache.json, and any future
  // tweak to the override tables takes effect immediately - see
  // config/championsMoveOverrides.ts. applyMissingMoveDescriptionFallback
  // (config/missingMoveDescriptions.ts) rides along on the same self-healing
  // read boundary for a different reason: it's filling a PokeAPI data gap
  // (empty effect_entries on ~52 Gen 9 moves), not a Champions balance
  // difference, so it applies unconditionally and runs after the Champions
  // override so a future Champions-specific description would still win.
  //
  // `target` was added to MoveData after `flags`, and `meta` after `target` -
  // an entry cached before either addition (still valid for 30 days) is
  // missing that field despite the type now claiming it's required. Treating
  // that as a cache miss (rather than silently falling back to a wrong/
  // unknown target category, or no status/flinch/crit data for the Battle
  // Logger's status-infliction chip) forces one live re-fetch, which then
  // self-heals the cache entry going forward - same self-healing philosophy
  // as the overrides above, just for fields PokeAPI itself supplies instead
  // of a hand-authored correction table.
  const getCachedMove = useCallback(
    (moveName: string, regulation: RegulationId): MoveData | null => {
      const move = readCacheEntry(cacheRef.current?.moves, normalizeNameForAPI(moveName));
      if (!move || !move.target || !move.meta) return null;
      return applyMoveFlags(
        applyMissingMoveDescriptionFallback(applyChampionsMoveOverride(move, regulation)),
      );
    },
    [],
  );

  // A synthesized placeholder (spriteUrl === '', see the background-load
  // effect below) is deliberately treated as a cache miss regardless of its
  // expiresAt - now that cache entries never expire, TTL can't be what makes
  // it retry once PokeAPI adds real data, so this presence check does that
  // job instead, same self-healing pattern as getCachedMove's target/meta
  // check and getCachedSpeciesLearnset's hasChampionsMoveData check below.
  const getCachedItem = useCallback((itemName: string): ItemData | null => {
    const item = readCacheEntry(cacheRef.current?.items, normalizeNameForAPI(itemName));
    return item && item.spriteUrl ? item : null;
  }, []);

  const getCachedAbility = useCallback(
    (abilityName: string, regulation: RegulationId): AbilityData | null => {
      const ability = readCacheEntry(cacheRef.current?.abilities, normalizeNameForAPI(abilityName));
      return ability ? applyChampionsAbilityOverride(ability, regulation) : null;
    },
    [],
  );

  // Only layer the hand-curated championsMovepoolChanges.ts corrections on
  // top when PokeAPI itself has no "champions"-tagged move data for this
  // species yet - see hasChampionsMoveData's doc comment in types/pokemon.ts.
  // Live PokeAPI data is trusted over the hand table whenever it's available:
  // a live audit (2026-07-19, see TODO.md) found PokeAPI's own champions tag
  // for Sharpedo correctly includes Thief (confirmed in-game), while the
  // hand table (sourced from a community spreadsheet of mixed reliability)
  // incorrectly had it removed - applying both unconditionally was actively
  // introducing errors on species PokeAPI already had right.
  // applyChampionsPatchRemovals runs unconditionally, before the
  // hasChampionsMoveData gate below - see its own header comment in
  // championsMovepoolChanges.ts for why a post-launch balance-patch removal
  // is never superseded by PokeAPI's champions-tag data, tagged or not.
  // applyDatedMovepoolAdditions runs last, after every removal, so a
  // regulation's patch can re-grant a move an older table removes.
  const applyMovepoolChangesIfNeeded = (
    learnset: SpeciesLearnsetEntry,
    regulation: RegulationId,
  ): SpeciesLearnsetEntry => {
    const patched = applyChampionsPatchRemovals(learnset.species, learnset.moves);
    const gated = learnset.hasChampionsMoveData
      ? patched
      : applyChampionsMovepoolChanges(learnset.species, patched);
    return {
      ...learnset,
      moves: applyDatedMovepoolAdditions(learnset.species, gated, regulation),
    };
  };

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

  const getMoveData = useCallback(
    async (moveName: string, regulation: RegulationId): Promise<MoveData | null> => {
      const cached = getCachedMove(moveName, regulation);
      if (cached) return cached;
      const normalizedName = normalizeNameForAPI(moveName);
      const fresh = await runCachedFetch(
        setCache,
        setIsLoading,
        setError,
        'moves',
        normalizedName,
        () => fetchMoveData(normalizedName),
        `Failed to fetch move "${moveName}"`,
      );
      return fresh
        ? applyMoveFlags(
            applyMissingMoveDescriptionFallback(applyChampionsMoveOverride(fresh, regulation)),
          )
        : null;
    },
    [getCachedMove],
  );

  const getItemData = useCallback(
    async (itemName: string): Promise<ItemData | null> => {
      const cached = getCachedItem(itemName);
      if (cached) return cached;
      const normalizedName = normalizeNameForAPI(itemName);
      return runCachedFetch(
        setCache,
        setIsLoading,
        setError,
        'items',
        normalizedName,
        () => fetchItemData(normalizedName),
        `Failed to fetch item "${itemName}"`,
      );
    },
    [getCachedItem],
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
    [getCachedAbility],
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
    [getCachedSpeciesLearnset],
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
      const abilities = abilityResults.filter(
        (ability): ability is AbilityData => ability !== null,
      );

      const usage = getCachedChampionsUsage(species);
      if (usage) {
        const moveRank = new Map(usage.moves.map((m) => [normalizeSlug(m.name), m.percentage]));
        const abilityRank = new Map(
          usage.abilities.map((a) => [normalizeSlug(a.name), a.percentage]),
        );
        moves.sort((a, b) => (moveRank.get(b.name) ?? -1) - (moveRank.get(a.name) ?? -1));
        abilities.sort((a, b) => (abilityRank.get(b.name) ?? -1) - (abilityRank.get(a.name) ?? -1));
      }

      return { moves, abilities };
    },
    [getSpeciesLearnset, getMoveData, getAbilityData, getCachedChampionsUsage],
  );

  /**
   * Every item legal in `regulation`, in config/vgcData.ts's order, enriched
   * with live PokeAPI metadata as each entry is fetched and cached.
   *
   * Reads the raw cache entry directly rather than through getCachedItem -
   * that helper deliberately treats a spriteUrl-less entry (including the
   * synthesized placeholders the background-load effect below writes for
   * items PokeAPI has no sprite for yet) as a miss, so it keeps retrying
   * them. Building this list through getCachedItem meant every placeholder
   * item silently never appeared in the picker at all, contradicting that
   * effect's own "still shows up and is selectable, just without a sprite"
   * comment - any cached entry, placeholder or not, belongs in this list.
   */
  const getItems = useCallback(
    (regulation: RegulationId): ItemData[] => {
      if (!cache) return [];
      return VGC_ITEMS.filter((itemName) => validateItemLegality(itemName, regulation))
        .map((itemName) => readCacheEntry(cache.items, normalizeNameForAPI(itemName)))
        .filter((item): item is ItemData => item !== null);
    },
    [cache],
  );

  /**
   * Background-load every VGC-legal item once the cache is ready, so the
   * global items collection is complete rather than populated one-slot-at-a-time.
   *
   * Some configured items (newly-introduced Mega Stones this game added for
   * species that never had one in mainline Pokemon, e.g. Falinksite,
   * Scovillainite) don't exist in PokeAPI yet and 404. Rather than silently
   * dropping them from the picker, synthesize a minimal placeholder entry so
   * every item in VGC_ITEMS still shows up and is selectable, just without
   * a sprite/description until PokeAPI catches up.
   */
  useEffect(() => {
    if (!isInitialized) return;
    VGC_ITEMS.filter((itemName) => !getCachedItem(itemName)).forEach((itemName) => {
      getItemData(itemName).then((data) => {
        if (data) return;
        const normalizedName = normalizeNameForAPI(itemName);
        const now = Date.now();
        const fallback: ItemData = {
          name: normalizedName,
          category: 'unknown',
          effect: 'No effect data available',
          description: 'No description available',
          spriteUrl: '', // empty spriteUrl is what getCachedItem treats as a permanent miss, so this keeps retrying every launch instead of being frozen forever
          cachedAt: now,
          expiresAt: NEVER_EXPIRES,
        };
        setCache((prev) => (prev ? withCacheEntry(prev, 'items', normalizedName, fallback) : prev));
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInitialized]);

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
    [getCachedChampionsUsage],
  );

  const clearCache = useCallback(async (): Promise<boolean> => {
    setCache(createEmptyGameDataCache());
    setError(null);
    return true;
  }, []);

  const getUnsyncedSpecies = useCallback(
    (legalRoster: SpeciesRosterEntry[]): SpeciesRosterEntry[] => {
      const synced = new Set(cache?.lastSyncedSpeciesNames ?? []);
      return legalRoster.filter((entry) => !synced.has(entry.name));
    },
    [cache],
  );

  const markSpeciesSynced = useCallback((names: string[]) => {
    setCache((prev) => {
      if (!prev) return prev;
      const merged = new Set([...prev.lastSyncedSpeciesNames, ...names]);
      return { ...prev, lastSyncedSpeciesNames: [...merged] };
    });
  }, []);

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
