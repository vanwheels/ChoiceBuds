import { describe, it, expect } from 'vitest';
import { Generations } from '@smogon/calc';
import { getFormeFamily, formeDisplayLabel, type CalcSpeciesRef } from './calcFormes';
import { validateSpeciesLegality, type RegulationId } from './pokemonRules';

const CHARIZARD_FAMILY: CalcSpeciesRef[] = [
  { name: 'Charizard' },
  { name: 'Charizard-Mega-X', baseSpecies: 'Charizard' },
  { name: 'Charizard-Mega-Y', baseSpecies: 'Charizard' },
  { name: 'Charizard-Gmax', baseSpecies: 'Charizard' },
];

const AEGISLASH_FAMILY: CalcSpeciesRef[] = [
  { name: 'Aegislash-Shield' },
  { name: 'Aegislash-Blade', baseSpecies: 'Aegislash-Shield' },
  { name: 'Aegislash-Both', baseSpecies: 'Aegislash-Shield' },
];

const UNRELATED: CalcSpeciesRef[] = [
  { name: 'Pikachu' },
  { name: 'Pikachu-Alola', baseSpecies: 'Pikachu' }, // regional - not a real entry, just proving exclusion
  { name: 'Pikachu-F', baseSpecies: 'Pikachu' },
];

// Mewtwo has no Mega Stone anywhere in Champions' real item pool (see
// megaEvolution.ts's MEGA_STONE_TO_SPECIES) - only present here to prove a
// @smogon/calc-shaped Mega entry with no curated backing is filtered out
// entirely, not misclassified into statFormes.
const UNCURATED_MEGA_FAMILY: CalcSpeciesRef[] = [
  { name: 'Mewtwo' },
  { name: 'Mewtwo-Mega-X', baseSpecies: 'Mewtwo' },
  { name: 'Mewtwo-Mega-Y', baseSpecies: 'Mewtwo' },
];

// Absol has two real curated Megas as of Reg M-C: its ordinary Mega
// ("Absol-Mega", from Absolite) and its new second "Mega Z" form
// ("Absol-Mega-Z", from Absolite Z) - see config/megaEvolution.ts. Both
// should survive; this used to be the one @smogon/calc-shaped "-Mega-Z" name
// this file treated as an uncurated duplicate to drop, before Reg M-C made
// it real.
const ABSOL_FAMILY: CalcSpeciesRef[] = [
  { name: 'Absol' },
  { name: 'Absol-Mega', baseSpecies: 'Absol' },
  { name: 'Absol-Mega-Z', baseSpecies: 'Absol' },
];

const ALL_SPECIES = [
  ...CHARIZARD_FAMILY,
  ...AEGISLASH_FAMILY,
  ...UNRELATED,
  ...UNCURATED_MEGA_FAMILY,
  ...ABSOL_FAMILY,
];

describe('getFormeFamily', () => {
  it('returns an empty family for an empty species name', () => {
    expect(getFormeFamily(ALL_SPECIES, '')).toEqual({ root: '', statFormes: [], megaFormes: [] });
  });

  it('finds the root and Mega siblings for a species with no baseSpecies pointer', () => {
    const family = getFormeFamily(ALL_SPECIES, 'Charizard');
    expect(family.root).toBe('Charizard');
    expect(family.megaFormes.sort()).toEqual(['Charizard-Mega-X', 'Charizard-Mega-Y']);
  });

  it('finds the same family when starting from a Mega forme (walks baseSpecies back to root)', () => {
    const family = getFormeFamily(ALL_SPECIES, 'Charizard-Mega-X');
    expect(family.root).toBe('Charizard');
    expect(family.megaFormes.sort()).toEqual(['Charizard-Mega-X', 'Charizard-Mega-Y']);
  });

  it('excludes Gmax from both statFormes and megaFormes', () => {
    const family = getFormeFamily(ALL_SPECIES, 'Charizard');
    expect(family.statFormes).not.toContain('Charizard-Gmax');
    expect(family.megaFormes).not.toContain('Charizard-Gmax');
  });

  it('classifies Aegislash-Blade/Shield as stat formes (root + 1 sibling), not Mega', () => {
    const family = getFormeFamily(ALL_SPECIES, 'Aegislash-Shield');
    expect(family.root).toBe('Aegislash-Shield');
    expect(family.statFormes.sort()).toEqual(['Aegislash-Blade', 'Aegislash-Shield']);
    expect(family.megaFormes).toEqual([]);
  });

  it('excludes the synthetic "-Both" stance-change helper entry entirely', () => {
    const family = getFormeFamily(ALL_SPECIES, 'Aegislash-Shield');
    expect(family.statFormes).not.toContain('Aegislash-Both');
    expect(family.megaFormes).not.toContain('Aegislash-Both');
  });

  it('excludes regional and gendered forms from the toggle family', () => {
    const family = getFormeFamily(ALL_SPECIES, 'Pikachu');
    expect(family.statFormes).toEqual(['Pikachu']);
    expect(family.megaFormes).toEqual([]);
  });

  it('a species with only one real stat forme has a single-element statFormes (no toggle needed)', () => {
    const family = getFormeFamily(ALL_SPECIES, 'Pikachu');
    expect(family.statFormes).toHaveLength(1);
  });

  it('excludes a Mega forme with no curated Champions Mega Stone backing it, without leaking it into statFormes', () => {
    const family = getFormeFamily(ALL_SPECIES, 'Mewtwo');
    expect(family.megaFormes).toEqual([]);
    expect(family.statFormes).toEqual(['Mewtwo']);
  });

  it("lists both of Reg M-C's curated Mega formes for the same species (ordinary Mega + Mega Z)", () => {
    const family = getFormeFamily(ALL_SPECIES, 'Absol');
    expect(family.megaFormes).toEqual(['Absol-Mega', 'Absol-Mega-Z']);
  });
});

// Against the real @smogon/calc dex and real regulation rosters: the calc's
// forme toggle offers only formes the selected regulation allows, plus the
// currently picked species.
describe('getFormeFamily with a regulation legality filter', () => {
  const gen = Generations.get(9);
  const realSpecies: CalcSpeciesRef[] = [...gen.species].map((s) => ({
    name: s.name,
    baseSpecies: s.baseSpecies,
  }));
  const legalIn = (reg: RegulationId) => (name: string) => validateSpeciesLegality(name, reg);

  it("offers Greninja's toggle as Base/Bond in Reg M-D, never Ash", () => {
    const family = getFormeFamily(realSpecies, 'Greninja', legalIn('REG-MD'));
    expect([...family.statFormes].sort()).toEqual(['Greninja', 'Greninja-Bond']);
    expect(family.statFormes.map((n) => formeDisplayLabel(family.statFormes, n)).sort()).toEqual([
      'Base',
      'Bond',
    ]);
  });

  it("leaves Greninja with no toggle in Reg M-C (Bond isn't legal yet)", () => {
    const family = getFormeFamily(realSpecies, 'Greninja', legalIn('REG-MC'));
    expect(family.statFormes).toEqual(['Greninja']);
  });

  it('keeps the current species even when the regulation bans it', () => {
    const family = getFormeFamily(realSpecies, 'Greninja-Bond', legalIn('REG-MC'));
    expect([...family.statFormes].sort()).toEqual(['Greninja', 'Greninja-Bond']);
  });

  it('keeps both legal Aegislash stances', () => {
    const family = getFormeFamily(realSpecies, 'Aegislash-Shield', legalIn('REG-MA'));
    expect([...family.statFormes].sort()).toEqual(['Aegislash-Blade', 'Aegislash-Shield']);
  });

  it('is unfiltered without a legality predicate', () => {
    const family = getFormeFamily(realSpecies, 'Greninja');
    expect(family.statFormes).toContain('Greninja-Ash');
  });
});

describe('formeDisplayLabel', () => {
  it('labels the base entry "Base" when its name has no extra segments beyond the shared prefix', () => {
    const group = ['Charizard', 'Charizard-Mega-X', 'Charizard-Mega-Y'];
    expect(formeDisplayLabel(group, 'Charizard')).toBe('Base');
  });

  it('labels a Mega-X entry using only its non-shared suffix', () => {
    const group = ['Charizard', 'Charizard-Mega-X', 'Charizard-Mega-Y'];
    expect(formeDisplayLabel(group, 'Charizard-Mega-X')).toBe('Mega X');
  });

  it('labels a Mega-Y entry using only its non-shared suffix', () => {
    const group = ['Charizard', 'Charizard-Mega-X', 'Charizard-Mega-Y'];
    expect(formeDisplayLabel(group, 'Charizard-Mega-Y')).toBe('Mega Y');
  });

  it('labels Aegislash-Blade/Shield using their own distinguishing segment', () => {
    const group = ['Aegislash-Shield', 'Aegislash-Blade'];
    expect(formeDisplayLabel(group, 'Aegislash-Blade')).toBe('Blade');
    expect(formeDisplayLabel(group, 'Aegislash-Shield')).toBe('Shield');
  });
});
