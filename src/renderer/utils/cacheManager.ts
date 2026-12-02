/**
 * Generic read/merge/fetch-orchestration utilities for GameDataCache sections
 * (moves, items, abilities, learnsets, usage). Centralizes expiration checks and the
 * functional setState pattern needed so concurrent fetches never stomp each
 * other's cache writes.
 */

import type { Dispatch, SetStateAction } from 'react';
import type { GameDataCache } from '../types/pokemon';

interface Expirable {
  expiresAt: number;
}

/**
 * Reads a single entry out of a cache section, returning null if missing or expired
 */
export function readCacheEntry<T extends Expirable>(
  section: Record<string, T> | undefined,
  key: string,
): T | null {
  const entry = section?.[key];
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) return null;
  return entry;
}

type CacheSection = 'moves' | 'items' | 'abilities' | 'learnsets' | 'usage';

/**
 * Returns a new cache with a single entry merged into one section.
 * Pass the previous cache from a functional setState update (never a
 * closured snapshot) so concurrent writes merge instead of overwriting.
 */
export function withCacheEntry<K extends CacheSection>(
  cache: GameDataCache,
  section: K,
  key: string,
  value: GameDataCache[K][string],
): GameDataCache {
  return {
    ...cache,
    [section]: {
      ...cache[section],
      [key]: value,
    },
  };
}

/** Current on-disk shape version for GameDataCache - see GameDataCache.schemaVersion. */
const GAME_DATA_CACHE_SCHEMA_VERSION = 1;

/**
 * Builds a fresh, empty GameDataCache (used on init and on clear)
 */
export function createEmptyGameDataCache(): GameDataCache {
  return {
    schemaVersion: GAME_DATA_CACHE_SCHEMA_VERSION,
    moves: {},
    items: {},
    abilities: {},
    learnsets: {},
    usage: {},
    lastCleaned: Date.now(),
    lastSyncedSpeciesNames: [],
  };
}

/**
 * Migration hook point for GameDataCache - runs once per load (see
 * useGameDataPersistence.ts's mount effect). No migrations exist yet beyond
 * backfilling schemaVersion and lastSyncedSpeciesNames for a cache written
 * before they existed; a future on-disk shape change bumps
 * GAME_DATA_CACHE_SCHEMA_VERSION and adds its upgrade step here, keyed off
 * persisted.schemaVersion.
 */
export function migrateGameDataCache(persisted: GameDataCache): GameDataCache {
  return {
    ...persisted,
    schemaVersion: persisted.schemaVersion ?? GAME_DATA_CACHE_SCHEMA_VERSION,
    lastSyncedSpeciesNames: persisted.lastSyncedSpeciesNames ?? [],
  };
}

/**
 * Concurrency handler for a single cache-backed fetch: flips loading state,
 * merges a successful result into its cache section via a functional setState
 * update (so parallel in-flight fetches never stomp each other), and surfaces
 * failures through the shared error state. This is the one place a fetch
 * result touches React state - callers only supply the fetcher itself.
 */
export async function runCachedFetch<K extends CacheSection>(
  setCache: Dispatch<SetStateAction<GameDataCache | null>>,
  setIsLoading: Dispatch<SetStateAction<boolean>>,
  setError: Dispatch<SetStateAction<string | null>>,
  section: K,
  key: string,
  fetcher: () => Promise<GameDataCache[K][string] | null>,
  errorMessage: string,
): Promise<GameDataCache[K][string] | null> {
  setIsLoading(true);
  try {
    const result = await fetcher();
    if (result) {
      setCache((prev) => (prev ? withCacheEntry(prev, section, key, result) : prev));
      setError(null);
    }
    return result;
  } catch (err) {
    setError(err instanceof Error ? err.message : errorMessage);
    console.error(errorMessage, err);
    return null;
  } finally {
    setIsLoading(false);
  }
}
