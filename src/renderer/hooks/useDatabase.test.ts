import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useDatabase, createCacheEntry } from './useDatabase';
import { NEVER_EXPIRES } from '../utils/cacheExpiry';
import { CACHE_WRITE_DEBOUNCE_MS } from './useDebouncedWrite';
import type { PokeAPICache, PokeAPICacheEntry } from '../types/pokemon';

const BASE_STATS = {
  hp: 60,
  attack: 65,
  defense: 60,
  specialAttack: 130,
  specialDefense: 75,
  speed: 110,
};
const NOW = Date.now();

function makeEntry(overrides: Partial<PokeAPICacheEntry> = {}): PokeAPICacheEntry {
  return {
    species: 'gengar',
    pokedexNumber: 94,
    types: ['ghost', 'poison'],
    baseStats: BASE_STATS,
    spriteUrl: 'https://example.com/gengar.png',
    abilities: ['cursed-body'],
    cachedAt: NOW,
    expiresAt: NOW + 100_000,
    ...overrides,
  };
}

function makeCache(
  entries: Record<string, PokeAPICacheEntry> = {},
  overrides: Partial<PokeAPICache> = {},
): PokeAPICache {
  return { version: 1, entries, lastCleaned: NOW, ...overrides };
}

describe('useDatabase', () => {
  it('initializes an empty cache and persists it when none exists on disk', async () => {
    const { result } = renderHook(() => useDatabase());
    await waitFor(() => expect(result.current.isInitialized).toBe(true));

    expect(result.current.cache).toEqual(expect.objectContaining({ version: 1, entries: {} }));
    // Write-through is debounced (see useDebouncedWrite.ts) rather than
    // immediate, so this needs to wait for the debounce window.
    await waitFor(() =>
      expect(window.electron.writePokeAPICache).toHaveBeenCalledWith(
        expect.objectContaining({ version: 1, entries: {} }),
      ),
    );
  });

  it('loads a persisted cache from disk without immediately overwriting it', async () => {
    const cache = makeCache({ gengar: makeEntry() });
    vi.mocked(window.electron.readPokeAPICache).mockResolvedValueOnce(cache);

    const { result } = renderHook(() => useDatabase());
    await waitFor(() => expect(result.current.isInitialized).toBe(true));

    expect(result.current.cache?.entries.gengar).toEqual(makeEntry());
    expect(window.electron.writePokeAPICache).not.toHaveBeenCalled();
  });

  it('does not rewrite a cache loaded unchanged from disk, even after the debounce window elapses', async () => {
    const cache = makeCache({ gengar: makeEntry() });
    vi.mocked(window.electron.readPokeAPICache).mockResolvedValueOnce(cache);

    const { result } = renderHook(() => useDatabase());
    await waitFor(() => expect(result.current.isInitialized).toBe(true));

    // Wait past the debounce window (see useDebouncedWrite.ts) to confirm
    // the write is skipped outright, not merely delayed.
    await new Promise((resolve) => setTimeout(resolve, CACHE_WRITE_DEBOUNCE_MS + 100));
    expect(window.electron.writePokeAPICache).not.toHaveBeenCalled();
  });

  it('sets an error and still initializes when reading the cache throws', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(window.electron.readPokeAPICache).mockRejectedValueOnce(new Error('disk error'));

    const { result } = renderHook(() => useDatabase());
    await waitFor(() => expect(result.current.isInitialized).toBe(true));

    expect(result.current.error).toBe('disk error');
    consoleErrorSpy.mockRestore();
  });

  it('background revalidation cleans expired entries when the clean interval has elapsed', async () => {
    const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const eightDaysAgo = Date.now() - 8 * 24 * 60 * 60 * 1000;
    const cache = makeCache(
      {
        gengar: makeEntry({ expiresAt: Date.now() - 1000 }),
        rillaboom: makeEntry({ species: 'rillaboom', expiresAt: Date.now() + 100_000 }),
      },
      { lastCleaned: eightDaysAgo },
    );
    vi.mocked(window.electron.readPokeAPICache).mockResolvedValueOnce(cache);

    const { result } = renderHook(() => useDatabase());
    await waitFor(() => expect(result.current.isInitialized).toBe(true));
    await waitFor(() => expect(result.current.isRevalidating).toBe(false));

    expect(result.current.cache?.entries.gengar).toBeUndefined();
    expect(result.current.cache?.entries.rillaboom).toBeDefined();
    consoleLogSpy.mockRestore();
  });

  it('getCachedEntry normalizes species casing/whitespace and returns null for a miss', async () => {
    const cache = makeCache({ gengar: makeEntry() });
    vi.mocked(window.electron.readPokeAPICache).mockResolvedValueOnce(cache);

    const { result } = renderHook(() => useDatabase());
    await waitFor(() => expect(result.current.isInitialized).toBe(true));

    expect(result.current.getCachedEntry(' Gengar ')).toEqual(makeEntry());
    expect(result.current.getCachedEntry('rillaboom')).toBeNull();
  });

  it('getCachedEntry returns null for an expired entry', async () => {
    const cache = makeCache({ gengar: makeEntry({ expiresAt: Date.now() - 1000 }) });
    vi.mocked(window.electron.readPokeAPICache).mockResolvedValueOnce(cache);

    const { result } = renderHook(() => useDatabase());
    await waitFor(() => expect(result.current.isInitialized).toBe(true));

    expect(result.current.getCachedEntry('gengar')).toBeNull();
    expect(result.current.isCacheEntryValid('gengar')).toBe(false);
  });

  it('setCacheEntry normalizes the species key, updates state immediately, and persists via the debounced write-through', async () => {
    const { result } = renderHook(() => useDatabase());
    await waitFor(() => expect(result.current.isInitialized).toBe(true));

    let success = false;
    await act(async () => {
      success = await result.current.setCacheEntry(' Gengar ', makeEntry());
    });

    expect(success).toBe(true);
    expect(result.current.getCachedEntry('gengar')).toEqual(makeEntry());
    await waitFor(() =>
      expect(window.electron.writePokeAPICache).toHaveBeenCalledWith(
        expect.objectContaining({ entries: { gengar: makeEntry() } }),
      ),
    );
  });

  it('setCacheEntry keeps every entry when called concurrently through one captured (stale) reference', async () => {
    const { result } = renderHook(() => useDatabase());
    await waitFor(() => expect(result.current.isInitialized).toBe(true));

    // Mirrors useInitialSync: one databaseState captured at effect start, many writes in flight at once
    const { setCacheEntry } = result.current;
    await act(async () => {
      await Promise.all(
        ['gengar', 'rillaboom', 'incineroar'].map((name) =>
          setCacheEntry(name, makeEntry({ species: name })),
        ),
      );
    });

    expect(Object.keys(result.current.cache!.entries).sort()).toEqual([
      'gengar',
      'incineroar',
      'rillaboom',
    ]);
  });

  it('setCacheEntry updates state optimistically even when the underlying debounced write later fails', async () => {
    // The write-through effect no longer gates state on disk success - a
    // failed/rejected write is log-only (see useDebouncedWrite.ts), same
    // as useGameDataPersistence.ts's write-through already behaves. The in-memory
    // cache is the source of truth for the running session; a failed
    // write just means next launch re-fetches whatever didn't persist.
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { result } = renderHook(() => useDatabase());
    await waitFor(() => expect(result.current.isInitialized).toBe(true));
    vi.mocked(window.electron.writePokeAPICache).mockRejectedValueOnce(new Error('disk error'));

    let success = false;
    await act(async () => {
      success = await result.current.setCacheEntry('gengar', makeEntry());
    });

    expect(success).toBe(true);
    expect(result.current.getCachedEntry('gengar')).toEqual(makeEntry());
    await waitFor(() =>
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Error persisting PokeAPI cache:',
        expect.any(Error),
      ),
    );
    consoleErrorSpy.mockRestore();
  });

  it('cleanExpiredEntries removes only expired entries', async () => {
    const cache = makeCache({
      gengar: makeEntry({ expiresAt: Date.now() - 1000 }),
      rillaboom: makeEntry({ species: 'rillaboom', expiresAt: Date.now() + 100_000 }),
    });
    vi.mocked(window.electron.readPokeAPICache).mockResolvedValueOnce(cache);

    const { result } = renderHook(() => useDatabase());
    await waitFor(() => expect(result.current.isInitialized).toBe(true));

    await act(async () => {
      await result.current.cleanExpiredEntries();
    });

    expect(Object.keys(result.current.cache?.entries ?? {})).toEqual(['rillaboom']);
  });

  it('clearCache resets to an empty cache', async () => {
    const cache = makeCache({ gengar: makeEntry() });
    vi.mocked(window.electron.readPokeAPICache).mockResolvedValueOnce(cache);

    const { result } = renderHook(() => useDatabase());
    await waitFor(() => expect(result.current.isInitialized).toBe(true));

    await act(async () => {
      await result.current.clearCache();
    });

    expect(result.current.cache?.entries).toEqual({});
  });

  it('refreshCache re-reads the cache from disk', async () => {
    const { result } = renderHook(() => useDatabase());
    await waitFor(() => expect(result.current.isInitialized).toBe(true));

    const cache = makeCache({ gengar: makeEntry() });
    vi.mocked(window.electron.readPokeAPICache).mockResolvedValueOnce(cache);

    await act(async () => {
      await result.current.refreshCache();
    });

    expect(result.current.getCachedEntry('gengar')).toEqual(makeEntry());
  });
});

describe('createCacheEntry', () => {
  it('builds an entry that never expires, normalizing the species key', () => {
    const entry = createCacheEntry(
      ' Gengar ',
      94,
      ['ghost', 'poison'],
      BASE_STATS,
      'https://example.com/gengar.png',
      ['cursed-body'],
    );

    expect(entry.species).toBe('gengar');
    expect(entry.expiresAt).toBe(NEVER_EXPIRES);
    expect(entry.baseStats).toEqual(BASE_STATS);
  });
});
