# ChoiceBuds

A team manager, damage calculator and battle log for Pokémon Champions VGC,
built around the Showdown/Pokepaste teams you already have.

[![Deploy Web](https://github.com/vanwheels/ChoiceBuds/actions/workflows/deploy-web.yml/badge.svg)](https://github.com/vanwheels/ChoiceBuds/actions/workflows/deploy-web.yml)
[![Release](https://github.com/vanwheels/ChoiceBuds/actions/workflows/release.yml/badge.svg)](https://github.com/vanwheels/ChoiceBuds/actions/workflows/release.yml)
[![Latest release](https://img.shields.io/github/v/release/vanwheels/ChoiceBuds)](https://github.com/vanwheels/ChoiceBuds/releases/latest)

![Importing a team from Showdown text](docs/media/team-import.gif)

## Try it / Download

- **Web:** [choicebuds.vannyproductions.com](https://choicebuds.vannyproductions.com).
  No account needed; your teams stay in your browser. Sign in only if you
  want them synced across devices.
- **Desktop (Windows, macOS):** grab the installer from the
  [latest release](https://github.com/vanwheels/ChoiceBuds/releases/latest).
  The builds are unsigned, so Windows SmartScreen and macOS Gatekeeper will
  ask you to confirm the first launch. The desktop app updates itself.

## Features

- **Teams:** Paste Showdown text or a pokepast.es link to import a team, then
  edit it in place. Validate Team checks species, items and the Species Clause
  against the team's regulation, Reg M-A through Reg M-D.
- **Teams:** Browse real tournament teams from the VGCPastes catalog and
  import any of them in one click.
- **Teams:** Export a team as Showdown text, a new Pokepaste link, or a
  filled-in Play! Pokémon team list PDF.
- **Box:** Keep a library of saved Pokémon builds, search it with tag chips,
  and drop any build into a team.
- **Calc:** A damage calculator with Champions' balance changes, regulation-
  legal pickers ranked by ladder usage, and weather, terrain and Mega
  toggles.
- **Battle Log:** Record each battle's teams, the four each side brought,
  Mega Evolutions and the result.
- **Statistics:** Win rates by team and season, how often each team member is
  brought, and the opponents you face most.
- **Type Matchup and Speed Tiers:** See a team's type coverage, and where its
  Pokémon land on the speed tiers under Tailwind, Trick Room or a Choice
  Scarf.
- **Tourney:** The upcoming VGC tournament schedule, from Regionals to Worlds.
- **Profiles:** Share a public profile with open or closed teamsheets that
  others can import.
- **Mobile:** The web app works on phones, with swipeable team and Box cards.

## Screenshots

| | |
| --- | --- |
| ![Teams page](docs/media/teams.png) | ![Type Matchup page](docs/media/type-matchup.png) |
| A team's six Pokémon with their items, abilities, moves and stat spreads. | A team's offensive coverage and defensive weak points against every type. |
| ![Speed Tiers flipping under Trick Room](docs/media/speed-tiers-trick-room.gif) | ![Teams page on a phone](docs/media/teams-mobile.png) |
| Where each team member lands against every Pokémon legal in its regulation, and how the order flips under Trick Room. | The web app on a phone. |

## For developers

Requires Node 24.

```sh
npm install
npm run dev        # desktop app (Electron) with hot reload
npm run dev:web    # web build at http://localhost:5174
npm run test       # Vitest
npm run build      # type-check and production build
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for how the app is put together, and
[CHANGELOG.md](CHANGELOG.md) for what changed in each release.

## 🎨 Credits & Data Asset Pipelines

ChoiceBuds is built on top of incredible open-source datasets, asset pipelines, and community-driven tools. I want to extend our immense gratitude to the creators and maintainers of the following resources that make this VGC teambuilder possible:

### 📊 Data & Legality Engines
* **[PokeAPI Data Hub](https://pokeapi.co)** - The ultimate open-source RESTful API for Pokémon data. Powers our core species data hooks, ability descriptions, and move-set structures.
* **[@smogon/calc (damage-calc)](https://github.com/smogon/damage-calc)** - MIT-licensed damage calculation engine (published as the `@smogon/calc` npm package) powering our entire damage calculator's underlying math.
* **[Pokémon Showdown Repository](https://github.com/smogon/pokemon-showdown)** - The structural backbone for competitive text serialization formats (PokePaste) and move formatting standards. Its `data/mods/champions/` mod (read manually during development, never a live runtime call) is also our strongest source for Pokemon Champions' balance-patch specifics - ladder-verified simulator code rather than a summarized wiki page - used to hand-compile/cross-check `championsMoveOverrides.ts`, `championsAbilityOverrides.ts`, and `megaAbilities.ts`'s Champions-invented Mega abilities (e.g. Feraligatr/Meganium/Excadrill/Pyroar/Scovillain's Dragonize/Mega Sol/Piercing Drill/Fire Mane/Spicy Spray).
* **[Pokepast.es](https://pokepast.es)** - Fetched live (via its own `/<id>/json` endpoint, never scraped) when a user pastes a `pokepast.es` link into the team importer, to pull the paste's own team name, author, and Showdown-format text directly. Also used to publish a new paste (via its `/create` endpoint, proxied through a main-process IPC call) when a user clicks "Create Pokepaste Link" in the team/Pokemon export modal.
* **[Play! Pokémon Video Game Team List PDF](https://www.pokemon.com/us/play-pokemon/pokemon-events/play-pokemon-tournament-rules)** - The official tournament team-registration form, bundled as a static asset (`public/vg-team-list-template.pdf`) and auto-filled with a saved team's Pokémon plus the player's own profile via the Team Sheet PDF export (Teams page, per-team export button) - the document's own layout is untouched, values are overlaid on top of it.
* **[Serebii.net](https://serebii.net)** - Used two ways: (1) hotlinked directly for item sprites and Move Category badges (Physical/Special/Status) that PokeAPI doesn't cleanly provide, and (2) read manually as a reference during development to hand-compile our VGC-legal item list, Regulation M-A/M-B legality tables, Mega Stone mappings, and Pokemon Champions' balance-patch changes (updated move stats, retiered PP, changed abilities/status conditions), where no other source had the information.
* **[Bulbapedia](https://bulbapedia.bulbagarden.net)** - Read manually as a reference during development to cross-verify Pokemon Champions' balance-patch changes (move/ability/status-condition differences from mainline Scarlet/Violet) and identify per-species movepool additions Champions has made.
* **"Data Comparative Champions"** - A community-maintained spreadsheet by RoiDadadou, cross-referencing datamined values from Kaphotics and Anubis plus battle-mechanics research from DaWoblefet. Relayed to us directly by the user (never fetched live) to hand-verify move balance changes, PP retiering exceptions, and misc. mechanic differences from mainline.
* **[Pokemon Champions Battle Data](https://championsbattledata.com)** - A fan-made ranked-ladder usage stats site, fetched live via its own public `/api/*` JSON endpoints (never scraped) to power stat-inference: per-species move/item/ability/nature/EV-spread/teammate usage rankings straight from real Champions ranked play.
* **[VGCPastes](https://twitter.com/VGCPastes)** - A community-run, crowd-sourced repository of real tournament teams (most sourced from Twitter/Discord), bulk-fetched from its public Google Sheet via its own CSV export endpoint (never scraped) to power the Team Builder's sample-team catalog, filtered to rows with a confirmed real EV spread.

### 🖼️ Visual Assets & Sprites
* **[PokeAPI/sprites](https://github.com/PokeAPI/sprites)** - The actual hotlink source for every pixel-art Pokémon sprite in the app (normal and shiny). This repo's own README credits the Smogon community for permission to serve their modern (Gen 6+) sprite set through it.
* **[msikma / PokéSprite Repository](https://github.com/msikma/pokesprite)** - MIT-licensed. Powers our clean, compact Shiny star indicator badges and interactive gender symbols.
* **[Pokémon Showdown Sprite CDN](https://play.pokemonshowdown.com/sprites/)** - Hotlinked directly for the animated (GIF) Pokémon sprites shown when the Settings page's "Show Animated Sprites" toggle is on, chosen for its Gen 6+/Mega coverage over PokeAPI's own animated sprite field (falls back to the static PokeAPI/sprites image above for any species/form Showdown hasn't added a sprite for yet). Also hotlinked for its own small "misc" UI icons - the Mega Evolution and Shiny badges shown on a team card's Pokémon slots.


AI-assisted development; design, direction and verification by Vanny.

ChoiceBuds is a fan project and is not affiliated with Game Freak, Nintendo,
or The Pokémon Company.

## License

[MIT](LICENSE)
