/**
 * Showdown and @smogon/calc name a species' default form by its bare name
 * ("Lycanroc", "Mimikyu"), but PokeAPI has no bare resource for these, only
 * the default variety's suffixed slug. Legality and fetching must both resolve
 * the bare name to that slug, or the species drops out of every
 * legality-filtered list (the calc's species picker, team validation) while
 * still fetching fine.
 */
import { describe, expect, it } from 'vitest';
import { normalizeSpeciesForAPI } from '../services/pokeapi';
import {
  ALL_REGULATION_IDS,
  validateSpeciesLegality,
  type RegulationId,
} from '../utils/pokemonRules';

/** Bare Showdown name → PokeAPI default-variety slug and the first regulation listing it. */
const DEFAULT_FORMS: ReadonlyArray<[string, string, RegulationId]> = [
  ['Aegislash', 'aegislash-shield', 'REG-MA'],
  ['Gourgeist', 'gourgeist-average', 'REG-MA'],
  ['Lycanroc', 'lycanroc-midday', 'REG-MA'],
  ['Maushold', 'maushold-family-of-four', 'REG-MA'],
  ['Mimikyu', 'mimikyu-disguised', 'REG-MA'],
  ['Morpeko', 'morpeko-full-belly', 'REG-MA'],
  ['Palafin', 'palafin-zero', 'REG-MA'],
  ['Pyroar', 'pyroar-male', 'REG-MB'],
  ['Toxtricity', 'toxtricity-amped', 'REG-MC'],
  ['Tatsugiri', 'tatsugiri-curly', 'REG-MD'],
];

describe('bare default-form names', () => {
  it.each(DEFAULT_FORMS)('%s is legal exactly where its roster has it', (name, _slug, first) => {
    const firstIndex = ALL_REGULATION_IDS.indexOf(first);
    ALL_REGULATION_IDS.forEach((reg, i) => {
      expect(validateSpeciesLegality(name, reg), `${name} in ${reg}`).toBe(i >= firstIndex);
    });
  });

  it.each(DEFAULT_FORMS)('%s fetches as its default-variety slug', (name, slug) => {
    expect(normalizeSpeciesForAPI(name)).toBe(slug);
  });
});
