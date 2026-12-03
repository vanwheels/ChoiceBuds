# Completed: Reg M-D Live & Calc QoL (2026-12-03)

Archived from `COMPLETED.md` at the milestone's close. See
[the post mortem](../postmortems/reg-m-d-live-and-calc-qol.md).

## [Calc Type Override] — Leg 1 (2026-12-03)

Scoping only: a per-Pokémon `typeOverride` on the calc state, padded with `'???'` for single types
so `@smogon/calc`'s deep merge doesn't keep the old second type, with Legs 2 (state/engine) and 3
(UI) filed in TODO.md. See commit 67de55630446050998c9ff1173a5c7611fbe0368.

## [Calc Load From Team Sort] — Leg 1 (2026-12-03)

The calc's Load from Team list is now grouped by regulation (current first, the rest newest-first)
and alphabetical within each group, via `utils/teamSort.ts`'s `sortTeamsForCalc`. See commit
804841a6facef4a624b8739d767cb6230ff6a2ba.

## [Calc Item Tooltip Dismiss] — Leg 1 (2026-12-03)

Picking an option in a calc autocomplete now clears its hover tooltip, since the picked row unmounts
before its mouseleave can fire. User checked the item tooltip closes right after a pick. See commit
71d2394127dcec46e236c417ab57f76a63d35236.

## [CalcPage Split] — Leg 1 (2026-12-03)

Split `CalcPage.tsx` from 382 to 248 lines: the Battle Log write-back link into `useOpponentEntryLink`
(with rule-based tests), the sprite/move-grid row into `CalcMovesRow`, and the regulation switcher into
`CalcRegulationButtons`. User checked regulation switching, move selection, opponent-tray write-back of
only the edited move, and no write-back after a Box load. See commit
e4a6ae7181bd3a877e12ec4d646e7e1d3d853663.

## [Calc Resets and Flash Fire] — Leg 2 (2026-12-03)

Wired a Clear All button (unlinks the Battle Log opponent first), a Field panel Reset, per-Pokémon Reset
boosts and a per-side Flash Fire toggle. User checked the toggle boosting Mega Houndoom's Flamethrower
~1.5× and stacking with Sun, and that each reset cleared only its own section. See commit
9f4735df61565cd59a285b6a7ebd3b516f8d2fc6.

## [Calc Resets and Flash Fire] — Leg 1 (2026-12-03)

Added `clearAll`, `resetField` and per-Pokémon boost resets to `useCalcState` (each touches only its own
section, game type kept) and an `isFlashFire` side flag honored by a pinned, patch-package-patched
`@smogon/calc` that boosts Fire moves 1.5× for a Mega without Flash Fire. See commit
a75de0cbfec13ffe0d4a95e295a01bec2fdd2aed.

## [Damage Calc Engine Split] — Leg 1 (2026-12-03)

Split `utils/damageCalcEngine.ts` (647 lines) into `damageCalcState.ts`, `damageCalcEntries.ts` and
`damageCalcStats.ts`, leaving `computeSideResults` plus re-exports of the old public API in the engine
(256 lines), with no behavior change; `/leg-review` passed. See commit
1f1014fee3501f4de97a64e7d2d0d8390e8656fa.

## [useDamageCalc Split] — Leg 1 (2026-12-03)

Moved the calc's Pokémon/field state, setters and auto weather/terrain write into `useCalcState.ts`
(`useDamageCalc.ts` 282 → 212 lines) and split the 581-line test file into state, options, stats and
results files with all 41 tests unchanged; `/leg-review` found only stale comments, fixed in the
close-out commit. See commit 8e3637d08e1c734d0ca3b49ed0ecb0d498ca2a7b.

## [Tauros-Paldea Slug Table] — Leg 1 (2026-12-03)

Moved the "-breed"-less Paldean Tauros names out of `pokeapi.ts`'s private `formMappings` (and its
no-op identity entries) into `SHOWDOWN_FORM_TO_POKEAPI_SLUG`, and dropped the duplicate roster rows;
the same pattern on bare `aegislash` was filed as its own TODO item. See commit
7b4fa26f8de37ec1ffe595548db7e8403cac3b71.

## [Tatsugiri Mega Form Binding] — Leg 1 (2026-12-03)

The stone tables already bound each form correctly; the leak was the Calc/Speed Tiers Mega
toggle, which offered every Tatsugiri form all three Megas and reverted to Curly. It now keeps
only the forme's own Megas and reverts to that forme; the sibling check filed Meowstic's missing
toggle as its own TODO item. See commit 3cd8d9faeae4dc46c6fd0720da7c308ec8313bcb.

## [Mega Evolution Table Split] — Leg 1 (2026-12-03)

Moved the Mega stone tables out of `config/megaEvolution.ts` (405 lines, now 254) into
`config/megaEvolutionData.ts`, re-exported so existing imports resolve unchanged; reviewed via
`/leg-review`. See commit cb1daa3a8e740191da16a8095b1d5ef8a77585cb.

## [Reg M-D Default Format] — Leg 1 (2026-12-03)

New installs already defaulted to M-D. The leg added `defaultRegulationLatestSeen` so existing
installs still saved on the old default move to M-D, while a deliberately chosen older
regulation (now including M-A) is kept. Vanny checked that Settings, the Import Team modal and
the calc open on M-D, and that an M-A pick survives a restart. See commit 3d2fab7d8d438fc6896cc4a640097e1299148de1.
