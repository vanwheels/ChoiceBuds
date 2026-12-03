/**
 * Reg M-D's Megas (docs/investigations/reg-m-d.md sections 3 and 9): Mega
 * Heatran, Mega Tatsugiri in three forms off one stone, and Mega Latias/
 * Latios from datamine batch 1. Tatsugiri's forms are separate legality
 * slugs, so each form must resolve to its own Mega, and Showdown's bare
 * "Tatsugiri" is the Curly form.
 */
import { describe, expect, it } from 'vitest';
import {
  CURATED_MEGA_FORM_SLUGS,
  getMegaApiSlug,
  getOwnCalcMegaSlugs,
  normalizeMegaSpeciesOnImport,
  resolveOpponentMegaControl,
} from './megaEvolution';
import { getMegaAbility } from './megaAbilities';
import { getSwitchInEffect } from './onSwitchInAbilities';
import { VGC_MEGA_STONES } from './vgcData';
import { validateSpeciesLegality } from '../utils/pokemonRules';

describe('Reg M-D Mega Stones', () => {
  it('resolves Heatranite on Heatran to heatran-mega', () => {
    expect(getMegaApiSlug('Heatranite', 'Heatran')).toBe('heatran-mega');
  });

  it.each([
    ['Tatsugiri', 'tatsugiri-curly-mega'],
    ['tatsugiri-curly', 'tatsugiri-curly-mega'],
    ['Tatsugiri-Droopy', 'tatsugiri-droopy-mega'],
    ['Tatsugiri-Stretchy', 'tatsugiri-stretchy-mega'],
  ])('resolves Tatsugirinite on %s to %s', (species, slug) => {
    expect(getMegaApiSlug('Tatsugirinite', species)).toBe(slug);
  });

  it.each([
    ['Tatsugiri', 'tatsugiri-curly-mega'],
    ['Tatsugiri-Droopy', 'tatsugiri-droopy-mega'],
    ['Tatsugiri-Stretchy', 'tatsugiri-stretchy-mega'],
  ])("gives the calc's %s only %s", (species, slug) => {
    expect(getOwnCalcMegaSlugs(species)).toEqual([slug]);
  });

  it("doesn't resolve either stone on the other species", () => {
    expect(getMegaApiSlug('Tatsugirinite', 'Heatran')).toBeNull();
    expect(getMegaApiSlug('Heatranite', 'Tatsugiri-Droopy')).toBeNull();
  });

  it.each([
    ['Latiasite', 'Latias', 'latias-mega'],
    ['Latiosite', 'Latios', 'latios-mega'],
  ])('resolves %s on %s (legal in M-D, not M-C) to %s', (stone, species, slug) => {
    expect(validateSpeciesLegality(species.toLowerCase(), 'REG-MD')).toBe(true);
    expect(validateSpeciesLegality(species.toLowerCase(), 'REG-MC')).toBe(false);
    expect(getMegaApiSlug(stone, species)).toBe(slug);
  });

  it("doesn't cross Latiasite and Latiosite", () => {
    expect(getMegaApiSlug('Latiasite', 'Latios')).toBeNull();
    expect(getMegaApiSlug('Latiosite', 'Latias')).toBeNull();
  });

  it('lists every M-D Mega for the Calc tab and the sprite prefetch', () => {
    for (const slug of [
      'heatran-mega',
      'latias-mega',
      'latios-mega',
      'tatsugiri-curly-mega',
      'tatsugiri-droopy-mega',
      'tatsugiri-stretchy-mega',
    ]) {
      expect(CURATED_MEGA_FORM_SLUGS.has(slug), slug).toBe(true);
    }
  });

  it.each(['Heatranite', 'Tatsugirinite', 'Latiasite', 'Latiosite'])(
    'offers %s as a VGC item',
    (stone) => {
      expect(VGC_MEGA_STONES).toContain(stone);
    },
  );

  it('gives each Tatsugiri form a single Mega in the Battle Logger', () => {
    expect(resolveOpponentMegaControl('Tatsugiri', undefined)).toEqual({
      kind: 'single',
      slug: 'tatsugiri-curly-mega',
      revealItem: 'tatsugirinite',
    });
    expect(resolveOpponentMegaControl('Tatsugiri-Stretchy', 'Tatsugirinite')).toEqual({
      kind: 'single',
      slug: 'tatsugiri-stretchy-mega',
      revealItem: null,
    });
  });

  it('strips a -Mega species suffix on import when the matching stone is held', () => {
    expect(normalizeMegaSpeciesOnImport('Heatran-Mega', 'Heatranite')).toBe('Heatran');
    expect(normalizeMegaSpeciesOnImport('Tatsugiri-Droopy-Mega', 'Tatsugirinite')).toBe(
      'Tatsugiri-Droopy',
    );
  });
});

describe('Reg M-D Mega abilities', () => {
  it('gives Mega Heatran Water Compaction', () => {
    expect(getMegaAbility('heatran-mega')).toBe('Water Compaction');
  });

  it.each(['latias-mega', 'latios-mega'])('gives %s Levitate', (slug) => {
    expect(getMegaAbility(slug)).toBe('Levitate');
  });

  it.each(['tatsugiri-curly-mega', 'tatsugiri-droopy-mega', 'tatsugiri-stretchy-mega'])(
    'gives %s Special Order',
    (slug) => {
      expect(getMegaAbility(slug)).toBe('Special Order');
    },
  );

  it('raises Sp. Atk by one stage on switch-in for Special Order', () => {
    expect(getSwitchInEffect('Special Order')).toEqual({
      kind: 'stat',
      stat: 'spa',
      stages: 1,
      target: 'self',
    });
  });
});
