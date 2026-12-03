import { describe, it, expect } from 'vitest';
import { validateSpeciesLegality, getRuleset, ALL_REGULATION_IDS } from './pokemonRules';

// The roster lists only Aegislash's two formes; bare "Aegislash" (Showdown's
// name for the default Shield Forme) must stay legal through the
// SHOWDOWN_FORM_TO_POKEAPI_SLUG mapping rather than a duplicate roster row.
describe('Aegislash legality', () => {
  it.each(ALL_REGULATION_IDS)('keeps Aegislash and both formes legal in %s', (regulation) => {
    expect(validateSpeciesLegality('Aegislash', regulation)).toBe(true);
    expect(validateSpeciesLegality('Aegislash-Shield', regulation)).toBe(true);
    expect(validateSpeciesLegality('Aegislash-Blade', regulation)).toBe(true);
  });

  it.each(ALL_REGULATION_IDS)('lists no bare "aegislash" roster row in %s', (regulation) => {
    expect(getRuleset(regulation).allowedSpecies).not.toContain('aegislash');
  });
});
