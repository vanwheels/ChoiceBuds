import { describe, it, expect } from 'vitest';
import {
  REG_MB_ADDED_HOLD_ITEMS,
  REG_MB_ADDED_MEGA_STONES,
  REG_MC_ADDED_HOLD_ITEMS,
  REG_MC_ADDED_MEGA_STONES,
  REG_MD_ADDED_HOLD_ITEMS,
  REG_MD_ADDED_MEGA_STONES,
} from './regulationItems';
import { VGC_BERRIES, VGC_HOLD_ITEMS, VGC_ITEMS, VGC_MEGA_STONES } from './vgcData';
import { MEGA_FORMS } from './megaEvolution';
import {
  ALL_REGULATION_IDS,
  getLegalItems,
  getRuleset,
  validateItemLegality,
  validateSpeciesLegality,
  type RegulationId,
} from '../utils/pokemonRules';

/** Asserts `items` are illegal before `since` and legal from it onward. */
function expectLegalFrom(items: readonly string[], since: RegulationId): void {
  const sinceIndex = ALL_REGULATION_IDS.indexOf(since);
  ALL_REGULATION_IDS.forEach((regulation, index) => {
    for (const item of items) {
      expect(validateItemLegality(item, regulation), `${item} in ${regulation}`).toBe(
        index >= sinceIndex,
      );
    }
  });
}

describe('regulation-scoped item legality', () => {
  it("makes Reg M-D's datamined hold items legal in M-D only", () => {
    expect(REG_MD_ADDED_HOLD_ITEMS).toHaveLength(8);
    expectLegalFrom(REG_MD_ADDED_HOLD_ITEMS, 'REG-MD');
  });

  it("keeps Reg M-C's 12 hold items out of M-A and M-B", () => {
    expect(REG_MC_ADDED_HOLD_ITEMS).toHaveLength(12);
    expectLegalFrom(REG_MC_ADDED_HOLD_ITEMS, 'REG-MC');
  });

  it("keeps Reg M-B's 15 hold items out of M-A", () => {
    expect(REG_MB_ADDED_HOLD_ITEMS).toHaveLength(15);
    expectLegalFrom(REG_MB_ADDED_HOLD_ITEMS, 'REG-MB');
  });

  it('gates each regulation’s Mega Stones with that regulation', () => {
    expectLegalFrom(REG_MB_ADDED_MEGA_STONES, 'REG-MB');
    expectLegalFrom(REG_MC_ADDED_MEGA_STONES, 'REG-MC');
    expectLegalFrom(REG_MD_ADDED_MEGA_STONES, 'REG-MD');
  });

  it('keeps launch items and every berry legal from Reg M-A', () => {
    expectLegalFrom(['Choice Scarf', 'Focus Sash', 'Gengarite', 'Charizardite X'], 'REG-MA');
    expectLegalFrom(VGC_BERRIES, 'REG-MA');
  });

  it('pins Reg M-A’s derived pool size, so an untagged new item fails here', () => {
    // 30 hold items + 59 Mega Stones + 28 berries. vgcData.ts items not
    // claimed by a later regulation fall into M-A; update regulationItems.ts
    // (and this count only if the item really is M-A's).
    expect(getLegalItems('REG-MA')).toHaveLength(117);
  });

  it('matches display names and slugs alike', () => {
    expect(validateItemLegality("King's Rock", 'REG-MA')).toBe(true);
    expect(validateItemLegality('kings-rock', 'REG-MA')).toBe(true);
    expect(validateItemLegality('never-melt-ice', 'REG-MA')).toBe(true);
    expect(validateItemLegality('choice-band', 'REG-MD')).toBe(true);
    expect(validateItemLegality('ABSOLITE Z', 'REG-MC')).toBe(true);
  });

  it('rejects items outside every regulation’s pool', () => {
    for (const regulation of ALL_REGULATION_IDS) {
      expect(validateItemLegality('Safety Goggles', regulation)).toBe(false);
      expect(validateItemLegality('', regulation)).toBe(false);
    }
  });

  it('makes every vgcData.ts item legal in the latest regulation', () => {
    const latest = ALL_REGULATION_IDS[ALL_REGULATION_IDS.length - 1];
    const illegal = VGC_ITEMS.filter((item) => !validateItemLegality(item, latest));
    expect(illegal).toEqual([]);
  });

  it('spells every later-added stone and pre-M-D hold item as vgcData.ts does', () => {
    // A typo here would leave the real item in M-A's remainder pool.
    const stones = new Set<string>(VGC_MEGA_STONES);
    const holdItems = new Set<string>(VGC_HOLD_ITEMS);
    const missingStones = [
      ...REG_MB_ADDED_MEGA_STONES,
      ...REG_MC_ADDED_MEGA_STONES,
      ...REG_MD_ADDED_MEGA_STONES,
    ].filter((stone) => !stones.has(stone));
    const missingHoldItems = [...REG_MB_ADDED_HOLD_ITEMS, ...REG_MC_ADDED_HOLD_ITEMS].filter(
      (item) => !holdItems.has(item),
    );
    expect(missingStones).toEqual([]);
    expect(missingHoldItems).toEqual([]);
  });

  it('never makes a Mega Stone legal before its species is', () => {
    // The stone table says bare "pyroar"; the roster only has "pyroar-male",
    // and validateSpeciesLegality doesn't collapse the two yet (TODO.md's
    // Pyroar Species Legality Alias item).
    const rosterSlug = (species: string) => (species === 'pyroar' ? 'pyroar-male' : species);
    const mismatches = MEGA_FORMS.filter(({ item, species }) => {
      const firstLegal = ALL_REGULATION_IDS.find((r) => validateItemLegality(item, r));
      return !firstLegal || !validateSpeciesLegality(rosterSlug(species), firstLegal);
    }).map(({ item, species }) => `${item} -> ${species}`);
    expect(mismatches).toEqual([]);
  });

  it('exposes the same pool through getRuleset().allowedItems', () => {
    for (const regulation of ALL_REGULATION_IDS) {
      expect(getRuleset(regulation).allowedItems).toEqual(getLegalItems(regulation));
    }
  });
});
