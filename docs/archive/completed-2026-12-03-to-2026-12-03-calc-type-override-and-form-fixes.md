# Completed: Calc Type Override & Form Fixes (2026-12-03)

Archived from `COMPLETED.md` at the milestone's close. See
[the post mortem](../postmortems/calc-type-override-and-form-fixes.md).

## [Calc Type Override] — Leg 3 (2026-12-03)

Added a Type row under each calc panel's Species row (`CalcTypeOverride.tsx`, pick rules in
`utils/calcTypeOverride.ts`). Manually verified: a Soaked Charizard takes Earthquake, a Water typing
drops Flamethrower's STAB, Typeless, the amber outline on light and dark badges, and the reset on a
species change and via the button. See commit bd4bea95118f52def1dd1e3e632dc1a1fcf2fd41.

## [Calc Type Override] — Leg 2 (2026-12-03)

Added `CalcPokemonState.typeOverride`, passed to @smogon/calc through `toCalcTypes` (which pads a
single type with `'???'`), cleared by a species change, plus each side's species typing from
`useCalcSideStats`. New engine and state tests cover the scope doc's rules. See commit
b4237671427d7d200ef16002c3e395d49a7a2410.

## [CalcPokemonPanel Split] — Leg 1 (2026-12-03)

Split `CalcPokemonPanel.tsx` (532 → 299) and `CalcPokemonPanelFields.tsx` (355 → 209): usage,
Mega-ability restore and copy/save logic moved into three tested hooks, and the header, species and
item/ability rows became their own components. User verified auto-fill and usage badges, the Mega
ability restore, Copy Text/Save to Box, the gender toggle and team-tray/drag loads unchanged in the
web app. See commit 79203ff781440e68f814236e638f2862812dfa59.

## [Meowstic Calc Mega Toggle] — Leg 1 (2026-12-03)

`getOwnCalcMegaSlugs` now derives @smogon/calc's gendered Mega names (`meowstic-m-mega`,
`meowstic-f-mega`) from `FEMALE_MEGA_SPECIES`, so each Meowstic gender gets a Calc Mega toggle for
only its own Mega; a calcFormes test covers both sides of the toggle. See commit
f482fd0e1261df341cd86085df646d279420d6f4.

## [Aegislash Roster Duplicate] — Leg 1 (2026-12-03)

Dropped the bare `'aegislash'` row from `REG_MA_SPECIES`; the bare name still resolves to
`aegislash-shield` through `SHOWDOWN_FORM_TO_POKEAPI_SLUG`, and `aegislashLegality.test.ts` keeps it
and both formes legal in every regulation. See commit 256bfaf0cb3eb1272d1a47dd8d19d853e16bcf15.
