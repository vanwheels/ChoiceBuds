/**
 * Reg M-D variant matching for vgcRealSets.ts, written from the rule decided
 * in docs/investigations/reg-m-d-sample-teams.md ("Leg 2 proposal"): any
 * Tatsugiri sheet string feeds every Tatsugiri target and the paste decides
 * the form; plain "Greninja" rows also feed Greninja-Bond, and in the paste
 * the Battle Bond ability decides; Heatran/Latias/Latios Megas stay exact.
 */

import { describe, expect, it, vi, afterEach } from 'vitest';
import { matchesSpecies, extractRealSetsForSpecies, toRealSetsSpeciesKey } from './vgcRealSets';
import type { VgcPasteTeamRow } from '../types/pokemon';

function buildRow(id: string, species: string[]): VgcPasteTeamRow {
  return {
    id,
    description: '',
    owner: '',
    tournament: '',
    rank: '',
    date: '',
    pokepasteUrl: `https://pokepast.es/${id}`,
    species,
    linkToSource: '',
    reportVideo: '',
    otherLinks: '',
  };
}

function paste(species: string, item: string, ability: string): string {
  return `${species} @ ${item}
Ability: ${ability}
Level: 50
EVs: 252 HP / 252 SpA / 4 Spe
Modest Nature
- Draco Meteor
- Muddy Water
- Protect
- Icy Wind`;
}

const SHEET_TATSUGIRI_STRINGS = [
  'Tatsugiri',
  'Tatsugiri-Droopy',
  'Tatsugiri-Stretchy',
  'Tatsugiri-Mega',
  'Tatsugiri-Curly-Mega',
  'Tatsugiri-Droopy-Mega',
  'Tatsugiri-Stretchy-Mega',
];

// Every name a lookup can arrive with: calc formes and getMegaApiSlug output.
const TATSUGIRI_TARGETS = [
  'Tatsugiri',
  'Tatsugiri-Droopy',
  'Tatsugiri-Stretchy',
  'tatsugiri-curly-mega',
  'tatsugiri-droopy-mega',
  'tatsugiri-stretchy-mega',
];

describe('toRealSetsSpeciesKey', () => {
  it('keys PokeAPI-shaped Curly Tatsugiri the same as bare Showdown Tatsugiri', () => {
    expect(toRealSetsSpeciesKey('Tatsugiri-Curly')).toBe(toRealSetsSpeciesKey('Tatsugiri'));
  });

  it('keys PokeAPI-shaped Battle Bond Greninja the same as Showdown Greninja-Bond', () => {
    expect(toRealSetsSpeciesKey('greninja-battle-bond')).toBe(
      toRealSetsSpeciesKey('Greninja-Bond'),
    );
  });

  it('leaves the Mega suffix alone', () => {
    expect(toRealSetsSpeciesKey('Tatsugiri-Curly-Mega')).toBe('tatsugiri-curly-mega');
  });
});

describe('matchesSpecies: Reg M-D sheet variants', () => {
  it.each(SHEET_TATSUGIRI_STRINGS)('sheet "%s" feeds every Tatsugiri target', (sheet) => {
    for (const target of TATSUGIRI_TARGETS) {
      expect(matchesSpecies([sheet], target)).toBe(true);
    }
  });

  it('does not feed a Tatsugiri row to an unrelated target', () => {
    expect(matchesSpecies(['Tatsugiri-Mega'], 'Dondozo')).toBe(false);
  });

  it('plain "Greninja" feeds both Greninja and Greninja-Bond', () => {
    expect(matchesSpecies(['Greninja'], 'Greninja')).toBe(true);
    expect(matchesSpecies(['Greninja'], 'Greninja-Bond')).toBe(true);
  });

  it('"Greninja-Bond" does not feed base Greninja or its Mega', () => {
    expect(matchesSpecies(['Greninja-Bond'], 'Greninja')).toBe(false);
  });

  it.each([
    ['Heatran-Mega', 'heatran-mega'],
    ['Latias-Mega', 'latias-mega'],
    ['Latios-Mega', 'latios-mega'],
  ])('sheet "%s" feeds the %s target and not the base form', (sheet, megaTarget) => {
    const base = sheet.replace('-Mega', '');
    expect(matchesSpecies([sheet], megaTarget)).toBe(true);
    expect(matchesSpecies([sheet], base)).toBe(false);
    expect(matchesSpecies([base], megaTarget)).toBe(false);
  });
});

describe('extractRealSetsForSpecies: Reg M-D paste-stage form decision', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function stubPastes(byId: Record<string, string>) {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        const id = url.match(/pokepast\.es\/([^/]+)\/json/)?.[1];
        const text = id ? byId[id] : undefined;
        if (!text) return Promise.resolve({ ok: false, status: 404 });
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ paste: text }) });
      }),
    );
  }

  // The sheet's form-less "Tatsugiri-Mega" rows: one paste per form.
  const megaRows = [
    buildRow('ad01', ['Tatsugiri-Mega']),
    buildRow('ad02', ['Tatsugiri-Mega']),
    buildRow('ad03', ['Tatsugiri-Mega']),
  ];
  const megaPastes = {
    ad01: paste('Tatsugiri', 'Tatsugirinite', 'Commander'),
    ad02: paste('Tatsugiri-Droopy', 'Tatsugirinite', 'Commander'),
    ad03: paste('Tatsugiri-Stretchy', 'Tatsugirinite', 'Commander'),
  };

  it.each([
    ['tatsugiri-curly-mega', 'ad01'],
    ['tatsugiri-droopy-mega', 'ad02'],
    ['tatsugiri-stretchy-mega', 'ad03'],
  ])('a "Tatsugiri-Mega" row lands only in the %s target its paste names', async (target) => {
    stubPastes(megaPastes);
    const entry = await extractRealSetsForSpecies(target, megaRows);
    expect(entry.sampledTeamCount).toBe(1);
  });

  it('a bare "Tatsugiri" row holding Tatsugirinite counts for the Mega, not base Curly', async () => {
    stubPastes({ ad04: paste('Tatsugiri', 'Tatsugirinite', 'Commander') });
    const rows = [buildRow('ad04', ['Tatsugiri'])];
    expect((await extractRealSetsForSpecies('tatsugiri-curly-mega', rows)).sampledTeamCount).toBe(
      1,
    );
    expect((await extractRealSetsForSpecies('Tatsugiri', rows)).sampledTeamCount).toBe(0);
  });

  it('a bare "Tatsugiri" row whose paste is Droopy counts for Droopy, not Curly', async () => {
    stubPastes({ ad05: paste('Tatsugiri-Droopy', 'Choice Specs', 'Commander') });
    const rows = [buildRow('ad05', ['Tatsugiri'])];
    expect((await extractRealSetsForSpecies('Tatsugiri-Droopy', rows)).sampledTeamCount).toBe(1);
    expect((await extractRealSetsForSpecies('Tatsugiri', rows)).sampledTeamCount).toBe(0);
  });

  it('a plain-named Battle Bond Greninja counts as Greninja-Bond, not base Greninja', async () => {
    stubPastes({ ad06: paste('Greninja', 'Focus Sash', 'Battle Bond') });
    const rows = [buildRow('ad06', ['Greninja'])];
    expect((await extractRealSetsForSpecies('Greninja-Bond', rows)).sampledTeamCount).toBe(1);
    expect((await extractRealSetsForSpecies('Greninja', rows)).sampledTeamCount).toBe(0);
  });

  it('a plain Greninja with another ability stays base Greninja', async () => {
    stubPastes({ ad07: paste('Greninja', 'Focus Sash', 'Protean') });
    const rows = [buildRow('ad07', ['Greninja'])];
    expect((await extractRealSetsForSpecies('Greninja', rows)).sampledTeamCount).toBe(1);
    expect((await extractRealSetsForSpecies('Greninja-Bond', rows)).sampledTeamCount).toBe(0);
  });

  it('a Greninja-Bond paste named by its Showdown species counts as Greninja-Bond', async () => {
    stubPastes({ ad08: paste('Greninja-Bond', 'Focus Sash', 'Battle Bond') });
    const rows = [buildRow('ad08', ['Greninja'])];
    expect((await extractRealSetsForSpecies('Greninja-Bond', rows)).sampledTeamCount).toBe(1);
  });

  it('a Latias-Mega row feeds the latias-mega target from its stone', async () => {
    stubPastes({ ad09: paste('Latias-Mega', 'Latiasite', 'Levitate') });
    const rows = [buildRow('ad09', ['Latias-Mega'])];
    const entry = await extractRealSetsForSpecies('latias-mega', rows);
    expect(entry.sampledTeamCount).toBe(1);
    expect(entry.species).toBe('latias-mega');
  });
});
