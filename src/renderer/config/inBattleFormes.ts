/**
 * inBattleFormes.ts - Formes a Pokémon enters mid-battle, keyed to the
 * team-building forme it enters them from. The calc's forme toggle offers
 * exactly these pairs (plus Mega Evolution, curated separately in
 * megaEvolution.ts); every forme picked at team building (Rotom appliances,
 * Tauros-Paldea breeds, Lycanroc, Gourgeist sizes, Toxtricity, Tatsugiri,
 * Greninja-Bond, Arceus/Silvally types...) is its own species search instead.
 * @smogon/calc's dex doesn't mark battle-only formes, hence a curated table.
 *
 * Comprehensive over the @smogon/calc Gen 9 dex's battle-only formes, not
 * just the Champions-legal ones: the calc's regulation filter already hides
 * any whose name isn't on the roster (Mimikyu-Busted, Greninja-Ash...), and
 * the speed tiers page uses the table unfiltered.
 *
 * Deliberately excluded:
 * - Totem formes (Mimikyu-Busted-Totem...) - wild-only, never player-usable.
 * - Eternatus-Eternamax - story-battle only.
 * - Held-item formes (Zacian/Zamazenta-Crowned, Arceus/Silvally types,
 *   Giratina-Origin, Ogerpon masks) - the item is fixed at team building.
 * - Gigantamax - not in Champions; calcFormes.ts drops it by name.
 */

/** Battle forme -> the team-building forme(s) it's entered from. A battle
 * forme with several sources (Necrozma-Ultra, Zygarde-Complete) lists them
 * all; the first is the default when the battle forme itself is selected. */
export const IN_BATTLE_FORME_SOURCES: Readonly<Record<string, readonly string[]>> = {
  'Aegislash-Blade': ['Aegislash-Shield'],
  'Castform-Sunny': ['Castform'],
  'Castform-Rainy': ['Castform'],
  'Castform-Snowy': ['Castform'],
  'Cherrim-Sunshine': ['Cherrim'],
  'Cramorant-Gulping': ['Cramorant'],
  'Cramorant-Gorging': ['Cramorant'],
  'Darmanitan-Zen': ['Darmanitan'],
  'Darmanitan-Galar-Zen': ['Darmanitan-Galar'],
  'Eiscue-Noice': ['Eiscue'],
  'Greninja-Ash': ['Greninja-Bond'],
  'Groudon-Primal': ['Groudon'],
  'Kyogre-Primal': ['Kyogre'],
  'Meloetta-Pirouette': ['Meloetta'],
  'Mimikyu-Busted': ['Mimikyu'],
  'Minior-Meteor': ['Minior'],
  'Morpeko-Hangry': ['Morpeko'],
  'Necrozma-Ultra': ['Necrozma-Dusk-Mane', 'Necrozma-Dawn-Wings'],
  'Ogerpon-Teal-Tera': ['Ogerpon'],
  'Ogerpon-Wellspring-Tera': ['Ogerpon-Wellspring'],
  'Ogerpon-Hearthflame-Tera': ['Ogerpon-Hearthflame'],
  'Ogerpon-Cornerstone-Tera': ['Ogerpon-Cornerstone'],
  'Palafin-Hero': ['Palafin'],
  'Terapagos-Terastal': ['Terapagos'],
  'Terapagos-Stellar': ['Terapagos'],
  'Wishiwashi-School': ['Wishiwashi'],
  'Zygarde-Complete': ['Zygarde', 'Zygarde-10%'],
};
