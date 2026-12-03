import { vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useDamageCalc } from './useDamageCalc';
import type { UseGameDataReturn } from './useGameData';
import type { RegulationId } from '../utils/pokemonRules';

// Shared setup for useDamageCalc's split test files (state, options, stats,
// results), kept in one place so they all mock the same game-data surface.

export const ZERO_STATS = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

export function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (err: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

export function setup(
  overrides: { getEnrichedSpeciesOptions?: UseGameDataReturn['getEnrichedSpeciesOptions'] } = {},
  defaultRegulation: RegulationId = 'REG-MB',
) {
  const getEnrichedSpeciesOptions =
    overrides.getEnrichedSpeciesOptions ?? vi.fn().mockResolvedValue({ moves: [], abilities: [] });
  const gameDataState: UseGameDataReturn = {
    cache: null,
    isInitialized: true,
    isLoading: false,
    error: null,
    getItems: vi.fn().mockReturnValue([]),
    getMoveData: vi.fn(),
    getCachedMove: vi.fn(),
    getItemData: vi.fn(),
    getCachedItem: vi.fn(),
    getAbilityData: vi.fn(),
    getCachedAbility: vi.fn(),
    getSpeciesLearnset: vi.fn(),
    getCachedSpeciesLearnset: vi.fn(),
    getEnrichedSpeciesOptions,
    getChampionsUsage: vi.fn(),
    getCachedChampionsUsage: vi.fn(),
    clearCache: vi.fn(),
    getUnsyncedSpecies: vi.fn(),
    markSpeciesSynced: vi.fn(),
  };

  const { result } = renderHook(() => useDamageCalc(gameDataState, defaultRegulation));
  return { result, getEnrichedSpeciesOptions };
}
