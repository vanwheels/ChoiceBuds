/**
 * useGameDataPersistence - owns the game-data cache state and its disk
 * round trip: read once on mount (SWR-style, matching useDatabase.ts), then a
 * debounced write-through on every change. Also owns the cache's
 * synced-species bookkeeping, the one piece of cache state that isn't a
 * fetched entry. Internal to useGameData.
 */

import { useState, useEffect, useCallback, type Dispatch, type SetStateAction } from 'react';
import type { GameDataCache, SpeciesRosterEntry } from '../types/pokemon';
import { createEmptyGameDataCache, migrateGameDataCache } from '../utils/cacheManager';
import { useDebouncedWrite } from './useDebouncedWrite';
import { getStorageAdapter } from '../services/storage';

export interface GameDataPersistence {
  cache: GameDataCache | null;
  setCache: Dispatch<SetStateAction<GameDataCache | null>>;
  /** True once the on-disk cache (or an empty one, on a read failure) is loaded. */
  isInitialized: boolean;
  /** Roster entries not yet in the cache's lastSyncedSpeciesNames - see useInitialSync.ts. */
  getUnsyncedSpecies: (legalRoster: SpeciesRosterEntry[]) => SpeciesRosterEntry[];
  markSpeciesSynced: (names: string[]) => void;
}

/** Load the persisted game-data cache and keep it written back to disk. */
export function useGameDataPersistence(): GameDataPersistence {
  const [cache, setCache] = useState<GameDataCache | null>(null);
  const [isInitialized, setIsInitialized] = useState<boolean>(false);

  // Snapshot of what was actually on disk at mount (undefined when there
  // was nothing to read) - see useDebouncedWrite.ts's header. State rather
  // than a ref since it's read during render (to pass to useDebouncedWrite
  // below) and React forbids reading a ref's value there; it's set in the
  // same batch as the setCache calls below so it's never stale by the time
  // the write-through effect first runs.
  const [diskSnapshot, setDiskSnapshot] = useState<string | undefined>(undefined);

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

  // Debounced rather than firing on every mutation: a burst of cache-miss
  // fetches (e.g. useUsageSync.ts's TTL-expiry wave) used to serialize into
  // one full multi-MB write per mutation. diskSnapshot skips the redundant
  // rewrite of a cache loaded unchanged - see useDebouncedWrite.ts's header.
  useDebouncedWrite(
    cache,
    isInitialized,
    (value) => getStorageAdapter().write('game-data-cache', value),
    'Error persisting game data cache:',
    undefined,
    diskSnapshot,
  );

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

  return { cache, setCache, isInitialized, getUnsyncedSpecies, markSpeciesSynced };
}
