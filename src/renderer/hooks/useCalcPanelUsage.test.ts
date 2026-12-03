import { describe, it, expect, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import type { NatureName } from '@smogon/calc/dist/data/interface';
import { useCalcPanelUsage, type CalcPanelUsageOptions } from './useCalcPanelUsage';
import type { UseGameDataReturn } from './useGameData';
import type { ChampionsUsageEntry } from '../types/gameData';

const SPREAD = { hp: 32, atk: 0, def: 4, spa: 0, spd: 30, spe: 0 };

function makeUsage(overrides: Partial<ChampionsUsageEntry> = {}): ChampionsUsageEntry {
  return {
    species: 'Incineroar',
    season: 'Season M-3',
    moves: [
      { name: 'Fake Out', percentage: 90 },
      { name: 'Parting Shot', percentage: 70 },
    ],
    items: [{ name: 'Sitrus Berry', percentage: 40 }],
    abilities: [{ name: 'Intimidate', percentage: 99 }],
    natures: [{ name: 'Careful', percentage: 50 }],
    statSpreads: [{ percentage: 20, points: SPREAD }],
    columnPosition: 1,
    cachedAt: 0,
    expiresAt: 0,
    ...overrides,
  };
}

function makeGameData(getChampionsUsage: UseGameDataReturn['getChampionsUsage']) {
  return { getChampionsUsage } as unknown as UseGameDataReturn;
}

const OPTIONS: CalcPanelUsageOptions = {
  species: '',
  speciesOptions: ['Incineroar', 'Rillaboom'],
  natureOptions: ['Adamant', 'Careful'] as NatureName[],
  abilityOptions: ['Blaze', 'Intimidate'],
  itemOptions: ['Leftovers', 'Sitrus Berry'],
  moveOptions: ['Fake Out', 'Parting Shot'],
};

describe('useCalcPanelUsage', () => {
  it('a fresh species pick fills ability/item/nature/SPs/moves from each #1 entry', async () => {
    const onChange = vi.fn();
    const gameData = makeGameData(vi.fn().mockResolvedValue(makeUsage()));
    const { result } = renderHook(() => useCalcPanelUsage(OPTIONS, gameData, onChange));
    await act(() => result.current.autoFillFromUsage('Incineroar'));
    expect(onChange).toHaveBeenCalledWith({
      ability: 'Intimidate',
      item: 'Sitrus Berry',
      nature: 'Careful',
      sps: SPREAD,
      moves: [
        { name: 'Fake Out', isCrit: false },
        { name: 'Parting Shot', isCrit: false },
        { name: '', isCrit: false },
        { name: '', isCrit: false },
      ],
    });
  });

  it('a superseded fetch never applies over a newer pick', async () => {
    const onChange = vi.fn();
    let resolveSlow: (e: ChampionsUsageEntry) => void = () => {};
    const slow = new Promise<ChampionsUsageEntry>((r) => (resolveSlow = r));
    const fast = makeUsage({ abilities: [{ name: 'Grassy Surge', percentage: 95 }] });
    const getUsage = vi.fn().mockReturnValueOnce(slow).mockResolvedValueOnce(fast);
    const { result } = renderHook(() =>
      useCalcPanelUsage(OPTIONS, makeGameData(getUsage), onChange),
    );
    let first: Promise<void> = Promise.resolve();
    act(() => {
      first = result.current.autoFillFromUsage('Incineroar');
    });
    await act(() => result.current.autoFillFromUsage('Rillaboom'));
    await act(async () => {
      resolveSlow(makeUsage());
      await first;
    });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].ability).toBe('Grassy Surge');
  });

  it('an opponent load never overwrites a revealed ability/item', async () => {
    const onChange = vi.fn();
    const gameData = makeGameData(vi.fn().mockResolvedValue(makeUsage()));
    const { result } = renderHook(() => useCalcPanelUsage(OPTIONS, gameData, onChange));
    await act(() =>
      result.current.fillOpponentGaps('Incineroar', { ability: 'Blaze', item: 'Leftovers' }),
    );
    expect(onChange).toHaveBeenCalledWith({ nature: 'Careful', sps: SPREAD });
  });

  it('an opponent load fills unrevealed ability/item but never moves', async () => {
    const onChange = vi.fn();
    const gameData = makeGameData(vi.fn().mockResolvedValue(makeUsage()));
    const { result } = renderHook(() => useCalcPanelUsage(OPTIONS, gameData, onChange));
    await act(() => result.current.fillOpponentGaps('Incineroar', {}));
    expect(onChange).toHaveBeenCalledWith({
      nature: 'Careful',
      sps: SPREAD,
      ability: 'Intimidate',
      item: 'Sitrus Berry',
    });
  });

  it('a species set outside the auto-fill paths still loads usage, but half-typed text does not', async () => {
    const getUsage = vi.fn().mockResolvedValue(makeUsage());
    const { result, rerender } = renderHook(
      ({ species }) => useCalcPanelUsage({ ...OPTIONS, species }, makeGameData(getUsage), vi.fn()),
      { initialProps: { species: 'Incin' } },
    );
    expect(getUsage).not.toHaveBeenCalled();
    rerender({ species: 'Incineroar' });
    await waitFor(() => expect(result.current.usage).not.toBeNull());
    expect(result.current.abilityPercentByName).toEqual({ intimidate: 99 });
    expect(result.current.sortedNatureOptions[0]).toBe('Careful');
  });

  it('lifts the ranked move percentages up through onMoveUsageChange', async () => {
    const onMoveUsageChange = vi.fn();
    const getUsage = vi.fn().mockResolvedValue(makeUsage());
    renderHook(() =>
      useCalcPanelUsage(
        { ...OPTIONS, species: 'Incineroar' },
        makeGameData(getUsage),
        vi.fn(),
        onMoveUsageChange,
      ),
    );
    await waitFor(() =>
      expect(onMoveUsageChange).toHaveBeenLastCalledWith({ 'fake-out': 90, 'parting-shot': 70 }),
    );
  });
});
