# Calc Type Override & Form Fixes — Post Mortem

2026-12-03 (planned in `7d2c645`, closed after `f7dd45d`). 5 legs, all in one
day.

## What shipped

- **Aegislash roster duplicate:** bare `'aegislash'` dropped from
  `REG_MA_SPECIES`; the name still resolves to `aegislash-shield` through
  `SHOWDOWN_FORM_TO_POKEAPI_SLUG`, and `aegislashLegality.test.ts` keeps it
  and both formes legal in every regulation (`256bfaf`).
- **Meowstic calc Mega toggle:** `getOwnCalcMegaSlugs` derives
  `meowstic-m-mega`/`meowstic-f-mega` from `FEMALE_MEGA_SPECIES`, so each
  gender toggles only its own Mega (`f482fd0`).
- **CalcPokemonPanel split:** `CalcPokemonPanel.tsx` 532 → 299,
  `CalcPokemonPanelFields.tsx` 355 → 209, via three hooks
  (`useCalcPanelUsage`, `useCalcMegaToggle`, `useCalcPanelExport`) and three
  row components (`79203ff`).
- **Calc Type Override:** `CalcPokemonState.typeOverride` passed to
  @smogon/calc via `toCalcTypes`, cleared on a species change (`b423767`);
  a Type row with a two-slot picker, Typeless and reset, amber outline while
  changed (`bd4bea9`).

## What went well

- The Meowstic leg checked the obvious fix's consumers first: adding the
  gendered names to `CALC_MEGA_SLUG_ALIASES` would have rewritten
  `CURATED_MEGA_FORM_SLUGS`' `meowstic-mega`, which sprite prefetch and
  VGCPastes parsing depend on. It derived the names from
  `FEMALE_MEGA_SPECIES` instead.
- Leg 2 found @smogon/calc deep-merges `overrides.types` by index, so a
  single-type override would keep the old second type, and padded with
  `'???'` in one tested helper rather than leaving a subtle STAB bug.
- Planning ordered the split before both Type Override legs, so the feature
  landed in files already near the soft cap instead of a 532-line one.
- No leg grew past its item; Leg 3's manual check covered damage, STAB,
  Typeless, both badge themes and both reset paths in one pass.

## What didn't / friction points

- **The split left no headroom for the leg that followed.** The split
  stopped at 299 lines although Type Override Leg 3, two legs later in the
  same milestone, was planned to add the Type row through this panel. Leg 3's
  `speciesTypes` prop plumbing took it to 303, missing the done-when's "under
  300". Nobody re-ran `wc -l` on a file named in a done-when line before
  closing the legs that touched it. Accepted at close-out without a trim
  leg: 303 sits at the soft cap and the file still does one thing.

## Scope creep observed

- None. Five planned legs, five shipped, no unplanned splits. One split leg
  out of five.

## What changes for the next milestone

- When a split leg's file also appears in a later leg's file list in the same
  milestone, the split targets ~250 lines, not just under 300.
- Before closing a leg, re-run `wc -l` on any file it touched that a
  done-when line gives a line count for.
