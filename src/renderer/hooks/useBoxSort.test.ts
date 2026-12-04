import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useBoxSortMode } from './useBoxSort';
import type { UseSavedPokemonReturn } from './useSavedPokemon';
import type { UseSettingsReturn } from './useSettings';
import type { BoxSortMode, SavedPokemonEntry } from '../types/pokemon';
import { makeSettings } from './useSyncTestHelpers';

const ZERO_STATS = { hp: 0, attack: 0, defense: 0, specialAttack: 0, specialDefense: 0, speed: 0 };

function entry(id: string, species: string, dex: number): SavedPokemonEntry {
  return {
    id,
    label: 'Set',
    savedAt: 0,
    updatedAt: 0,
    pokemon: {
      showdownData: {
        species,
        level: 50,
        shiny: false,
        gigantamax: false,
        happiness: 255,
        evs: { ...ZERO_STATS },
        moves: [],
      },
      pokedexNumber: dex,
      nationalDexNumber: dex,
      types: [],
      baseStats: { ...ZERO_STATS },
      spriteUrl: '',
      importedAt: 0,
      id: `${id}-pokemon`,
    },
  };
}

// Stored array order deliberately matches neither Alphabetical
// (Amoonguss, Gengar, Incineroar) nor National Dex (Gengar, Amoonguss,
// Incineroar), so a seed that ignored the current mode shows a different
// result.
const STORED = [
  entry('incin', 'Incineroar', 727),
  entry('gengar', 'Gengar', 94),
  entry('amoon', 'Amoonguss', 591),
];

function setup(sortMode: BoxSortMode, boxCustomOrderSeeded: boolean) {
  const setSavedPokemonOrder = vi.fn().mockResolvedValue(true);
  const updateSettings = vi.fn().mockResolvedValue(true);
  const savedPokemonState = {
    savedPokemon: STORED,
    setSavedPokemonOrder,
  } as unknown as UseSavedPokemonReturn;
  const settingsState = {
    settings: makeSettings({ boxSortMode: sortMode, boxCustomOrderSeeded }),
    updateSettings,
  } as unknown as UseSettingsReturn;
  const { result } = renderHook(() => useBoxSortMode(savedPokemonState, settingsState));
  return { result, setSavedPokemonOrder, updateSettings };
}

// Rule: the first-ever switch to Custom seeds the stored order from the view
// currently on screen, so the grid doesn't jump; later switches never reseed.
describe('useBoxSortMode setSortMode', () => {
  it('seeds Custom from National Dex order when switching from National Dex', async () => {
    const { result, setSavedPokemonOrder, updateSettings } = setup('natdex', false);
    await act(() => result.current.setSortMode('custom'));
    expect(setSavedPokemonOrder).toHaveBeenCalledWith(['gengar', 'amoon', 'incin']);
    expect(updateSettings).toHaveBeenCalledWith({
      boxSortMode: 'custom',
      boxCustomOrderSeeded: true,
    });
  });

  it('seeds Custom from Alphabetical order when switching from Alphabetical', async () => {
    const { result, setSavedPokemonOrder } = setup('alphabetical', false);
    await act(() => result.current.setSortMode('custom'));
    expect(setSavedPokemonOrder).toHaveBeenCalledWith(['amoon', 'gengar', 'incin']);
  });

  it('never reseeds once Custom has been seeded', async () => {
    const { result, setSavedPokemonOrder, updateSettings } = setup('natdex', true);
    await act(() => result.current.setSortMode('custom'));
    expect(setSavedPokemonOrder).not.toHaveBeenCalled();
    expect(updateSettings).toHaveBeenCalledWith({ boxSortMode: 'custom' });
  });

  it('does not touch stored order when switching to a non-Custom mode', async () => {
    const { result, setSavedPokemonOrder, updateSettings } = setup('alphabetical', false);
    await act(() => result.current.setSortMode('natdex'));
    expect(setSavedPokemonOrder).not.toHaveBeenCalled();
    expect(updateSettings).toHaveBeenCalledWith({ boxSortMode: 'natdex' });
  });
});
