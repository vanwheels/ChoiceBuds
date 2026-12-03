/**
 * Test suite for the Mega Stone -> species mapping (megaEvolutionData.ts) and the
 * Floette exception in particular (Champions Data Leg 6): our own species
 * matching (getMegaApiSlug/getMegaFormsForSpecies) needs "floette-eternal" -
 * the real legal Floette per utils/pokemonRules.ts - but @smogon/calc's own
 * bundled species dex still attaches its Mega form to base "Floette", so
 * CURATED_MEGA_FORM_SLUGS (consumed by utils/calcFormes.ts) needs
 * "floette-mega" instead. See megaEvolution.ts's own comment for the full
 * rationale.
 */

import { describe, expect, it } from 'vitest';
import megaResourceFixture from './__fixtures__/pokeapiMegaResources.json';
import {
  CURATED_MEGA_FORM_SLUGS,
  formatMegaLabel,
  getMegaApiSlug,
  getMegaFormsForSpecies,
  MEGA_FORMS,
  megaFormBadgeLetter,
  resolveActiveMegaSlug,
  resolveOpponentMegaControl,
  toPokeApiMegaResource,
} from './megaEvolution';

describe('toPokeApiMegaResource', () => {
  it('maps the slugs PokeAPI names differently and passes every other slug through', () => {
    expect(toPokeApiMegaResource('floette-eternal-mega')).toBe('floette-mega');
    expect(toPokeApiMegaResource('meowstic-mega')).toBe('meowstic-male-mega');
    expect(toPokeApiMegaResource('charizard-mega-x')).toBe('charizard-mega-x');
  });
});

describe('Meowstic-F Mega', () => {
  it('gives a Meowstic-F holding Meowsticite its own female Mega slug', () => {
    expect(getMegaApiSlug('Meowsticite', 'Meowstic-F')).toBe('meowstic-f-mega');
    expect(getMegaApiSlug('Meowsticite', 'Meowstic')).toBe('meowstic-mega');
  });

  it("resolves the female slug to PokeAPI's meowstic-female-mega resource", () => {
    expect(toPokeApiMegaResource('meowstic-f-mega')).toBe('meowstic-female-mega');
  });

  it('keeps the female slug active only for the Meowstic-F holder', () => {
    expect(resolveActiveMegaSlug('Meowsticite', 'Meowstic-F', 'meowstic-f-mega')).toBe(
      'meowstic-f-mega',
    );
    expect(resolveActiveMegaSlug('Meowsticite', 'Meowstic', 'meowstic-f-mega')).toBeNull();
  });
});

describe('Floette Mega Evolution exception', () => {
  it('resolves the held-item match against floette-eternal, not bare floette', () => {
    expect(getMegaApiSlug('Floettite', 'Floette-Eternal')).toBe('floette-eternal-mega');
    expect(getMegaApiSlug('Floettite', 'Floette')).toBeNull();
  });

  it('lists floettite under floette-eternal for getMegaFormsForSpecies', () => {
    expect(getMegaFormsForSpecies('floette-eternal')).toEqual([
      { item: 'floettite', suffix: 'mega' },
    ]);
    expect(getMegaFormsForSpecies('floette')).toEqual([]);
  });

  it("uses @smogon/calc's own naming (floette-mega) in the curated slug set, not the mechanically-derived floette-eternal-mega", () => {
    expect(CURATED_MEGA_FORM_SLUGS.has('floette-mega')).toBe(true);
    expect(CURATED_MEGA_FORM_SLUGS.has('floette-eternal-mega')).toBe(false);
  });
});

describe('resolveActiveMegaSlug', () => {
  it("returns the slug when the toggle points at this slot's own held Mega Stone", () => {
    expect(resolveActiveMegaSlug('Gengarite', 'Gengar', 'gengar-mega')).toBe('gengar-mega');
  });

  it('returns null when no toggle is active', () => {
    expect(resolveActiveMegaSlug('Gengarite', 'Gengar', null)).toBeNull();
  });

  it('returns null when the toggle points at a different slug (e.g. a stale/foreign one)', () => {
    expect(resolveActiveMegaSlug('Gengarite', 'Gengar', 'charizard-mega-x')).toBeNull();
  });

  it('returns null when the species holds no Mega Stone at all, regardless of the toggle', () => {
    expect(resolveActiveMegaSlug(undefined, 'Gengar', 'gengar-mega')).toBeNull();
  });
});

describe('formatMegaLabel (Add Pokémon Table: Mega Form Rows Leg 2)', () => {
  it('labels a single-form Mega with no suffix word', () => {
    expect(formatMegaLabel('Gengar', 'mega')).toBe('Mega Gengar');
  });

  it('labels a split X/Y form with its letter appended', () => {
    expect(formatMegaLabel('Charizard', 'mega-x')).toBe('Mega Charizard X');
    expect(formatMegaLabel('Charizard', 'mega-y')).toBe('Mega Charizard Y');
  });

  it('labels Reg M-C\'s second "Mega Z" form, matching megaAbilities.ts\'s own naming', () => {
    expect(formatMegaLabel('Absol', 'mega-z')).toBe('Mega Absol Z');
  });
});

describe('megaFormBadgeLetter (Battle Logger X/Y/Z picker)', () => {
  it('labels an unambiguous single form "M"', () => {
    expect(megaFormBadgeLetter('mega')).toBe('M');
  });

  it('labels a split form with its letter', () => {
    expect(megaFormBadgeLetter('mega-x')).toBe('X');
    expect(megaFormBadgeLetter('mega-y')).toBe('Y');
    expect(megaFormBadgeLetter('mega-z')).toBe('Z');
  });
});

describe('resolveOpponentMegaControl (Battle Logger Mega button)', () => {
  it('hides the control entirely for a non-mega-capable species', () => {
    expect(resolveOpponentMegaControl('Pikachu', undefined)).toEqual({ kind: 'none' });
  });

  it("hides the control when the confirmed held item is not this species' own stone", () => {
    expect(resolveOpponentMegaControl('Gengar', 'Choice Scarf')).toEqual({ kind: 'none' });
  });

  it('resolves a single unambiguous form automatically, without confirming the item yet', () => {
    expect(resolveOpponentMegaControl('Gengar', undefined)).toEqual({
      kind: 'single',
      slug: 'gengar-mega',
      revealItem: 'gengarite',
    });
  });

  it('stays single (not choice) for an unambiguous species even once the confirmed item pins the exact form - no ambiguity to correct', () => {
    expect(resolveOpponentMegaControl('Gengar', 'Gengarite')).toEqual({
      kind: 'single',
      slug: 'gengar-mega',
      revealItem: null,
    });
  });

  it('offers a choice between every possible form when the item is still unconfirmed and ambiguous', () => {
    expect(resolveOpponentMegaControl('Charizard', undefined)).toEqual({
      kind: 'choice',
      options: [
        { slug: 'charizard-mega-x', item: 'charizardite x', suffix: 'mega-x' },
        { slug: 'charizard-mega-y', item: 'charizardite y', suffix: 'mega-y' },
      ],
    });
  });

  it('keeps offering the full choice - never collapses to single - once a form is already confirmed, so a misclick (e.g. X instead of Y) can be corrected', () => {
    expect(resolveOpponentMegaControl('Charizard', 'Charizardite X')).toEqual({
      kind: 'choice',
      options: [
        { slug: 'charizard-mega-x', item: 'charizardite x', suffix: 'mega-x' },
        { slug: 'charizard-mega-y', item: 'charizardite y', suffix: 'mega-y' },
      ],
    });
  });
});

/**
 * Saved from PokeAPI's `/pokemon?limit=100000` listing (2026-10-27), filtered
 * to names containing "-mega". A stone whose slug isn't here 404s at runtime
 * and pins the card to the base sprite - the Meowstic, Meowstic-F and Floette
 * bugs were each found live before this existed.
 */
describe('Mega Stone slug coverage', () => {
  const pokeApiMegas = new Set(megaResourceFixture);
  const forms = MEGA_FORMS.map((f) => [`${f.item} (${f.species})`, f] as const);

  it.each(forms)('%s resolves to a real PokeAPI Mega resource', (_label, entry) => {
    const slug = getMegaApiSlug(entry.item, entry.species);
    expect(slug).not.toBeNull();
    expect(pokeApiMegas.has(toPokeApiMegaResource(slug as string))).toBe(true);
  });

  it("resolves Meowstic-F's slug to PokeAPI's female Mega resource", () => {
    const slug = getMegaApiSlug('meowsticite', 'meowstic-f');
    expect(pokeApiMegas.has(toPokeApiMegaResource(slug as string))).toBe(true);
  });
});
