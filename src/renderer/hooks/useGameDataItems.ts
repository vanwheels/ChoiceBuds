/**
 * useGameDataItems - useGameData's item slice: the cached/fetching item
 * getters, the regulation-filtered item list, and the background loader that
 * fills the cache with every VGC item once it's ready. Internal to
 * useGameData, which owns the cache state this reads and writes.
 */

import { useCallback, useEffect, type Dispatch, type SetStateAction } from 'react';
import type { GameDataCache, ItemData } from '../types/pokemon';
import { VGC_ITEMS } from '../config/vgcData';
import { normalizeNameForAPI, fetchItemData } from '../services/pokeapiService';
import { validateItemLegality, type RegulationId } from '../utils/pokemonRules';
import { readCacheEntry, runCachedFetch, withCacheEntry } from '../utils/cacheManager';
import { NEVER_EXPIRES } from '../utils/cacheExpiry';

export interface GameDataItemsDeps {
  cache: GameDataCache | null;
  /** Latest-value ref of `cache` - see useGameData's cacheRef comment for why getters read it. */
  cacheRef: { readonly current: GameDataCache | null };
  setCache: Dispatch<SetStateAction<GameDataCache | null>>;
  setIsLoading: Dispatch<SetStateAction<boolean>>;
  setError: Dispatch<SetStateAction<string | null>>;
  isInitialized: boolean;
}

export interface GameDataItems {
  getItems: (regulation: RegulationId) => ItemData[];
  getItemData: (itemName: string) => Promise<ItemData | null>;
  getCachedItem: (itemName: string) => ItemData | null;
}

/** Item getters and background item loading over useGameData's cache. */
export function useGameDataItems({
  cache,
  cacheRef,
  setCache,
  setIsLoading,
  setError,
  isInitialized,
}: GameDataItemsDeps): GameDataItems {
  // A synthesized placeholder (spriteUrl === '', see the background-load
  // effect below) is deliberately treated as a cache miss regardless of its
  // expiresAt - now that cache entries never expire, TTL can't be what makes
  // it retry once PokeAPI adds real data, so this presence check does that
  // job instead, same self-healing pattern as getCachedMove's target/meta
  // check and getCachedSpeciesLearnset's hasChampionsMoveData check.
  const getCachedItem = useCallback(
    (itemName: string): ItemData | null => {
      const item = readCacheEntry(cacheRef.current?.items, normalizeNameForAPI(itemName));
      return item && item.spriteUrl ? item : null;
    },
    [cacheRef],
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
    [getCachedItem, setCache, setIsLoading, setError],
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

  return { getItems, getItemData, getCachedItem };
}
