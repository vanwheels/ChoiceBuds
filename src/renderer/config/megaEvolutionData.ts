/**
 * Mega Stone -> Species mapping for the sprite swap feature: a Pokémon
 * shows its Mega sprite only if it can Mega Evolve AND is holding its own
 * specific stone (not just any Mega Stone).
 *
 * DATA SOURCE: verified live via WebFetch against Serebii's Pokémon
 * Champions items page (https://www.serebii.net/pokemonchampions/items.shtml),
 * which lists each Mega Stone alongside the exact species it belongs to -
 * not guessed from name-shape conventions. Charizard and Raichu are the only
 * two species with split X/Y stones or forms.
 *
 * `suffix` matches the PokeAPI resource name convention (`{species}-{suffix}`,
 * e.g. "gengar-mega", "charizard-mega-x") used to look up the real sprite at
 * render time - see hooks/useMegaSprite.ts. Species newly introduced to
 * Mega Evolution by Pokémon Champions (a 2026 release, after this app's
 * knowledge cutoff) mostly have no PokeAPI resource yet; useMegaSprite
 * handles that as a plain fetch miss and falls back to the normal sprite
 * rather than this file asserting which ones currently resolve.
 *
 * Reg M-C addition (pre-release, see TODO.md's Regulation M-C Prep entry -
 * no Serebii page for it yet, so these 6 entries are sourced from
 * @smogon/calc 0.11.0's bundled `ZA_MEGA_STONES` table instead, re-verify
 * once Serebii's own Reg M-C items page ships): 3 brand-new Mega-capable
 * species (Baxcalibur, Golisopod, Salamence - `suffix: 'mega'` same as any
 * other single-form Mega), plus a genuinely new *third* Mega form ("Mega Z",
 * `suffix: 'mega-z'`) for 3 species that already have an ordinary Mega -
 * Absol, Garchomp, Lucario. This is what utils/calcFormes.ts's comment used
 * to call a "spurious" @smogon/calc entry (confirmed live 2026-08-31, before
 * Reg M-C was announced) - it's real now, just gated behind its own stone
 * like any other Mega form.
 */
export const MEGA_STONE_TO_SPECIES: Record<string, { species: string; suffix: string }> = {
  abomasite: { species: 'abomasnow', suffix: 'mega' },
  absolite: { species: 'absol', suffix: 'mega' },
  // Reg M-C's second Mega form for the same 3 species (Absol/Garchomp/
  // Lucario) - see the file header's "Mega Z" note.
  'absolite z': { species: 'absol', suffix: 'mega-z' },
  aerodactylite: { species: 'aerodactyl', suffix: 'mega' },
  aggronite: { species: 'aggron', suffix: 'mega' },
  alakazite: { species: 'alakazam', suffix: 'mega' },
  altarianite: { species: 'altaria', suffix: 'mega' },
  ampharosite: { species: 'ampharos', suffix: 'mega' },
  audinite: { species: 'audino', suffix: 'mega' },
  banettite: { species: 'banette', suffix: 'mega' },
  barbaracite: { species: 'barbaracle', suffix: 'mega' },
  baxcalibrite: { species: 'baxcalibur', suffix: 'mega' },
  beedrillite: { species: 'beedrill', suffix: 'mega' },
  blastoisinite: { species: 'blastoise', suffix: 'mega' },
  blazikenite: { species: 'blaziken', suffix: 'mega' },
  cameruptite: { species: 'camerupt', suffix: 'mega' },
  chandelurite: { species: 'chandelure', suffix: 'mega' },
  'charizardite x': { species: 'charizard', suffix: 'mega-x' },
  'charizardite y': { species: 'charizard', suffix: 'mega-y' },
  chesnaughtite: { species: 'chesnaught', suffix: 'mega' },
  chimechite: { species: 'chimecho', suffix: 'mega' },
  clefablite: { species: 'clefable', suffix: 'mega' },
  crabominite: { species: 'crabominable', suffix: 'mega' },
  delphoxite: { species: 'delphox', suffix: 'mega' },
  dragalgite: { species: 'dragalge', suffix: 'mega' },
  dragoninite: { species: 'dragonite', suffix: 'mega' },
  drampanite: { species: 'drampa', suffix: 'mega' },
  eelektrossite: { species: 'eelektross', suffix: 'mega' },
  emboarite: { species: 'emboar', suffix: 'mega' },
  excadrite: { species: 'excadrill', suffix: 'mega' },
  falinksite: { species: 'falinks', suffix: 'mega' },
  feraligite: { species: 'feraligatr', suffix: 'mega' },
  // Champions' real legal Floette is the Eternal Flower form, not the
  // ordinary color-variant form - see utils/pokemonRules.ts's REG_MA_SPECIES.
  floettite: { species: 'floette-eternal', suffix: 'mega' },
  froslassite: { species: 'froslass', suffix: 'mega' },
  galladite: { species: 'gallade', suffix: 'mega' },
  garchompite: { species: 'garchomp', suffix: 'mega' },
  'garchompite z': { species: 'garchomp', suffix: 'mega-z' },
  gardevoirite: { species: 'gardevoir', suffix: 'mega' },
  gengarite: { species: 'gengar', suffix: 'mega' },
  glalitite: { species: 'glalie', suffix: 'mega' },
  glimmoranite: { species: 'glimmora', suffix: 'mega' },
  golisopite: { species: 'golisopod', suffix: 'mega' },
  golurkite: { species: 'golurk', suffix: 'mega' },
  greninjite: { species: 'greninja', suffix: 'mega' },
  gyaradosite: { species: 'gyarados', suffix: 'mega' },
  hawluchanite: { species: 'hawlucha', suffix: 'mega' },
  heracronite: { species: 'heracross', suffix: 'mega' },
  houndoominite: { species: 'houndoom', suffix: 'mega' },
  kangaskhanite: { species: 'kangaskhan', suffix: 'mega' },
  lopunnite: { species: 'lopunny', suffix: 'mega' },
  lucarionite: { species: 'lucario', suffix: 'mega' },
  'lucarionite z': { species: 'lucario', suffix: 'mega-z' },
  malamarite: { species: 'malamar', suffix: 'mega' },
  manectite: { species: 'manectric', suffix: 'mega' },
  mawilite: { species: 'mawile', suffix: 'mega' },
  medichamite: { species: 'medicham', suffix: 'mega' },
  meganiumite: { species: 'meganium', suffix: 'mega' },
  meowsticite: { species: 'meowstic', suffix: 'mega' },
  metagrossite: { species: 'metagross', suffix: 'mega' },
  pidgeotite: { species: 'pidgeot', suffix: 'mega' },
  pinsirite: { species: 'pinsir', suffix: 'mega' },
  pyroarite: { species: 'pyroar', suffix: 'mega' },
  'raichunite x': { species: 'raichu', suffix: 'mega-x' },
  'raichunite y': { species: 'raichu', suffix: 'mega-y' },
  sablenite: { species: 'sableye', suffix: 'mega' },
  salamencite: { species: 'salamence', suffix: 'mega' },
  sceptilite: { species: 'sceptile', suffix: 'mega' },
  scizorite: { species: 'scizor', suffix: 'mega' },
  scolipite: { species: 'scolipede', suffix: 'mega' },
  scovillainite: { species: 'scovillain', suffix: 'mega' },
  scraftinite: { species: 'scrafty', suffix: 'mega' },
  sharpedonite: { species: 'sharpedo', suffix: 'mega' },
  skarmorite: { species: 'skarmory', suffix: 'mega' },
  slowbronite: { species: 'slowbro', suffix: 'mega' },
  staraptite: { species: 'staraptor', suffix: 'mega' },
  starminite: { species: 'starmie', suffix: 'mega' },
  steelixite: { species: 'steelix', suffix: 'mega' },
  swampertite: { species: 'swampert', suffix: 'mega' },
  tyranitarite: { species: 'tyranitar', suffix: 'mega' },
  venusaurite: { species: 'venusaur', suffix: 'mega' },
  victreebelite: { species: 'victreebel', suffix: 'mega' },
  // Reg M-D, pre-launch. Stone spelling from Showdown/@smogon/calc until
  // Serebii's items page lists it (docs/investigations/reg-m-d.md).
  heatranite: { species: 'heatran', suffix: 'mega' },
  // Datamine batch 1 (reg-m-d.md section 9). Spellings are mainline's until
  // Serebii's items page confirms them.
  latiasite: { species: 'latias', suffix: 'mega' },
  latiosite: { species: 'latios', suffix: 'mega' },
};

/**
 * Stones that Mega Evolve more than one base form, each into its own Mega.
 * Kept out of MEGA_STONE_TO_SPECIES because that table's one-stone-one-
 * species shape can't hold them. Tatsugiri's three forms stay separate
 * legality slugs (utils/pokemonRules.ts), so each needs its own `-mega`
 * slug: `tatsugiri-curly-mega` etc., matching both PokeAPI and @smogon/calc.
 */
const MULTI_FORM_MEGA_STONES: Record<string, { species: string; suffix: string }[]> = {
  tatsugirinite: [
    { species: 'tatsugiri-curly', suffix: 'mega' },
    { species: 'tatsugiri-droopy', suffix: 'mega' },
    { species: 'tatsugiri-stretchy', suffix: 'mega' },
  ],
};

/** One (stone, base species) pair and the Mega form it produces. */
export interface MegaForm {
  item: string;
  species: string;
  suffix: string;
}

/**
 * Every Mega form, one row per (stone, base species) pair. Iterate this,
 * not MEGA_STONE_TO_SPECIES, to see every Mega: Tatsugirinite only appears
 * here.
 */
export const MEGA_FORMS: readonly MegaForm[] = [
  ...Object.entries(MEGA_STONE_TO_SPECIES).map(([item, entry]) => ({ item, ...entry })),
  ...Object.entries(MULTI_FORM_MEGA_STONES).flatMap(([item, entries]) =>
    entries.map((entry) => ({ item, ...entry })),
  ),
];
