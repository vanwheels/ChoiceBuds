/**
 * Per-regulation species allowlists for Pokémon Champions. Legality logic
 * over these tables lives in utils/pokemonRules.ts.
 *
 * DATA SOURCE: Pokémon Champions launched in 2026 (after this assistant's
 * knowledge cutoff), so this data was pulled live from Serebii's official
 * regulation pages rather than guessed:
 *   https://www.serebii.net/pokemonchampions/rankedbattle/regulationm-a.shtml
 *   https://www.serebii.net/pokemonchampions/rankedbattle/regulationm-b.shtml
 *   https://www.serebii.net/pokemonchampions/rankedbattle/regulationm-c.shtml
 * All three pages define legality as a positive "Newly Useable Pokémon"
 * allowlist (not a banlist over the full dex) - REG_MA_SPECIES below is that
 * full M-A table; REG_MB_ADDED_SPECIES/REG_MC_ADDED_SPECIES are the species
 * each successive regulation adds on top of the one before it. Every species
 * absent from all three tables (all Legendaries/Mythicals, plus ordinary
 * species not yet unlocked) is simply not on the list - there is no separate
 * ban mechanism to maintain.
 *
 * REG_MC_ADDED_SPECIES was re-verified 2026-09-09 against Serebii's
 * regulationm-c.shtml page above, once it went up post-release (it didn't
 * exist yet during Reg M-C Prep's pre-release/day-of hand-curation - see
 * TODO.md's Regulation M-C Prep entry for that history) - see that entry's
 * own comment below for form-splitting details (Indeedee/Persian/Toxtricity/
 * Squawkabilly).
 *
 * Mega Evolution forms are excluded entirely (not just deduplicated) - Mega
 * access is meant to be item-driven (holding the matching Mega Stone on the
 * base species), not a separate roster pick; useSpeciesRoster filters Mega
 * varieties out of the picker for the same reason. Regional forms confirmed
 * as distinct rows in Serebii's table (verified via a follow-up fetch asking
 * specifically which duplicate-named entries were separate forms) are listed
 * as their own slugs below: Alolan Raichu/Ninetales, Hisuian Arcanine/
 * Typhlosion/Samurott/Zoroark/Goodra/Avalugg/Decidueye, Galarian Slowbro/
 * Slowking/Stunfisk, and the 3 Paldean Tauros breeds.
 *
 * SWEPT 2026-09-12 for a whole class of gap after Mimikyu turned up missing
 * from the Battle Logger's opponent picker: cross-checked every slug across
 * all 3 tables against PokeAPI's live /pokemon roster list (the same one
 * useSpeciesRoster.ts fetches) to find every species whose bare table entry
 * has no matching bare PokeAPI resource - SpeciesPickerCard's
 * validateSpeciesLegality filter silently drops every roster entry for a
 * species whose slug can't match, so this class of gap doesn't fail loud.
 * Fixed: Mimikyu, Gourgeist, Lycanroc, Morpeko, Pyroar (REG-MA/MB), and
 * Toxtricity (REG-MC, its plain "Toxtricity" entry only - "toxtricity-low-key"
 * was already spelled correctly). Squawkabilly turned out to need the same
 * fix despite being purely cosmetic per the REG_MC_ADDED_SPECIES doc comment
 * below - PokeAPI still splits its 4 plumage colors into separate resources,
 * so utils/pokemonRules.ts's canonicalizeCosmeticVariantSlug collapses them back to
 * one slug instead of listing all 4. Showdown/calc spellings that differ
 * from PokeAPI's (e.g. the "-breed"-less Paldean Tauros) resolve through
 * SHOWDOWN_FORM_TO_POKEAPI_SLUG below rather than a second roster row.
 */

/**
 * Regulation M-A "Newly Useable Pokémon" as listed on Serebii, including the
 * verified regional-form slugs called out in the file header above.
 */
export const REG_MA_SPECIES: string[] = [
  'venusaur',
  'charizard',
  'blastoise',
  'beedrill',
  'pidgeot',
  'arbok',
  'pikachu',
  'raichu',
  'raichu-alola',
  'clefable',
  'ninetales',
  'ninetales-alola',
  'arcanine',
  'arcanine-hisui',
  'alakazam',
  'machamp',
  'victreebel',
  'slowbro',
  'slowbro-galar',
  'gengar',
  'kangaskhan',
  'starmie',
  'pinsir',
  'tauros',
  'tauros-paldea-combat-breed',
  'tauros-paldea-blaze-breed',
  'tauros-paldea-aqua-breed',
  'gyarados',
  'ditto',
  'vaporeon',
  'jolteon',
  'flareon',
  'aerodactyl',
  'snorlax',
  'dragonite',
  'meganium',
  'typhlosion',
  'typhlosion-hisui',
  'feraligatr',
  'ariados',
  'ampharos',
  'azumarill',
  'politoed',
  'espeon',
  'umbreon',
  'slowking',
  'slowking-galar',
  'forretress',
  'steelix',
  'scizor',
  'heracross',
  'skarmory',
  'houndoom',
  'tyranitar',
  'pelipper',
  'gardevoir',
  'sableye',
  'aggron',
  'medicham',
  'manectric',
  'sharpedo',
  'camerupt',
  'torkoal',
  'altaria',
  'milotic',
  'castform',
  'banette',
  'chimecho',
  'absol',
  'glalie',
  'torterra',
  'infernape',
  'empoleon',
  'luxray',
  'roserade',
  'rampardos',
  'bastiodon',
  'lopunny',
  'spiritomb',
  'garchomp',
  'lucario',
  'hippowdon',
  'toxicroak',
  'abomasnow',
  'weavile',
  'rhyperior',
  'leafeon',
  'glaceon',
  'gliscor',
  'mamoswine',
  'gallade',
  'froslass',
  'rotom',
  'rotom-heat',
  'rotom-wash',
  'rotom-frost',
  'rotom-fan',
  'rotom-mow',
  'serperior',
  'emboar',
  'samurott',
  'samurott-hisui',
  'watchog',
  'liepard',
  'simisage',
  'simisear',
  'simipour',
  'excadrill',
  'audino',
  'conkeldurr',
  'whimsicott',
  'krookodile',
  'cofagrigus',
  'garbodor',
  'zoroark',
  'zoroark-hisui',
  'reuniclus',
  'vanilluxe',
  'emolga',
  'chandelure',
  'beartic',
  'stunfisk',
  'stunfisk-galar',
  'golurk',
  'hydreigon',
  'volcarona',
  'chesnaught',
  'delphox',
  // Champions' real legal Floette is the Eternal Flower form, not the ordinary
  // color-variant form - confirmed via Showdown's champions mod, see Leg 5/6
  // of docs/investigations/champions-showdown-mod-audit.md.
  'greninja',
  'diggersby',
  'talonflame',
  'vivillon',
  'floette-eternal',
  'florges',
  'pangoro',
  'furfrou',
  'meowstic-male',
  'meowstic-female',
  'aegislash',
  'aromatisse',
  'slurpuff',
  'clawitzer',
  'heliolisk',
  'tyrantrum',
  'aurorus',
  // @smogon/calc has no bare "Aegislash" entry - only its Blade/Shield stat-formes
  'aegislash-blade',
  'aegislash-shield',
  'sylveon',
  'hawlucha',
  'dedenne',
  'goodra',
  'goodra-hisui',
  'klefki',
  'trevenant',
  // PokeAPI has no bare "gourgeist" pokemon resource - only its 4 size varieties, which
  // (unlike Squawkabilly's cosmetic plumage below) have genuinely different stats, so all
  // 4 get their own slug rather than collapsing to one - same reasoning as Maushold above.
  'gourgeist-average',
  'gourgeist-small',
  'gourgeist-large',
  'gourgeist-super',
  'avalugg',
  'avalugg-hisui',
  'noivern',
  'decidueye',
  'decidueye-hisui',
  'incineroar',
  'primarina',
  'toucannon',
  'crabominable',
  // PokeAPI has no bare "lycanroc" pokemon resource either - only its 3 ability/version-locked
  // varieties, each with a distinct stat spread, so all 3 get their own slug (same reasoning
  // as Gourgeist just above).
  'lycanroc-midday',
  'lycanroc-midnight',
  'lycanroc-dusk',
  'toxapex',
  'mudsdale',
  'araquanid',
  'salazzle',
  'tsareena',
  'oranguru',
  'passimian',
  // PokeAPI has no bare "mimikyu" pokemon resource - only mimikyu-disguised/mimikyu-busted
  // (plus USUM-only totem variants never relevant here). Busted is a battle-only Disguise-
  // break transformation, not a team-building pick - same exclusion as Palafin-Hero below -
  // so only the default Disguised variety is listed. Found live 2026-09-12 auditing for this
  // same class of gap after Mimikyu turned up missing from the Battle Logger's opponent
  // picker - see services/pokeapi.ts's normalizeSpeciesForAPI, which already had this mapping
  // for the *import* path; this file's legality list never got the matching fix.
  'mimikyu-disguised',
  'drampa',
  'kommo-o',
  'corviknight',
  'flapple',
  'appletun',
  'sandaconda',
  'polteageist',
  'hatterene',
  'mr-rime',
  'runerigus',
  'alcremie',
  // PokeAPI has no bare "morpeko" pokemon resource - only morpeko-full-belly/morpeko-hangry.
  // Hangry is a battle-only Hunger Switch transformation, not a team-building pick - same
  // exclusion as Mimikyu-Busted/Palafin-Hero - so only the default Full Belly variety is listed.
  'morpeko-full-belly',
  'dragapult',
  'wyrdeer',
  'kleavor',
  'basculegion-male',
  'basculegion-female',
  'sneasler',
  'meowscarada',
  'skeledirge',
  'quaquaval',
  // PokeAPI has no bare "maushold" pokemon resource - only its maushold-family-of-four/
  // maushold-family-of-three varieties (useSpeciesRoster's picker surfaces exactly these
  // two slugs). Unlike Squawkabilly's purely cosmetic plumage colors, Family of Three has
  // a different stat spread than Family of Four (more Attack, less Defense/Sp. Def), so
  // both are listed as separate legal roster entries rather than collapsed to one slug -
  // same reasoning as indeedee-male/indeedee-female below.
  'maushold-family-of-four',
  'maushold-family-of-three',
  'garganacl',
  'armarouge',
  'ceruledge',
  'bellibolt',
  'scovillain',
  'espathra',
  'tinkaton',
  // PokeAPI has no bare "palafin" pokemon resource - only its palafin-zero/palafin-hero
  // varieties (Zero is the team-building form; Hero is a battle-only transformation,
  // deliberately excluded here the same way Mega forms are excluded from the roster).
  'palafin-zero',
  'orthworm',
  'glimmora',
  'farigiraf',
  'kingambit',
  'sinistcha',
  'archaludon',
  'hydrapple',
];

/** The 22 species Regulation M-B adds on top of everything in REG_MA_SPECIES */
export const REG_MB_ADDED_SPECIES: string[] = [
  'vileplume',
  'qwilfish',
  'sceptile',
  'blaziken',
  'swampert',
  'mawile',
  'metagross',
  'staraptor',
  'musharna',
  'scolipede',
  'scrafty',
  'eelektross',
  // PokeAPI has no bare "pyroar" pokemon resource - only "pyroar-male" (gender is a cosmetic
  // sprite difference here, not a separate resource the way Meowstic/Basculegion/Indeedee/
  // Oinkologne's genuine gender-divergent stats are - see utils/pokemonRules.ts's GENDER_DIVERGENT_BASE_SPECIES).
  'pyroar-male',
  'malamar',
  'barbaracle',
  'dragalge',
  'grimmsnarl',
  'falinks',
  'overqwil',
  'houndstone',
  'annihilape',
  'gholdengo',
];

/**
 * The species Regulation M-C adds on top of everything in REG_MB_ADDED_SPECIES -
 * the full "Newly Useable Pokémon" list, read live 2026-09-09 from Serebii's
 * now-published regulation page (same source/methodology as M-A/M-B above):
 * https://www.serebii.net/pokemonchampions/rankedbattle/regulationm-c.shtml
 * That page's own list also includes Mega Absol Z/Mega Garchomp Z/Mega
 * Lucario Z/Mega Salamence/Mega Golisopod/Mega Baxcalibur entries, but those
 * are NOT a roster addition here, same convention as every other Mega form -
 * their base species are the actual roster entries, and the Mega form itself
 * is item-driven (holding the matching Mega Stone), not a separate pick. See
 * config/megaEvolution.ts/config/megaAbilities.ts for that half of Reg M-C's
 * additions. Indeedee is split into indeedee-male/indeedee-female per
 * utils/pokemonRules.ts's GENDER_DIVERGENT_BASE_SPECIES convention (Serebii lists "Indeedee"
 * and "Indeedee (Female form)" as the 2 separate roster entries); Persian
 * and Toxtricity's 2 listed forms (Alolan; Low Key) get their own slugs
 * matching the Alolan/regional-form convention already used in REG_MA_SPECIES,
 * while Squawkabilly's 4 plumage colors are purely cosmetic (no stat/ability
 * difference) and so get a single slug, matching how Vivillon/Alcremie/
 * Morpeko's own cosmetic formes are handled above.
 */
export const REG_MC_ADDED_SPECIES: string[] = [
  'wigglytuff',
  'persian',
  'persian-alola',
  'farfetchd',
  'mr-mime',
  'swalot',
  'salamence',
  'gogoat',
  'golisopod',
  'rillaboom',
  'cinderace',
  'inteleon',
  'thievul',
  // PokeAPI has no bare "toxtricity" pokemon resource - only "toxtricity-amped" (the default
  // variety Serebii's plain "Toxtricity" row means) and "toxtricity-low-key" below, matching
  // the Alolan/regional-form convention this file already uses elsewhere.
  'toxtricity-amped',
  'toxtricity-low-key',
  'grapploct',
  'perrserker',
  'sirfetchd',
  'pincurchin',
  'indeedee-male',
  'indeedee-female',
  'pawmot',
  // PokeAPI also has no bare "squawkabilly" pokemon resource - only its 4 plumage-color
  // varieties (squawkabilly-{green,blue,yellow,white}-plumage). Unlike Gourgeist/Lycanroc
  // above, these really are purely cosmetic (matching this file's original intent, quoted in
  // the REG_MC_ADDED_SPECIES doc comment below), so rather than listing all 4 slugs here,
  // utils/pokemonRules.ts's canonicalizeCosmeticVariantSlug collapses any of them back to 'squawkabilly'
  // before the legality check runs.
  'squawkabilly',
  'mabosstiff',
  'baxcalibur',
];

/**
 * Reg M-D (2026-12-02 onward) additions on top of REG-MC, sourced in
 * docs/investigations/reg-m-d.md: the 3 species Serebii named pre-launch
 * (section 2) plus datamine batch 1's 20 (section 9), which Vanny confirmed
 * final on 2026-12-01. Greninja (Battle Bond) is a form, not a species, so it
 * sits in REG_MD_ADDED_FORMS below.
 */
export const REG_MD_ADDED_SPECIES: string[] = [
  'heatran',
  'dondozo',
  // No bare "tatsugiri" PokeAPI resource - curly is the default variety. Listed
  // individually rather than collapsed like Squawkabilly: the form decides which
  // stat Dondozo's Order Up raises (Atk/Def/Spe), so it isn't purely cosmetic.
  'tatsugiri-curly',
  'tatsugiri-droopy',
  'tatsugiri-stretchy',
  // Datamine batch 1. Every slug checked against PokeAPI's live /pokemon
  // resources on 2026-12-01; all are bare species, no form variants.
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
];

/**
 * Reg M-D's added forms of species already legal earlier: Greninja (Battle
 * Bond), per the launch-day game data diff (docs/investigations/reg-m-d.md
 * §10). PokeAPI's slug; SHOWDOWN_FORM_TO_POKEAPI_SLUG maps Showdown's
 * "Greninja-Bond" onto it. Ash-Greninja stays illegal: Champions has no Ash form.
 */
export const REG_MD_ADDED_FORMS: string[] = ['greninja-battle-bond'];

/**
 * Showdown form names (normalized slugs) whose PokeAPI resource is spelled
 * differently. One table for both lookups: services/pokeapi.ts fetches under
 * the mapped slug, and utils/pokemonRules.ts checks legality under it, so a
 * form added to only one of them would validate and fetch different slugs.
 */
export const SHOWDOWN_FORM_TO_POKEAPI_SLUG: Readonly<Record<string, string>> = {
  'greninja-bond': 'greninja-battle-bond',
  // Default forms Showdown and @smogon/calc name bare, which PokeAPI only
  // serves under the default variety's suffix (bare `/pokemon/<name>` 404s,
  // confirmed live for Mimikyu, Toxtricity and Tatsugiri). Missing here, the
  // bare name fetches nothing and fails every legality filter.
  aegislash: 'aegislash-shield',
  gourgeist: 'gourgeist-average',
  lycanroc: 'lycanroc-midday',
  maushold: 'maushold-family-of-four',
  mimikyu: 'mimikyu-disguised',
  morpeko: 'morpeko-full-belly',
  palafin: 'palafin-zero',
  pyroar: 'pyroar-male',
  toxtricity: 'toxtricity-amped',
  tatsugiri: 'tatsugiri-curly',
  // Showdown and @smogon/calc drop "-breed" from the Paldean Tauros breeds;
  // PokeAPI keeps it (bare `/pokemon/tauros-paldea-combat` 404s).
  'tauros-paldea-combat': 'tauros-paldea-combat-breed',
  'tauros-paldea-blaze': 'tauros-paldea-blaze-breed',
  'tauros-paldea-aqua': 'tauros-paldea-aqua-breed',
};
