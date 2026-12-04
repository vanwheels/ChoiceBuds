import { describe, it, expect } from 'vitest';
import {
  sortSavedPokemonAlphabetically,
  sortSavedPokemonByFavorite,
  sortSavedPokemonByMode,
  sortSavedPokemonByNatDex,
} from './savedPokemonSort';
import type {
  BoxSortMode,
  ImportedPokemonInfo,
  SavedPokemonEntry,
  ShowdownPokemon,
} from '../types/pokemon';

const ZERO_EVS = { hp: 0, attack: 0, defense: 0, specialAttack: 0, specialDefense: 0, speed: 0 };

function makePokemon(): ImportedPokemonInfo {
  const showdownData: ShowdownPokemon = {
    species: 'Gengar',
    level: 50,
    shiny: false,
    gigantamax: false,
    happiness: 255,
    evs: { ...ZERO_EVS },
    moves: ['Shadow Ball'],
  };
  return {
    showdownData,
    pokedexNumber: 94,
    types: ['ghost', 'poison'],
    baseStats: {
      hp: 60,
      attack: 65,
      defense: 60,
      specialAttack: 130,
      specialDefense: 75,
      speed: 110,
    },
    spriteUrl: 'https://example.com/gengar.png',
    importedAt: Date.now(),
    id: crypto.randomUUID(),
  };
}

function makeEntry(overrides: Partial<SavedPokemonEntry> = {}): SavedPokemonEntry {
  return {
    id: 'entry-1',
    label: 'Test Entry',
    pokemon: makePokemon(),
    savedAt: 0,
    updatedAt: 0,
    ...overrides,
  };
}

describe('sortSavedPokemonByFavorite', () => {
  it('moves favorited entries to the top', () => {
    const entries = [
      makeEntry({ id: 'a' }),
      makeEntry({ id: 'b', favorite: true }),
      makeEntry({ id: 'c' }),
    ];

    expect(sortSavedPokemonByFavorite(entries).map((e) => e.id)).toEqual(['b', 'a', 'c']);
  });

  it('preserves relative order within the favorited and unfavorited groups', () => {
    const entries = [
      makeEntry({ id: 'a' }),
      makeEntry({ id: 'b', favorite: true }),
      makeEntry({ id: 'c' }),
      makeEntry({ id: 'd', favorite: true }),
    ];

    expect(sortSavedPokemonByFavorite(entries).map((e) => e.id)).toEqual(['b', 'd', 'a', 'c']);
  });

  it('does not mutate the input array', () => {
    const entries = [makeEntry({ id: 'a' }), makeEntry({ id: 'b', favorite: true })];
    const original = [...entries];

    sortSavedPokemonByFavorite(entries);

    expect(entries).toEqual(original);
  });

  it('is a no-op when no entries are favorited', () => {
    const entries = [makeEntry({ id: 'a' }), makeEntry({ id: 'b' })];

    expect(sortSavedPokemonByFavorite(entries).map((e) => e.id)).toEqual(['a', 'b']);
  });
});

describe('sortSavedPokemonAlphabetically', () => {
  function entryOf(id: string, species: string, label: string): SavedPokemonEntry {
    const base = makeEntry({ id, label });
    return {
      ...base,
      pokemon: { ...base.pokemon, showdownData: { ...base.pokemon.showdownData, species } },
    };
  }

  it('sorts by species, then label, without mutating the input', () => {
    const input = [
      entryOf('1', 'Incineroar', 'B set'),
      entryOf('2', 'Amoonguss', 'Z set'),
      entryOf('3', 'Incineroar', 'A set'),
    ];
    const out = sortSavedPokemonAlphabetically(input);
    expect(out.map((e) => e.id)).toEqual(['2', '3', '1']);
    expect(input.map((e) => e.id)).toEqual(['1', '2', '3']);
  });
});

// Rule: National Dex number, then base form before alternate forms, then form
// name alphabetically; favorites still float to the top. pokedexNumber is
// PokeAPI's resource id (10000+ for a non-default form), nationalDexNumber
// the real dex number.
describe('sortSavedPokemonByNatDex', () => {
  function dexEntry(
    id: string,
    species: string,
    pokedexNumber: number,
    nationalDexNumber: number | undefined,
    overrides: Partial<SavedPokemonEntry> = {},
  ): SavedPokemonEntry {
    const base = makeEntry({ id, label: 'Set', ...overrides });
    return {
      ...base,
      pokemon: {
        ...base.pokemon,
        pokedexNumber,
        nationalDexNumber,
        showdownData: { ...base.pokemon.showdownData, species },
      },
    };
  }

  it('orders by dex number, not by name', () => {
    const input = [
      dexEntry('incin', 'Incineroar', 727, 727),
      dexEntry('amoon', 'Amoonguss', 591, 591),
      dexEntry('gengar', 'Gengar', 94, 94),
    ];
    expect(sortSavedPokemonByNatDex(input).map((e) => e.id)).toEqual(['gengar', 'amoon', 'incin']);
  });

  it('puts the base form before its alternate forms, then forms by name', () => {
    const input = [
      dexEntry('wash', 'Rotom-Wash', 10009, 479),
      dexEntry('heat', 'Rotom-Heat', 10008, 479),
      dexEntry('base', 'Rotom', 479, 479),
      dexEntry('frost', 'Rotom-Frost', 10010, 479),
    ];
    expect(sortSavedPokemonByNatDex(input).map((e) => e.id)).toEqual([
      'base',
      'frost',
      'heat',
      'wash',
    ]);
  });

  it('sorts an alternate form by its real dex number, not its 10000+ resource id', () => {
    const input = [
      dexEntry('incin', 'Incineroar', 727, 727),
      dexEntry('indeedee-f', 'Indeedee-F', 10186, 876),
      dexEntry('ninetales-a', 'Ninetales-Alola', 10104, 38),
    ];
    expect(sortSavedPokemonByNatDex(input).map((e) => e.id)).toEqual([
      'ninetales-a',
      'incin',
      'indeedee-f',
    ]);
  });

  it('breaks a same-species tie by label', () => {
    const input = [
      dexEntry('b', 'Gengar', 94, 94, { label: 'B set' }),
      dexEntry('a', 'Gengar', 94, 94, { label: 'A set' }),
    ];
    expect(sortSavedPokemonByNatDex(input).map((e) => e.id)).toEqual(['a', 'b']);
  });

  it('falls back to pokedexNumber for a base form missing nationalDexNumber', () => {
    const input = [
      dexEntry('incin', 'Incineroar', 727, 727),
      dexEntry('gengar', 'Gengar', 94, undefined),
    ];
    expect(sortSavedPokemonByNatDex(input).map((e) => e.id)).toEqual(['gengar', 'incin']);
  });

  it('sorts an alternate form missing nationalDexNumber after every base species', () => {
    const input = [
      dexEntry('wash', 'Rotom-Wash', 10009, undefined),
      dexEntry('incin', 'Incineroar', 727, 727),
      dexEntry('gengar', 'Gengar', 94, 94),
    ];
    expect(sortSavedPokemonByNatDex(input).map((e) => e.id)).toEqual(['gengar', 'incin', 'wash']);
  });

  it('lets favorites float above dex order when composed with sortSavedPokemonByFavorite', () => {
    const input = [
      dexEntry('base', 'Rotom', 479, 479),
      dexEntry('incin', 'Incineroar', 727, 727, { favorite: true }),
      dexEntry('gengar', 'Gengar', 94, 94),
      dexEntry('heat', 'Rotom-Heat', 10008, 479, { favorite: true }),
    ];
    const out = sortSavedPokemonByFavorite(sortSavedPokemonByMode(input, 'natdex'));
    expect(out.map((e) => e.id)).toEqual(['heat', 'incin', 'gengar', 'base']);
  });
});

describe('sortSavedPokemonByMode', () => {
  const entries = [
    { ...makeEntry({ id: 'z' }), label: 'Z' },
    { ...makeEntry({ id: 'a' }), label: 'A' },
  ];

  it('keeps stored array order in custom mode', () => {
    expect(sortSavedPokemonByMode(entries, 'custom').map((e) => e.id)).toEqual(['z', 'a']);
  });

  it('falls back to alphabetical for an unrecognized stored mode', () => {
    const unknownMode = 'some-future-mode' as BoxSortMode;
    expect(sortSavedPokemonByMode(entries, unknownMode).map((e) => e.id)).toEqual(['a', 'z']);
  });

  it('applies the alphabetical sort in alphabetical mode', () => {
    expect(sortSavedPokemonByMode(entries, 'alphabetical').map((e) => e.id)).toEqual(['a', 'z']);
  });
});
