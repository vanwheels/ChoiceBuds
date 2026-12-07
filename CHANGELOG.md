# Changelog

## Unreleased

### Added
- **Calc:** A Clear All button, a Field panel Reset and a Reset boosts button under each Pokémon's stats.
- **Calc:** A Flash Fire toggle on each side of the Field panel. The boost carries over after Mega Evolving, so Mega Houndoom and Mega Heatran keep it, and it stacks with Mega Houndoom's Solar Power.
- **Calc:** A Type row under each Pokémon's species for Soak, Protean, Color Change or Burn Up. Damage and STAB follow the new typing, an amber outline shows while it's changed, and picking a new species resets it.
- **Teams:** The Sample Team Catalog now has a Reg M-D tab, with sprites for every Pokémon its teams use, including all of Tatsugiri's forms and Megas.
- **Teams:** Real Sets now finds Reg M-D sets for each Tatsugiri form and Mega, and for Battle Bond Greninja.
- **Box:** A National Dex sort option next to Alphabetical and Custom order. Base forms come before their alternate forms, and favorites stay on top.

### Changed
- **Calc:** The Load from Team list now shows the calc's current regulation first, then the other regulations newest-first, alphabetical within each.
- **Settings:** The default regulation now moves to Reg M-D if it was set to the previous latest regulation. A deliberately chosen older regulation is kept.
- **General:** Most dialogs, Add Pokémon included, now close when you click outside them. Dialogs holding typed text stay open.

### Fixed
- **Calc:** Picking an item, ability, move or species now closes its hover tooltip right away.
- **Settings:** A default regulation of Reg M-A no longer resets on the next launch.
- **Calc:** Sirfetch'd now appears in the species picker in regulations that allow it.
- **Calc:** Tatsugiri's Mega toggle no longer offers the other forms' Megas or switches to Curly Form when turned off.
- **Calc:** Meowstic and female Meowstic now each get a Mega toggle for their own Mega.

## [0.19.2] - 2026-12-03

Fixes for Pokémon whose default form goes by its plain name, plus a tidier calc forme toggle.

### Fixed
- **Calc:** Lycanroc, Gourgeist, Toxtricity, Tatsugiri, Mimikyu, Morpeko, Maushold and Palafin now appear in the species picker in regulations that allow them.
- **Teams:** Validate Team no longer flags those Pokémon as illegal when imported under their plain names.
- **Calc:** Rotom, Paldean Tauros, Lycanroc, Greninja and similar Pokémon no longer show a forme toggle for forms chosen at team building.

## [0.19.1] - 2026-12-02

Reg M-D follow-up fixes: Species Clause across forms, regulation-legal calc forms, and move data corrections.

### Fixed
- **Teams:** Validate Team now flags two forms of the same Pokémon, such as Rotom-Wash and Rotom-Heat or Greninja and Greninja (Battle Bond), under the Species Clause.
- **Calc:** The forme toggle offers only forms legal in the selected regulation, so Greninja no longer shows Ash-Greninja, and shows Battle Bond only from Reg M-D.
- **Moves:** Move descriptions show their effect chance again, such as Rock Slide's 30% flinch chance.
- **Moves:** Moves that Champions Pokémon still learn, such as Slash, Milk Drink, Pyro Ball and Magma Storm, no longer go missing from some Pokémon's move lists.

## [0.19.0] - 2026-12-02

Reg M-D launch-day updates: Greninja (Battle Bond), the new Pokémon's exact Champions moves, and Season M-9.

### New
- **Teams:** Greninja (Battle Bond) is legal in Reg M-D. Import it as Greninja-Bond, and it can still Mega Evolve with Greninjite.

### Changed
- **Teams:** Reg M-D's new Pokémon now offer exactly their Champions moves. For example, Seviper no longer offers Poison Tail.
- **Teams:** Mega Tatsugiri's ability is now Special Order, its name in the released game.
- **Statistics:** Battles from December 2 onward are grouped under Season M-9 (Reg M-D).

## [0.18.0] - 2026-12-01

A Reg M-D pre-release: the rest of the regulation's roster, Mega Latias and Mega Latios, and regulation-aware item legality.

### New
- **Teams:** Reg M-D adds 20 more Pokémon: Grumpig, Flygon, Zangoose, Seviper, Kecleon, Regirock, Regice, Registeel, Latias, Latios, Porygon-Z, Regigigas, Cryogonal, Cobalion, Terrakion, Virizion, Regieleki, Regidrago, Grafaiai and Flamigo.
- **Teams:** Mega Latias and Mega Latios are in. Latiasite and Latiosite are holdable, and the Mega toggle shows Levitate.
- **Teams:** Reg M-D teams can hold Choice Band, Choice Specs, Assault Vest, Weakness Policy, Toxic Orb, Flame Orb, Adrenaline Orb and Mirror Herb.

### Changed
- **Teams:** The item picker only lists items the team's regulation allows. The Box lists the latest regulation's items.
- **Calc:** The item picker follows the selected regulation.
- **Teams:** Reg M-D's new Pokémon now offer their Scarlet/Violet and Legends Z-A moves until Champions data for them is out, signature moves like Magma Storm included.
- **Teams:** Validate Team now flags items the team's regulation doesn't allow yet, such as Rocky Helmet on a Reg M-B team, or items that aren't in Champions at all.

### Fixed
- **Teams:** Validate Team no longer flags a Pyroar imported from Showdown as illegal.

## [0.17.0] - 2026-11-25

Reg M-D arrives with its new Pokémon, Megas and the December 2 balance changes. Teams on earlier regulations keep their old values.

### New
- **Teams:** Reg M-D is now a selectable regulation, with its own badge color and filters on Teams and profiles.
- **Teams:** Reg M-D adds Heatran, Dondozo and all three Tatsugiri forms. A plain "Tatsugiri" in an import is read as Curly.
- **Teams:** Mega Heatran and Mega Tatsugiri are in. Heatranite and Tatsugirinite are holdable, and the Mega toggle shows Water Compaction and Premium Grade.
- **Teams:** Reg M-D teams can pick the December 2 movepool additions: Psych Up for 17 Pokémon including every Rotom form, Slack Off for Emboar, Roost for Beedrill and Hydreigon, Tailwind for Emolga, Wonder Room for Umbreon, and Play Rough for all seven Eeveelutions.
- **Import:** Pokepaste imports that name Reg M-D in their notes now set the regulation automatically.
- **Battle Stats:** Ranked seasons M-7 and M-8 are now recognized.

### Changed
- **Moves:** On Reg M-D, Screech, Metal Sound, Steel Wing and Frost Breath have 100% accuracy. Rock Slide is 95% with a 20% flinch chance.
- **Abilities:** On Reg M-D, Flash Fire's boost now lasts through Mega Evolution, and Stalwart's moves hit through substitutes.
