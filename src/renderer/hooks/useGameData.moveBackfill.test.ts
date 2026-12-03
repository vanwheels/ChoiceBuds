/**
 * Move cache entries saved before MoveData.target / MoveData.meta existed:
 * getCachedMove treats them as a miss, and getMoveData backfills them with at
 * most one live fetch per session, so an offline user doesn't fire a failing
 * request on every read.
 */

import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useGameData } from './useGameData';
import type { GameDataCache, MoveData } from '../types/pokemon';
import { fetchMoveData } from '../services/pokeapiService';

vi.mock('../services/pokeapiService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../services/pokeapiService')>()),
  fetchMoveData: vi.fn(),
}));

const NOW = Date.now();

function makeMove(overrides: Partial<MoveData> = {}): MoveData {
  return {
    name: 'tackle',
    type: 'normal',
    category: 'physical',
    power: 40,
    pp: 35,
    accuracy: 100,
    description: 'Inflicts regular damage.',
    flags: [],
    target: 'selected-pokemon',
    meta: { ailment: 'none', ailmentChance: 0, flinchChance: 0, critRate: 0 },
    cachedAt: NOW,
    expiresAt: NOW + 100_000,
    ...overrides,
  };
}

/** A pre-`target` cache entry: the field is absent despite the type requiring it. */
function makeLegacyMove(missing: 'target' | 'meta'): MoveData {
  const move = makeMove();
  delete (move as Partial<MoveData>)[missing];
  return move;
}

async function renderWithMoves(moves: Record<string, MoveData>) {
  const cache: GameDataCache = {
    schemaVersion: 1,
    moves,
    items: {},
    abilities: {},
    learnsets: {},
    usage: {},
    lastCleaned: NOW,
    lastSyncedSpeciesNames: [],
  };
  vi.mocked(window.electron.readGameDataCache).mockResolvedValueOnce(cache);
  const { result } = renderHook(() => useGameData());
  await waitFor(() => expect(result.current.isInitialized).toBe(true));
  return result;
}

describe('target/meta backfill on legacy move cache entries', () => {
  it.each(['target', 'meta'] as const)(
    'getMoveData tries a failed backfill only once per session (missing %s)',
    async (missing) => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const result = await renderWithMoves({ tackle: makeLegacyMove(missing) });
      vi.mocked(fetchMoveData).mockClear();
      vi.mocked(fetchMoveData).mockRejectedValue(new Error('network down'));

      expect(await result.current.getMoveData('tackle', 'REG-MC')).toBeNull();
      expect(await result.current.getMoveData('tackle', 'REG-MC')).toBeNull();
      expect(await result.current.getMoveData('tackle', 'REG-MC')).toBeNull();
      expect(fetchMoveData).toHaveBeenCalledTimes(1);

      vi.mocked(fetchMoveData).mockReset();
      consoleErrorSpy.mockRestore();
    },
  );

  it('a new session retries a backfill that failed in the previous one', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(fetchMoveData).mockClear();
    vi.mocked(fetchMoveData).mockRejectedValue(new Error('network down'));

    const first = await renderWithMoves({ tackle: makeLegacyMove('target') });
    await first.current.getMoveData('tackle', 'REG-MC');
    const second = await renderWithMoves({ tackle: makeLegacyMove('target') });
    await second.current.getMoveData('tackle', 'REG-MC');
    expect(fetchMoveData).toHaveBeenCalledTimes(2);

    vi.mocked(fetchMoveData).mockReset();
    consoleErrorSpy.mockRestore();
  });

  it('a successful backfill heals the entry and is not repeated', async () => {
    const result = await renderWithMoves({ tackle: makeLegacyMove('target') });
    vi.mocked(fetchMoveData).mockClear();
    vi.mocked(fetchMoveData).mockResolvedValueOnce(makeMove());

    const fetched = await result.current.getMoveData('tackle', 'REG-MC');
    expect(fetched?.target).toBe('selected-pokemon');
    await waitFor(() =>
      expect(result.current.getCachedMove('tackle', 'REG-MC')?.target).toBe('selected-pokemon'),
    );
    await result.current.getMoveData('tackle', 'REG-MC');
    expect(fetchMoveData).toHaveBeenCalledTimes(1);
  });
});
