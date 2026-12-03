/**
 * useGameDataMoves - useGameData's move slice: the cache-only and fetching
 * move getters, both passed through utils/gameDataReadBoundary.ts's
 * read-time corrections. Internal to useGameData, which owns the cache state
 * this reads and writes.
 */

import { useCallback, useRef, type Dispatch, type SetStateAction } from 'react';
import type { GameDataCache, MoveData } from '../types/pokemon';
import { normalizeNameForAPI, fetchMoveData } from '../services/pokeapiService';
import type { RegulationId } from '../utils/pokemonRules';
import { readCacheEntry, runCachedFetch } from '../utils/cacheManager';
import { applyMoveReadBoundary } from '../utils/gameDataReadBoundary';
import { isMissingEffectChance } from '../utils/moveEffectChance';

export interface GameDataMovesDeps {
  /** Latest-value ref of `cache` - see useGameData's cacheRef comment for why getters read it. */
  cacheRef: { readonly current: GameDataCache | null };
  setCache: Dispatch<SetStateAction<GameDataCache | null>>;
  setIsLoading: Dispatch<SetStateAction<boolean>>;
  setError: Dispatch<SetStateAction<string | null>>;
}

export interface GameDataMoves {
  getCachedMove: (moveName: string, regulation: RegulationId) => MoveData | null;
  getMoveData: (moveName: string, regulation: RegulationId) => Promise<MoveData | null>;
}

/** Move getters over useGameData's cache. */
export function useGameDataMoves({
  cacheRef,
  setCache,
  setIsLoading,
  setError,
}: GameDataMovesDeps): GameDataMoves {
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
    [cacheRef],
  );

  // Moves whose legacy cache entry has had its one backfill fetch this
  // session. A failure isn't written back, so without this an offline user
  // re-fires a failing request on every read; the next session tries again.
  const legacyRefetched = useRef(new Set<string>());

  const getMoveData = useCallback(
    async (moveName: string, regulation: RegulationId): Promise<MoveData | null> => {
      const normalizedName = normalizeNameForAPI(moveName);
      const cached = getCachedMove(moveName, regulation);
      const attempted = legacyRefetched.current.has(normalizedName);
      if (cached) {
        // An entry cached before effectChance was stored still renders (the
        // calc's cache-only getCachedMove path relies on that), but this
        // async path re-fetches it once so its chance text gains the number,
        // keeping the old entry if that fetch fails.
        if (!isMissingEffectChance(cached) || attempted) return cached;
        legacyRefetched.current.add(normalizedName);
      } else if (readCacheEntry(cacheRef.current?.moves, normalizedName)) {
        // A live entry getCachedMove rejected for missing target/meta: it
        // stays unusable after a failed backfill, so a capped read is a miss.
        if (attempted) return null;
        legacyRefetched.current.add(normalizedName);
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
    [getCachedMove, cacheRef, setCache, setIsLoading, setError],
  );

  return { getCachedMove, getMoveData };
}
