/**
 * Move cache entries saved before MoveData.effectChance existed: they keep
 * rendering (without a number), and getMoveData re-fetches them once to fill
 * the chance in, keeping the old entry if that fetch fails.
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
    name: 'thunderbolt',
    type: 'electric',
    category: 'special',
    power: 90,
    pp: 15,
    accuracy: 100,
    description: 'Has a chance to paralyze the target.',
    flags: [],
    target: 'selected-pokemon',
    meta: { ailment: 'paralysis', ailmentChance: 10, flinchChance: 0, critRate: 0 },
    cachedAt: NOW,
    expiresAt: NOW + 100_000,
    ...overrides,
  };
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

describe('effectChance on legacy move cache entries', () => {
  it('getCachedMove still renders a legacy entry, without a number', async () => {
    const result = await renderWithMoves({ thunderbolt: makeMove() });
    expect(result.current.getCachedMove('thunderbolt', 'REG-MC')?.description).toBe(
      'Has a chance to paralyze the target.',
    );
  });

  it('getMoveData re-fetches a legacy chance entry and serves the filled text after', async () => {
    const result = await renderWithMoves({ thunderbolt: makeMove() });
    vi.mocked(fetchMoveData).mockResolvedValueOnce(makeMove({ effectChance: 10 }));

    const fetched = await result.current.getMoveData('thunderbolt', 'REG-MC');
    expect(fetchMoveData).toHaveBeenCalledWith('thunderbolt');
    expect(fetched?.description).toBe('Has a 10% chance to paralyze the target.');
    await waitFor(() =>
      expect(result.current.getCachedMove('thunderbolt', 'REG-MC')?.description).toBe(
        'Has a 10% chance to paralyze the target.',
      ),
    );
  });

  it('getMoveData keeps the legacy entry when the re-fetch fails', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const result = await renderWithMoves({ thunderbolt: makeMove() });
    vi.mocked(fetchMoveData).mockRejectedValueOnce(new Error('network down'));

    const fetched = await result.current.getMoveData('thunderbolt', 'REG-MC');
    expect(fetched?.description).toBe('Has a chance to paralyze the target.');
    consoleErrorSpy.mockRestore();
  });

  it('getMoveData tries a failed re-fetch only once per session', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const result = await renderWithMoves({ thunderbolt: makeMove() });
    vi.mocked(fetchMoveData).mockClear();
    vi.mocked(fetchMoveData).mockRejectedValueOnce(new Error('network down'));

    await result.current.getMoveData('thunderbolt', 'REG-MC');
    const second = await result.current.getMoveData('thunderbolt', 'REG-MC');
    expect(fetchMoveData).toHaveBeenCalledTimes(1);
    expect(second?.description).toBe('Has a chance to paralyze the target.');
    consoleErrorSpy.mockRestore();
  });

  it('getMoveData does not re-fetch again after a successful refresh', async () => {
    const result = await renderWithMoves({ thunderbolt: makeMove() });
    vi.mocked(fetchMoveData).mockClear();
    vi.mocked(fetchMoveData).mockResolvedValueOnce(makeMove({ effectChance: 10 }));

    await result.current.getMoveData('thunderbolt', 'REG-MC');
    await waitFor(() =>
      expect(result.current.getCachedMove('thunderbolt', 'REG-MC')?.effectChance).toBe(10),
    );
    await result.current.getMoveData('thunderbolt', 'REG-MC');
    expect(fetchMoveData).toHaveBeenCalledTimes(1);
  });

  it('getMoveData does not re-fetch a legacy entry with no chance clause', async () => {
    const result = await renderWithMoves({
      tackle: makeMove({ name: 'tackle', description: 'Inflicts regular damage.' }),
    });
    vi.mocked(fetchMoveData).mockClear();
    await result.current.getMoveData('tackle', 'REG-MC');
    expect(fetchMoveData).not.toHaveBeenCalled();
  });
});
