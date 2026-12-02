/**
 * Greninja (Battle Bond), Reg M-D's added form (docs/investigations/reg-m-d.md
 * §10): legal from M-D only, imported as Showdown's "Greninja-Bond", with
 * Battle Bond's Gen 9 effect (no Ash form), base Greninja's movepool from
 * the game data diff, and Mega Evolution into Mega Greninja via Greninjite.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseShowdownText } from '../services/parser';
import { normalizeSpeciesForAPI } from '../services/pokeapi';
import { validateSpeciesLegality } from '../utils/pokemonRules';
import { validateTeam } from '../utils/teamValidation';
import { applyMovepoolChangesIfNeeded } from '../utils/gameDataReadBoundary';
import { getAnimatedSpriteUrl } from '../utils/spriteUrl';
import { applyChampionsAbilityOverride } from './championsAbilityOverrides';
import {
  getMegaApiSlug,
  getMegaFormsForSpecies,
  resolveOpponentMegaControl,
} from './megaEvolution';
import type { ImportedPokemonInfo, ShowdownPokemon, Team } from '../types/pokemon';

const PASTE = `Greninja-Bond @ Greninjite
Ability: Battle Bond
Level: 50
EVs: 2 HP / 32 SpA / 32 Spe
Timid Nature
- Water Shuriken
- Dark Pulse
- Ice Beam
- Protect`;

function teamWith(species: ShowdownPokemon, format: string): Team {
  const others = ['Gholdengo', 'Garchomp', 'Incineroar', 'Primarina', 'Sylveon'];
  const items = ['Choice Scarf', 'Focus Sash', 'Sitrus Berry', 'Leftovers', 'White Herb'];
  // Distinct per member: validateTeam's Species Clause keys on dex number.
  const toInfo = (showdownData: ShowdownPokemon, pokedexNumber: number): ImportedPokemonInfo => ({
    showdownData,
    pokedexNumber,
    types: [],
    baseStats: { hp: 0, attack: 0, defense: 0, specialAttack: 0, specialDefense: 0, speed: 0 },
    spriteUrl: '',
    importedAt: 0,
    id: crypto.randomUUID(),
  });
  return {
    id: 'team',
    name: 'Team',
    format,
    createdAt: 0,
    updatedAt: 0,
    pokemon: [
      toInfo(species, 658),
      ...others.map((s, i) =>
        toInfo({ ...species, species: s, item: items[i], ability: '' }, i + 1),
      ),
    ],
  } as Team;
}

describe('Greninja (Battle Bond) import and legality', () => {
  const parsed = parseShowdownText(PASTE);
  const greninja = parsed.pokemon[0];

  it('parses the Showdown set as Greninja-Bond with Battle Bond', () => {
    expect(parsed.success).toBe(true);
    expect(greninja.species).toBe('Greninja-Bond');
    expect(greninja.ability).toBe('Battle Bond');
    expect(greninja.item).toBe('Greninjite');
  });

  it('validates in Reg M-D and fails in Reg M-C', () => {
    expect(validateTeam(teamWith(greninja, 'Reg M-D'), 'REG-MD')).toEqual({
      valid: true,
      issues: [],
    });
    const mc = validateTeam(teamWith(greninja, 'Reg M-C'), 'REG-MC');
    expect(mc.issues).toEqual(['Greninja-Bond: not legal in Reg M-C']);
  });

  it.each(['Greninja-Bond', 'greninja-battle-bond', 'Greninja-Battle-Bond'])(
    'treats %s as the same M-D-only form',
    (spelling) => {
      expect(validateSpeciesLegality(spelling, 'REG-MD')).toBe(true);
      expect(validateSpeciesLegality(spelling, 'REG-MC')).toBe(false);
    },
  );

  it('keeps base Greninja legal before M-D and Ash-Greninja illegal everywhere', () => {
    expect(validateSpeciesLegality('Greninja', 'REG-MA')).toBe(true);
    expect(validateSpeciesLegality('Greninja-Ash', 'REG-MD')).toBe(false);
  });

  it("resolves to PokeAPI's greninja-battle-bond resource", () => {
    expect(normalizeSpeciesForAPI('Greninja-Bond')).toBe('greninja-battle-bond');
  });
});

describe('Greninja (Battle Bond) properties', () => {
  it('Mega Evolves into Mega Greninja with Greninjite, from either spelling', () => {
    expect(getMegaApiSlug('Greninjite', 'Greninja-Bond')).toBe('greninja-mega');
    expect(getMegaApiSlug('Greninjite', 'greninja-battle-bond')).toBe('greninja-mega');
    expect(getMegaFormsForSpecies('Greninja-Bond')).toEqual([
      { item: 'greninjite', suffix: 'mega' },
    ]);
    expect(resolveOpponentMegaControl('Greninja-Bond', undefined)).toEqual({
      kind: 'single',
      slug: 'greninja-mega',
      revealItem: 'greninjite',
    });
  });

  it("describes Battle Bond's Gen 9 effect, not the Ash transformation", () => {
    const fromPokeApi = {
      name: 'battle-bond',
      description: 'Transforms this Pokémon into Ash-Greninja after fainting an opponent.',
      cachedAt: 0,
      expiresAt: 0,
    };
    const { description } = applyChampionsAbilityOverride(fromPokeApi, 'REG-MD');
    expect(description).toContain('Attack, Sp. Atk and Speed');
    expect(description).not.toContain('Ash');
  });

  it("uses base Greninja's animated sprite (Showdown has no greninja-bond GIF)", () => {
    expect(getAnimatedSpriteUrl('Greninja-Bond', 'M', false)).toBe(
      'https://play.pokemonshowdown.com/sprites/ani/greninja.gif',
    );
  });

  it("gets the game data diff's movepool, tagged or not", () => {
    const lines = readFileSync(
      resolve(__dirname, '../../../docs/investigations/reg-m-d-game-data-diff.txt'),
      'utf8',
    ).split(/\r?\n/);
    const start = lines.findIndex((l) => l.includes('Greninja (Battle Bond) [0658001]'));
    const end = lines.findIndex((l, i) => i > start + 1 && l.startsWith('======'));
    const expected = lines
      .slice(start, end)
      .filter((l) => l.startsWith('- '))
      .map((l) => l.slice(2).trim().toLowerCase().replace(/\s+/g, '-'))
      .sort();
    expect(expected).toHaveLength(64);

    for (const hasChampionsMoveData of [false, true]) {
      const resolved = applyMovepoolChangesIfNeeded(
        {
          species: normalizeSpeciesForAPI('Greninja-Bond'),
          abilities: ['battle-bond'],
          moves: ['hidden-power'],
          hasChampionsMoveData,
          cachedAt: 0,
          expiresAt: 0,
        },
        'REG-MD',
      );
      expect([...resolved.moves].sort()).toEqual(expected);
    }
  });
});
