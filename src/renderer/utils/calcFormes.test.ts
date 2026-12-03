import { describe, it, expect } from 'vitest';
import { Generations } from '@smogon/calc';
import { getFormeFamily, formeDisplayLabel, type CalcSpeciesRef } from './calcFormes';
import { validateSpeciesLegality, type RegulationId } from './pokemonRules';
import { IN_BATTLE_FORME_SOURCES } from '../config/inBattleFormes';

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
// megaEvolutionData.ts's MEGA_STONE_TO_SPECIES) - only present here to prove a
// @smogon/calc-shaped Mega entry with no curated backing is filtered out
// entirely, not misclassified into statFormes.
const UNCURATED_MEGA_FAMILY: CalcSpeciesRef[] = [
  { name: 'Mewtwo' },
  { name: 'Mewtwo-Mega-X', baseSpecies: 'Mewtwo' },
  { name: 'Mewtwo-Mega-Y', baseSpecies: 'Mewtwo' },
];

// Absol has two real curated Megas as of Reg M-C: its ordinary Mega
// ("Absol-Mega", from Absolite) and its new second "Mega Z" form
// ("Absol-Mega-Z", from Absolite Z) - see config/megaEvolutionData.ts. Both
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
    expect(getFormeFamily(ALL_SPECIES, '')).toEqual({
      root: '',
      megaBase: '',
      statFormes: [],
      megaFormes: [],
    });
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

  // Team-building formes are each their own species search, never toggle
  // siblings - picking any member of these families offers no forme toggle.
  it.each([
    'Rotom',
    'Rotom-Wash',
    'Rotom-Heat',
    'Tauros',
    'Tauros-Paldea-Combat',
    'Tauros-Paldea-Aqua',
    'Lycanroc',
    'Lycanroc-Dusk',
    'Gourgeist',
    'Gourgeist-Super',
    'Toxtricity',
    'Toxtricity-Low-Key',
    'Tatsugiri',
    'Tatsugiri-Stretchy',
    'Indeedee',
    'Indeedee-F',
    'Basculegion',
    'Basculegion-F',
    'Greninja',
    'Greninja-Bond',
  ])('offers no toggle for team-building forme %s in Reg M-D', (name) => {
    expect(validateSpeciesLegality(name, 'REG-MD')).toBe(true);
    expect(getFormeFamily(realSpecies, name, legalIn('REG-MD')).statFormes).toEqual([name]);
  });

  // Their battle formes (Busted/Hangry/Hero) aren't roster names, and
  // Maushold-Four is a team-building pick, so none of these get a toggle.
  it('names only real @smogon/calc species in the in-battle forme table', () => {
    const known = new Set(realSpecies.map((s) => s.name));
    const names = Object.entries(IN_BATTLE_FORME_SOURCES).flatMap(([k, v]) => [k, ...v]);
    expect(names.filter((n) => !known.has(n))).toEqual([]);
  });

  it.each(['Mimikyu', 'Morpeko', 'Maushold', 'Palafin'])(
    'offers no toggle for bare %s in Reg M-D',
    (name) => {
      expect(validateSpeciesLegality(name, 'REG-MD')).toBe(true);
      expect(getFormeFamily(realSpecies, name, legalIn('REG-MD')).statFormes).toEqual([name]);
    },
  );

  it('keeps both legal Aegislash stances, from either stance', () => {
    for (const name of ['Aegislash-Shield', 'Aegislash-Blade']) {
      const family = getFormeFamily(realSpecies, name, legalIn('REG-MD'));
      expect([...family.statFormes].sort()).toEqual(['Aegislash-Blade', 'Aegislash-Shield']);
    }
  });

  it("keeps Charizard's curated Mega toggles", () => {
    const family = getFormeFamily(realSpecies, 'Charizard', legalIn('REG-MD'));
    expect([...family.megaFormes].sort()).toEqual(['Charizard-Mega-X', 'Charizard-Mega-Y']);
    expect(family.statFormes).toEqual(['Charizard']);
  });

  // One stone, three forms: each form Mega Evolves only into its own Mega,
  // and its Mega reverts to that form, never to another (bare "Tatsugiri"
  // is Curly in @smogon/calc).
  it.each([
    ['Tatsugiri', 'Tatsugiri-Curly-Mega'],
    ['Tatsugiri-Droopy', 'Tatsugiri-Droopy-Mega'],
    ['Tatsugiri-Stretchy', 'Tatsugiri-Stretchy-Mega'],
  ])('binds %s to %s only, from either side of the toggle', (form, mega) => {
    for (const name of [form, mega]) {
      const family = getFormeFamily(realSpecies, name, legalIn('REG-MD'));
      expect(family.megaFormes).toEqual([mega]);
      expect(family.megaBase).toBe(form);
    }
  });

  // One stone, two genders: @smogon/calc names the Megas Meowstic-M-Mega and
  // Meowstic-F-Mega, and each gender reaches only its own.
  it.each([
    ['Meowstic', 'Meowstic-M-Mega'],
    ['Meowstic-F', 'Meowstic-F-Mega'],
  ])('binds %s to %s only, from either side of the toggle', (form, mega) => {
    for (const name of [form, mega]) {
      const family = getFormeFamily(realSpecies, name, legalIn('REG-MD'));
      expect(family.megaFormes).toEqual([mega]);
      expect(family.megaBase).toBe(form);
    }
  });

  // Sibling check: the other team-building formes that share a stone with
  // their family root keep reaching it, and revert to themselves.
  it.each([
    ['Greninja-Bond', 'Greninja-Mega'],
    ['Floette-Eternal', 'Floette-Mega'],
  ])('keeps %s on %s', (form, mega) => {
    const family = getFormeFamily(realSpecies, form);
    expect(family.megaFormes).toEqual([mega]);
    expect(family.megaBase).toBe(form);
  });

  it('keeps the Mega toggle on while Floette-Mega is the active species', () => {
    const family = getFormeFamily(realSpecies, 'Floette-Mega');
    expect(family.megaFormes).toEqual(['Floette-Mega']);
    expect(family.megaBase).toBe('Floette');
  });

  it("keeps Charizard's Mega X/Y split from either Mega", () => {
    const family = getFormeFamily(realSpecies, 'Charizard-Mega-Y');
    expect([...family.megaFormes].sort()).toEqual(['Charizard-Mega-X', 'Charizard-Mega-Y']);
    expect(family.megaBase).toBe('Charizard');
  });

  it('keeps the current species even when the regulation bans it', () => {
    const family = getFormeFamily(realSpecies, 'Mimikyu-Busted', legalIn('REG-MD'));
    expect(family.statFormes).toEqual(['Mimikyu', 'Mimikyu-Busted']);
  });

  it('is unfiltered without a legality predicate, but still battle formes only', () => {
    expect(getFormeFamily(realSpecies, 'Greninja-Bond').statFormes).toEqual([
      'Greninja-Bond',
      'Greninja-Ash',
    ]);
    expect(getFormeFamily(realSpecies, 'Mimikyu').statFormes).toEqual([
      'Mimikyu',
      'Mimikyu-Busted',
    ]);
    expect(getFormeFamily(realSpecies, 'Rotom-Wash').statFormes).toEqual(['Rotom-Wash']);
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
