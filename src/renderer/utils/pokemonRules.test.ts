import { describe, it, expect } from 'vitest';
import {
  normalizeSlug,
  validateSpeciesLegality,
  validateMoveLegality,
  validateItemLegality,
  getRegulationLabel,
  toRegulationId,
  getRuleset,
  ALL_REGULATION_IDS,
  LATEST_REGULATION_ID,
  isRegulationAtOrAfter,
  regulationForFormat,
} from './pokemonRules';
import regMdResourceFixture from './__fixtures__/pokeapiRegMdResources.json';

describe('normalizeSlug', () => {
  it('lowercases and trims', () => {
    expect(normalizeSlug('  Pikachu  ')).toBe('pikachu');
  });

  it('replaces internal whitespace with hyphens', () => {
    expect(normalizeSlug('Mr Rime')).toBe('mr-rime');
  });

  it('strips apostrophes', () => {
    expect(normalizeSlug("Farfetch'd")).toBe('farfetchd');
    expect(normalizeSlug('Sirfetch’d')).toBe('sirfetchd');
  });

  it('strips periods', () => {
    expect(normalizeSlug('Mime Jr.')).toBe('mime-jr');
  });
});

describe('validateSpeciesLegality', () => {
  it('accepts a Reg M-A species under REG-MA', () => {
    expect(validateSpeciesLegality('gengar', 'REG-MA')).toBe(true);
  });

  it('rejects a Reg M-B-only species under REG-MA', () => {
    expect(validateSpeciesLegality('gholdengo', 'REG-MA')).toBe(false);
  });

  it('accepts a Reg M-B-only species under REG-MB (superset of M-A)', () => {
    expect(validateSpeciesLegality('gholdengo', 'REG-MB')).toBe(true);
  });

  it('still accepts a Reg M-A species under REG-MB', () => {
    expect(validateSpeciesLegality('gengar', 'REG-MB')).toBe(true);
  });

  it('rejects a species on neither list (e.g. an unreleased Legendary)', () => {
    expect(validateSpeciesLegality('mewtwo', 'REG-MB')).toBe(false);
  });

  it('is case/whitespace-insensitive via normalizeSlug', () => {
    expect(validateSpeciesLegality('  Gengar  ', 'REG-MA')).toBe(true);
  });

  it('canonicalizes bare "meowstic" to meowstic-male', () => {
    expect(validateSpeciesLegality('meowstic', 'REG-MA')).toBe(true);
  });

  it('canonicalizes "meowstic-f" to meowstic-female', () => {
    expect(validateSpeciesLegality('meowstic-f', 'REG-MA')).toBe(true);
  });

  it('canonicalizes "meowstic-m" to meowstic-male', () => {
    expect(validateSpeciesLegality('meowstic-m', 'REG-MA')).toBe(true);
  });

  it('canonicalizes "basculegion-f" to basculegion-female', () => {
    expect(validateSpeciesLegality('basculegion-f', 'REG-MA')).toBe(true);
  });

  it('accepts the "-breed" spelling of the Paldean Tauros forms', () => {
    expect(validateSpeciesLegality('tauros-paldea-combat-breed', 'REG-MA')).toBe(true);
  });

  it('accepts the non-"-breed" @smogon/calc spelling of the Paldean Tauros forms too', () => {
    expect(validateSpeciesLegality('tauros-paldea-combat', 'REG-MA')).toBe(true);
  });

  it('accepts both Maushold varieties (PokeAPI has no bare "maushold" resource)', () => {
    expect(validateSpeciesLegality('maushold-family-of-four', 'REG-MA')).toBe(true);
    expect(validateSpeciesLegality('maushold-family-of-three', 'REG-MA')).toBe(true);
  });

  it('accepts the real roster varieties of species PokeAPI has no bare resource for (Mimikyu, Gourgeist, Lycanroc, Morpeko, Pyroar)', () => {
    expect(validateSpeciesLegality('mimikyu-disguised', 'REG-MA')).toBe(true);
    expect(validateSpeciesLegality('gourgeist-average', 'REG-MA')).toBe(true);
    expect(validateSpeciesLegality('gourgeist-small', 'REG-MA')).toBe(true);
    expect(validateSpeciesLegality('gourgeist-large', 'REG-MA')).toBe(true);
    expect(validateSpeciesLegality('gourgeist-super', 'REG-MA')).toBe(true);
    expect(validateSpeciesLegality('lycanroc-midday', 'REG-MA')).toBe(true);
    expect(validateSpeciesLegality('lycanroc-midnight', 'REG-MA')).toBe(true);
    expect(validateSpeciesLegality('lycanroc-dusk', 'REG-MA')).toBe(true);
    expect(validateSpeciesLegality('morpeko-full-belly', 'REG-MA')).toBe(true);
    expect(validateSpeciesLegality('pyroar-male', 'REG-MB')).toBe(true);
  });

  it('rejects the battle-only transformation forms of those same species (not team-building picks)', () => {
    expect(validateSpeciesLegality('mimikyu-busted', 'REG-MA')).toBe(false);
    expect(validateSpeciesLegality('morpeko-hangry', 'REG-MA')).toBe(false);
  });

  it('accepts "toxtricity-amped" (PokeAPI has no bare "toxtricity" resource)', () => {
    expect(validateSpeciesLegality('toxtricity-amped', 'REG-MC')).toBe(true);
    expect(validateSpeciesLegality('toxtricity-low-key', 'REG-MC')).toBe(true);
  });

  it('canonicalizes any Squawkabilly plumage color to the single cosmetic slug', () => {
    expect(validateSpeciesLegality('squawkabilly-green-plumage', 'REG-MC')).toBe(true);
    expect(validateSpeciesLegality('squawkabilly-blue-plumage', 'REG-MC')).toBe(true);
    expect(validateSpeciesLegality('squawkabilly-yellow-plumage', 'REG-MC')).toBe(true);
    expect(validateSpeciesLegality('squawkabilly-white-plumage', 'REG-MC')).toBe(true);
  });

  it('accepts bare and gendered Pyroar spellings from Reg M-B on (cosmetic gender, roster lists only pyroar-male)', () => {
    for (const spelling of ['Pyroar', 'Pyroar-F', 'Pyroar-M', 'pyroar-female']) {
      expect(validateSpeciesLegality(spelling, 'REG-MA')).toBe(false);
      expect(validateSpeciesLegality(spelling, 'REG-MB')).toBe(true);
      expect(validateSpeciesLegality(spelling, 'REG-MC')).toBe(true);
      expect(validateSpeciesLegality(spelling, 'REG-MD')).toBe(true);
    }
  });

  it('rejects a Reg M-C-only species under REG-MB', () => {
    expect(validateSpeciesLegality('rillaboom', 'REG-MB')).toBe(false);
  });

  it('accepts a Reg M-C-only species under REG-MC (superset of M-B)', () => {
    expect(validateSpeciesLegality('rillaboom', 'REG-MC')).toBe(true);
    expect(validateSpeciesLegality('baxcalibur', 'REG-MC')).toBe(true);
    expect(validateSpeciesLegality('salamence', 'REG-MC')).toBe(true);
    expect(validateSpeciesLegality('golisopod', 'REG-MC')).toBe(true);
  });

  it('still accepts a Reg M-A/M-B species under REG-MC', () => {
    expect(validateSpeciesLegality('gengar', 'REG-MC')).toBe(true);
    expect(validateSpeciesLegality('gholdengo', 'REG-MC')).toBe(true);
  });
});

describe('validateMoveLegality', () => {
  it('accepts a well-formed move slug (no ban list in this format)', () => {
    expect(validateMoveLegality('thunderbolt', 'REG-MB')).toBe(true);
  });

  it('accepts a hyphenated move slug', () => {
    expect(validateMoveLegality('sucker-punch', 'REG-MB')).toBe(true);
  });

  it('rejects an empty move name', () => {
    expect(validateMoveLegality('', 'REG-MB')).toBe(false);
  });

  it('rejects a move name with characters outside [a-z0-9-]', () => {
    expect(validateMoveLegality('thunderbolt!', 'REG-MB')).toBe(false);
  });
});

describe('validateItemLegality', () => {
  it('accepts a well-formed item slug', () => {
    expect(validateItemLegality('choice-scarf', 'REG-MB')).toBe(true);
  });

  it('rejects an empty item name', () => {
    expect(validateItemLegality('', 'REG-MB')).toBe(false);
  });

  it('rejects a malformed item name', () => {
    expect(validateItemLegality('choice_scarf!', 'REG-MB')).toBe(false);
  });
});

describe('getRegulationLabel / toRegulationId', () => {
  it('labels REG-MA as "Reg M-A"', () => {
    expect(getRegulationLabel('REG-MA')).toBe('Reg M-A');
  });

  it('labels REG-MB as "Reg M-B"', () => {
    expect(getRegulationLabel('REG-MB')).toBe('Reg M-B');
  });

  it('labels REG-MC as "Reg M-C"', () => {
    expect(getRegulationLabel('REG-MC')).toBe('Reg M-C');
  });

  it('round-trips Team.format -> RegulationId -> label', () => {
    expect(getRegulationLabel(toRegulationId('Reg M-B'))).toBe('Reg M-B');
    expect(getRegulationLabel(toRegulationId('Reg M-C'))).toBe('Reg M-C');
  });
});

describe('getRuleset', () => {
  it('REG-MB ruleset is a superset of REG-MA (every M-A species included)', () => {
    const ma = getRuleset('REG-MA');
    const mb = getRuleset('REG-MB');
    expect(ma.allowedSpecies.every((s) => mb.allowedSpecies.includes(s))).toBe(true);
  });

  it('REG-MC ruleset is a superset of REG-MB (every M-B species included)', () => {
    const mb = getRuleset('REG-MB');
    const mc = getRuleset('REG-MC');
    expect(mb.allowedSpecies.every((s) => mc.allowedSpecies.includes(s))).toBe(true);
  });

  it('ALL_REGULATION_IDS lists every regulation in display order', () => {
    expect(ALL_REGULATION_IDS).toEqual(['REG-MA', 'REG-MB', 'REG-MC', 'REG-MD']);
  });

  it('REG-MD ruleset is a superset of REG-MC (every M-C species included)', () => {
    const mc = getRuleset('REG-MC');
    const md = getRuleset('REG-MD');
    expect(mc.allowedSpecies.every((s) => md.allowedSpecies.includes(s))).toBe(true);
  });
});

describe('Reg M-D plumbing', () => {
  it('labels REG-MD as "Reg M-D" and round-trips through toRegulationId', () => {
    expect(getRegulationLabel('REG-MD')).toBe('Reg M-D');
    expect(toRegulationId('Reg M-D')).toBe('REG-MD');
  });

  it('accepts M-C species and their cosmetic/regional variants under REG-MD', () => {
    expect(validateSpeciesLegality('rillaboom', 'REG-MD')).toBe(true);
    expect(validateSpeciesLegality('gengar', 'REG-MD')).toBe(true);
    expect(validateSpeciesLegality('squawkabilly-blue-plumage', 'REG-MD')).toBe(true);
    expect(validateSpeciesLegality('toxtricity-low-key', 'REG-MD')).toBe(true);
  });

  it('still rejects a species legal in no regulation under REG-MD', () => {
    expect(validateSpeciesLegality('mewtwo', 'REG-MD')).toBe(false);
  });

  const MD_ADDITIONS = [
    'heatran',
    'dondozo',
    'tatsugiri-curly',
    'tatsugiri-droopy',
    'tatsugiri-stretchy',
    // Datamine batch 1, final per Vanny (2026-12-01).
    'grumpig',
    'flygon',
    'zangoose',
    'seviper',
    'kecleon',
    'regirock',
    'regice',
    'registeel',
    'latias',
    'latios',
    'porygon-z',
    'regigigas',
    'cryogonal',
    'cobalion',
    'terrakion',
    'virizion',
    'regieleki',
    'regidrago',
    'grafaiai',
    'flamigo',
    // Added form, per the launch-day game data diff (reg-m-d.md §10).
    'greninja-battle-bond',
  ];

  it('makes every M-D species legal in REG-MD but not REG-MC', () => {
    for (const slug of MD_ADDITIONS) {
      expect(validateSpeciesLegality(slug, 'REG-MD'), slug).toBe(true);
      expect(validateSpeciesLegality(slug, 'REG-MC'), slug).toBe(false);
    }
  });

  /**
   * Fixture is PokeAPI's `/pokemon` resources for these species (2026-11-24,
   * DM1's checked live 2026-12-01). A slug PokeAPI doesn't serve would pass the
   * legality table but never match an imported Pokemon - the silent-drop
   * class the 2026-09-12 Legal Species List Sweep cleaned up.
   */
  it('lists every REG-MD-only species under a real PokeAPI slug', () => {
    const mc = new Set(getRuleset('REG-MC').allowedSpecies);
    const mdOnly = getRuleset('REG-MD').allowedSpecies.filter((s) => !mc.has(s));
    expect(mdOnly.sort()).toEqual([...MD_ADDITIONS].sort());
    for (const slug of mdOnly) expect(regMdResourceFixture, slug).toContain(slug);
  });

  it('is the latest regulation, so bulk sync covers its roster', () => {
    expect(LATEST_REGULATION_ID).toBe('REG-MD');
  });
});

describe('isRegulationAtOrAfter', () => {
  it('is true for the same regulation and later ones, false for earlier ones', () => {
    expect(isRegulationAtOrAfter('REG-MC', 'REG-MC')).toBe(true);
    expect(isRegulationAtOrAfter('REG-MD', 'REG-MC')).toBe(true);
    expect(isRegulationAtOrAfter('REG-MB', 'REG-MC')).toBe(false);
  });

  it('treats an unrecognised regulation as the latest', () => {
    // toRegulationId(team.format) yields undefined at runtime for an unknown format
    expect(isRegulationAtOrAfter(undefined as never, LATEST_REGULATION_ID)).toBe(true);
  });
});

describe('regulationForFormat', () => {
  it("uses a known format's regulation and falls back to the latest otherwise", () => {
    expect(regulationForFormat('Reg M-B')).toBe('REG-MB');
    expect(regulationForFormat('Some Old Format')).toBe(LATEST_REGULATION_ID);
    expect(regulationForFormat(undefined)).toBe(LATEST_REGULATION_ID);
  });
});
