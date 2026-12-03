import { describe, it, expect, vi } from 'vitest';
import { act, waitFor } from '@testing-library/react';
import { getLegalItems } from '../utils/pokemonRules';
import { VGC_ITEMS } from '../config/vgcData';
import { setup, createDeferred } from './useDamageCalcTestHelpers';

describe('useDamageCalc option lists', () => {
  it("speciesOptions is filtered to the selected regulation's legal roster", () => {
    const { result } = setup({}, 'REG-MA');

    // Gengar is REG-MA-legal; Swampert is only added in REG-MB; Mewtwo (a
    // Legendary) is on neither regulation's allowlist.
    expect(result.current.speciesOptions).toContain('Gengar');
    expect(result.current.speciesOptions).not.toContain('Swampert');
    expect(result.current.speciesOptions).not.toContain('Mewtwo');

    act(() => result.current.setRegulationId('REG-MB'));

    expect(result.current.speciesOptions).toContain('Gengar');
    expect(result.current.speciesOptions).toContain('Swampert');
    expect(result.current.speciesOptions).not.toContain('Mewtwo');
  });

  it('speciesOptions includes legal species whose calc name has a curly apostrophe', () => {
    const { result } = setup({}, 'REG-MD');
    expect(result.current.speciesOptions).toContain('Sirfetch’d');
  });

  it("itemOptions/abilityOptions/natureOptions are sorted and sourced from @smogon/calc's real Gen 9 data", () => {
    const { result } = setup();

    expect(result.current.itemOptions).toContain('Life Orb');
    expect(result.current.itemOptions).toEqual([...result.current.itemOptions].sort());
    expect(result.current.abilityOptions).toContain('Levitate');
    expect(result.current.abilityOptions).toEqual([...result.current.abilityOptions].sort());
    expect(result.current.natureOptions).toContain('Timid');
    expect(result.current.natureOptions).toEqual([...result.current.natureOptions].sort());
  });

  it("itemOptions is exactly the selected regulation's Champions pool", () => {
    const { result } = setup();

    expect(result.current.itemOptions).toEqual([...getLegalItems('REG-MB')].sort());
    expect(result.current.itemOptions).not.toContain('Choice Band');
    expect(result.current.itemOptions).not.toContain('Rocky Helmet');

    act(() => result.current.setRegulationId('REG-MD'));

    expect(result.current.itemOptions).toEqual([...getLegalItems('REG-MD')].sort());
    expect(result.current.itemOptions).toContain('Choice Band');
    expect(result.current.itemOptions).toContain('Mirror Herb');
    expect(result.current.itemOptions).toHaveLength(VGC_ITEMS.length);
  });

  it('every Champions item exists in @smogon/calc', () => {
    const { result } = setup({}, 'REG-MD');

    const missing = result.current.itemOptions.filter(
      (name) => !result.current.allItemOptions.includes(name),
    );
    expect(missing).toEqual([]);
  });

  it('pokemon1MoveOptions is the full move list (same reference) while no species is selected', () => {
    const { result } = setup();
    const fullOptions = result.current.pokemon1MoveOptions;

    expect(fullOptions).toContain('Shadow Ball');
    expect(result.current.pokemon1MoveOptions).toBe(fullOptions);
  });

  it("filters pokemon1MoveOptions down to the species' learned moves once the fetch resolves", async () => {
    const getEnrichedSpeciesOptions = vi.fn().mockResolvedValue({
      moves: [{ name: 'shadow-ball' }, { name: 'toxic' }],
      abilities: [],
    });
    const { result } = setup({ getEnrichedSpeciesOptions });

    act(() => result.current.setPokemon1({ species: 'Gengar' }));

    await waitFor(() =>
      expect(result.current.pokemon1MoveOptions).toEqual(['Shadow Ball', 'Toxic']),
    );
    expect(getEnrichedSpeciesOptions).toHaveBeenCalledWith('Gengar', undefined, 'REG-MB');
  });

  it('falls back to the full move list when the learned set does not intersect any real move name', async () => {
    const getEnrichedSpeciesOptions = vi.fn().mockResolvedValue({
      moves: [{ name: 'totally-fake-move-xyz' }],
      abilities: [],
    });
    const { result } = setup({ getEnrichedSpeciesOptions });
    const fullOptions = result.current.pokemon1MoveOptions;

    act(() => result.current.setPokemon1({ species: 'Gengar' }));

    await waitFor(() => expect(result.current.pokemon1MoveOptions).toBe(fullOptions));
  });

  it('falls back to the full move list when the learnset fetch rejects', async () => {
    const getEnrichedSpeciesOptions = vi.fn().mockRejectedValue(new Error('network down'));
    const { result } = setup({ getEnrichedSpeciesOptions });
    const fullOptions = result.current.pokemon1MoveOptions;

    act(() => result.current.setPokemon1({ species: 'Gengar' }));
    // First let the filtered set actually apply so this isn't just "never changed".
    await waitFor(() => expect(getEnrichedSpeciesOptions).toHaveBeenCalled());

    await waitFor(() => expect(result.current.pokemon1MoveOptions).toBe(fullOptions));
  });

  it('clearing the species back out immediately reverts to the unfiltered move list', async () => {
    const getEnrichedSpeciesOptions = vi.fn().mockResolvedValue({
      moves: [{ name: 'shadow-ball' }],
      abilities: [],
    });
    const { result } = setup({ getEnrichedSpeciesOptions });
    const fullOptions = result.current.pokemon1MoveOptions;

    act(() => result.current.setPokemon1({ species: 'Gengar' }));
    await waitFor(() => expect(result.current.pokemon1MoveOptions).toEqual(['Shadow Ball']));

    act(() => result.current.setPokemon1({ species: '' }));

    expect(result.current.pokemon1MoveOptions).toBe(fullOptions);
  });

  it('ignores a stale in-flight learnset fetch once a newer species change has superseded it', async () => {
    const staleFetch = createDeferred<{ moves: { name: string }[]; abilities: never[] }>();
    const freshFetch = createDeferred<{ moves: { name: string }[]; abilities: never[] }>();
    const getEnrichedSpeciesOptions = vi
      .fn()
      .mockReturnValueOnce(staleFetch.promise)
      .mockReturnValueOnce(freshFetch.promise);
    const { result } = setup({ getEnrichedSpeciesOptions });

    act(() => result.current.setPokemon1({ species: 'Gengar' }));
    act(() => result.current.setPokemon1({ species: 'Rillaboom' }));

    // The stale (Gengar) fetch resolves after the species has already moved on to Rillaboom.
    await act(async () => {
      staleFetch.resolve({ moves: [{ name: 'shadow-ball' }], abilities: [] });
    });
    expect(result.current.pokemon1MoveOptions).not.toEqual(['Shadow Ball']);

    await act(async () => {
      freshFetch.resolve({ moves: [{ name: 'grassy-glide' }], abilities: [] });
    });
    await waitFor(() => expect(result.current.pokemon1MoveOptions).toEqual(['Grassy Glide']));
  });
});
