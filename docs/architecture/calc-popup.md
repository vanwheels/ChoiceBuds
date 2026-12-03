# Calc popup

Deep-dive split out of `ARCHITECTURE.md`; the summary there links here.

`CalcPage.tsx` renders the damage calculator: `CalcMovesRow` (each side's
sprite and `CalcMoveGrid`) above a shared `CalcResultPanel`, then a 3-column
row (`CalcPokemonPanel` | `CalcFieldPanel` | `CalcPokemonPanel`), with
`CalcRegulationButtons` portalled into the host's header. `useDamageCalc.ts`
wraps `@smogon/calc`: both Pokémon, the field and their setters live in
`useCalcState.ts`, picker option lists in `useCalcOptions.ts`, each side's
derived stats in `useCalcSideStats.ts`, and `useDamageCalc.ts` composes them
and derives results and selection; `CalcPage.tsx` instantiates
it (not `App.tsx`) so the engine stays behind the lazy-loaded tab boundary.
The pure engine is `utils/damageCalcEngine.ts` (`computeSideResults`), with
`damageCalcState.ts` (building `@smogon/calc` Pokémon/Field),
`damageCalcEntries.ts` (result entries) and `damageCalcStats.ts` (stat
derivation) behind it; the engine re-exports their public API.

- **Pokémon panel**: `CalcPokemonPanel.tsx` renders `CalcPanelHeader` and
  the fields; usage ranking and auto-fill live in `useCalcPanelUsage`, the
  Mega ability restore in `useCalcMegaToggle`, Copy Text/Save to Box in
  `useCalcPanelExport`. `CalcPokemonPanelFields.tsx` stacks
  `CalcSpeciesRow`, `CalcTypeOverride` and `CalcItemAbilityRow` above the
  stat rows.

- **Battle Log write-back**: `useOpponentEntryLink.ts` holds which opponent
  entry Pokémon 2 was loaded from and reports only the moves/ability/item
  that changed off a per-slot baseline, since the Battle Log unions reported
  moves into the entry. The link clears when the session updater changes or
  Pokémon 2 is loaded from another source.

- **Result selection**: `useDamageCalc.ts`'s `effectiveSelectedResult` is
  `selectedResult ?? ` a memoized default — once both Pokémon have a species
  and a resolvable speed, the faster side's highest-average-damage move
  (skipping error/empty entries). Both `CalcMoveGrid`s' `selectedIndex` and
  `CalcResultPanel`'s `entry` read from it, so the likely matchup shows with
  no manual click, but a real click on a move row still pins that instead.
- **Sprites**: Calc's `state.species` is typed/selected against
  `@smogon/calc`'s own bundled species list, which carries no national dex
  id the way a saved Team/Box entry's `pokedexNumber` does. `utils/
  calcSpriteResolve.ts`'s `resolveCalcPokemonSpriteUrl` resolves one on the
  fly, reusing `vgcPasteRowDisplay.ts`'s tiered roster lookup (direct match,
  then `normalizeSpeciesForAPI`'s slug fallback) plus `useMegaSprite.ts`'s
  cache for Mega formes, rather than duplicating that lookup.
  `CalcSpeciesRow.tsx` renders the resolved species sprite and
  `CalcItemAbilityRow.tsx` an item sprite (reusing `ItemSpriteBox.tsx`'s PokeAPI → Serebii → emoji
  fallback chain). `speciesRosterState` is threaded down from `App.tsx`/
  `AppWeb.tsx` for this; `CalcPage.tsx` also calls `useMegaSpritePrefetch()`
  so Mega sprites resolve too. `CalcSideSprite.tsx` cross-fades the static
  sprite into the Showdown GIF (rendered at 1.2x native size) to avoid a
  visible swap; the Pokémon panel root is `flex-1` so both sides and their
  Box panels align.
- **Sprite-box highlight**: `CalcTeamTray.tsx`/`CalcOpponentTray.tsx`
  highlight the loaded Pokémon's sprite box by comparing each tray entry's
  species against the active panel's own `state.species` (the same
  convention `FormeToggle.tsx` uses), not a separate click-selection state —
  so drag-drop loads, manual species edits, and Mega-toggling all update the
  highlight for free.
- **Box loading**: each side has its own `CalcBoxPanel.tsx` listing the same
  `useSavedPokemon` entries the Box tab shows (there is no separate Calc
  "saved sets" store); a click loads that entry into its own side only. A
  panel's "Save to Box" writes through `addSavedPokemonBatch`.
- **Auto weather/terrain**: a species or ability change sets the field via
  the pure `utils/calcAutoField.ts` from `config/fieldSettingAbilities.ts`
  (Doubles: slower setter wins, tie/Singles: the side that just changed;
  Megas resolve through their granted ability). It is a one-shot write, so a
  manual chip click overrides it until the next species/ability change.
- **Current HP**: `curHp` state (null = full) is a synced flat/% input pair
  feeding `@smogon/calc`; KO text uses current HP while damage % stays of max.
- **Pickers and dropdowns**: `useCalcLegalOptions` lists a species' legal
  abilities/moves first (Champions overrides respected) with the rest under
  "All" once the user searches. Item/ability/move hovers reuse the team
  builder's `Tooltip`/`TooltipContent`. Nature and Status use `CalcDropdown`
  (Nature reuses `NaturePickerPanel`). The item picker lists only
  `VGC_ITEMS` (the full `@smogon/calc` list is kept as `allItemOptions` for
  the "All" section) with `maxResults={Infinity}`. `CalcAutocomplete` tracks
  an `edited` flag: an unedited open (select-all on focus) lists every
  option instead of filtering by the current value.
- **Dynamic move type**: each result entry carries `moveType` read from
  `result.move` (calculate clones the move), so move rows tint by the type
  actually used (Weather Ball, -ate abilities); the static type is the
  fallback before a calc exists.
- **Forme toggle**: the toggle offers only in-battle state changes. Stat
  formes come from the curated `config/inBattleFormes.ts` (e.g. Aegislash's
  stances), Megas from the Mega tables; a form picked at team building
  (Rotom appliances, Tauros-Paldea breeds, Lycanroc, Tatsugiri) is its own
  species search, never a toggle. Why: an exclusion rule over
  `@smogon/calc`'s dex siblings kept letting team-building forms in.
  `getFormeFamily` also takes a legality predicate; `useCalcSideStats.ts`
  passes the selected regulation's, and the current species is always
  kept, so a pick survives a regulation switch. A forme's Mega list is
  only the Megas it owns (`getOwnCalcMegaSlugs`) and turning Mega off
  reverts to `megaBase`, because `@smogon/calc` files every Tatsugiri Mega
  under one root. Meowstic's gendered calc Mega names (`meowstic-m-mega`,
  `meowstic-f-mega`) are derived from `FEMALE_MEGA_SPECIES`, not
  `CALC_MEGA_SLUG_ALIASES`, which sprite prefetch and VGCPastes parsing
  read.
- **Load from Team**: `utils/teamSort.ts`'s `sortTeamsForCalc` groups teams
  by regulation (the calc's current one first, then newest-first),
  alphabetical within each group.
- **Species names**: legality and PokeAPI fetching both resolve a Showdown
  name through `SHOWDOWN_FORM_TO_POKEAPI_SLUG` (`config/regulationRosters.ts`),
  so a bare default-form name ("Lycanroc") maps to the roster's suffixed
  slug (`.claude/rules/name-translation-tables.md`).
- **Patched `@smogon/calc`**: the package is pinned to an exact version and
  patched via `patch-package` (`patches/`, applied on `postinstall`). The
  patch adds an `isFlashFire` Side flag giving Fire moves a 1.5× attack
  modifier, because the calc applies only one attacker ability modifier and
  an activated Flash Fire boost outlives Mega Evolution and stacks with Solar
  Power. Bumping the package means regenerating the patch.
- **Resets**: `useCalcState.ts` owns `clearAll`, `resetField` and the
  per-Pokémon boost resets, each touching only its own section; all keep
  the game type, a format choice like the regulation. `CalcPage`'s Clear
  All unlinks the Battle Log opponent entry before clearing, so the blanked
  Pokémon 2 isn't written back into it.
- **Type override**: `CalcPokemonState.typeOverride` (null = species
  typing, `['???']` = Typeless) drives STAB and effectiveness via
  `buildPokemon`'s `overrides.types`. `toCalcTypes` pads a single type with
  `'???'` because the calc deep-merges overrides by array index, which would
  keep the old second type. A species change in `useCalcState` clears it
  (Mega Evolution and forme changes replace the typing in-game);
  `useCalcSideStats` exposes the species' own typing to the Type row
  (`CalcTypeOverride.tsx`, under the Species row), whose pick rules live in
  `utils/calcTypeOverride.ts`; picking the species' own typing back stores
  null rather than a no-op override.
