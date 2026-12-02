/**
 * Per-regulation item additions for Pokémon Champions. Item legality is
 * cumulative, like species (config/regulationRosters.ts): a regulation's
 * legal items are what it and every earlier regulation added (decided by
 * Vanny, 2026-12-01; see docs/investigations/reg-m-d.md §9). The lookup
 * over these tables lives in utils/pokemonRules.ts.
 *
 * Reg M-A has no list of its own. Its pool is every config/vgcData.ts item
 * that no later regulation claims below, because M-A's Serebii page has no
 * items section and its Megas come from a full roster table, not a list of
 * additions. Consequence: an item appended to vgcData.ts without also being
 * listed here becomes M-A-legal. regulationItems.test.ts pins M-A's size
 * so that mistake fails a test.
 *
 * Sources:
 * - M-B: Serebii's regulationm-b.shtml, re-read 2026-12-01. "Newly Added
 *   Items" lists the 15 hold items. Its "Newly Useable Pokémon" table lists
 *   16 Megas, giving the stones below (Raichu X/Y are the two Megas for a
 *   species that was already legal in M-A).
 * - M-C: Serebii's items page, verified 2026-09-09 (see vgcData.ts's
 *   header): 12 hold items and 6 Mega Stones.
 * - M-D: datamine batch 1, final per Vanny 2026-12-01 (reg-m-d.md §9), plus
 *   §3's Heatranite and Tatsugirinite. The eight hold items aren't in
 *   vgcData.ts's VGC_HOLD_ITEMS yet; TODO.md's Item Legality Wiring leg adds
 *   them there along with the regulation-filtered picker, so they can't
 *   appear in an M-C picker first.
 *
 * No regulation has added or removed berries, and none bans an item.
 */

/** Hold items Reg M-B added on top of Reg M-A's pool. */
export const REG_MB_ADDED_HOLD_ITEMS: readonly string[] = [
  'Wide Lens',
  'Muscle Band',
  'Wise Glasses',
  'Expert Belt',
  'Light Clay',
  'Life Orb',
  'Zoom Lens',
  'Metronome',
  'Iron Ball',
  'Icy Rock',
  'Smooth Rock',
  'Heat Rock',
  'Damp Rock',
  'Shed Shell',
  'Big Root',
];

/** Mega Stones for the 16 Megas Reg M-B added. */
export const REG_MB_ADDED_MEGA_STONES: readonly string[] = [
  'Raichunite X',
  'Raichunite Y',
  'Sceptilite',
  'Blazikenite',
  'Swampertite',
  'Mawilite',
  'Metagrossite',
  'Staraptite',
  'Scolipite',
  'Scraftinite',
  'Eelektrossite',
  'Pyroarite',
  'Malamarite',
  'Barbaracite',
  'Dragalgite',
  'Falinksite',
];

/** Hold items Reg M-C added. */
export const REG_MC_ADDED_HOLD_ITEMS: readonly string[] = [
  'Leek',
  'Rocky Helmet',
  'Air Balloon',
  'Red Card',
  'Binding Band',
  'Eject Button',
  'Normal Gem',
  'Terrain Extender',
  'Grassy Seed',
  'Psychic Seed',
  'Electric Seed',
  'Misty Seed',
];

/** Mega Stones Reg M-C added. The three Z stones are for M-A species. */
export const REG_MC_ADDED_MEGA_STONES: readonly string[] = [
  'Absolite Z',
  'Garchompite Z',
  'Lucarionite Z',
  'Baxcalibrite',
  'Golisopite',
  'Salamencite',
];

/** Hold items Reg M-D added (datamine batch 1). */
export const REG_MD_ADDED_HOLD_ITEMS: readonly string[] = [
  'Choice Band',
  'Choice Specs',
  'Assault Vest',
  'Weakness Policy',
  'Toxic Orb',
  'Flame Orb',
  'Adrenaline Orb',
  'Mirror Herb',
];

/** Mega Stones Reg M-D added. */
export const REG_MD_ADDED_MEGA_STONES: readonly string[] = [
  'Heatranite',
  'Tatsugirinite',
  'Latiasite',
  'Latiosite',
];
