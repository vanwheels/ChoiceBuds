# Reg M-D Live & Calc QoL — Post Mortem

2026-12-03 (planned in `62b4ecf`, closed after `ab832b4`). 12 legs, all in
one day.

## What shipped

- **Reg M-D default:** `defaultRegulationLatestSeen` moves installs still on
  the old default (M-C) to M-D while keeping a deliberate older pick
  (`3d2fab7`).
- **Form fixes:** each Tatsugiri form's calc Mega toggle offers only its own
  Mega and reverts to its own form (`3cd8d9f`); Paldean Tauros breeds go
  through `SHOWDOWN_FORM_TO_POKEAPI_SLUG` instead of `pokeapi.ts`'s private
  map (`7b4fa26`).
- **Calc QoL:** Clear All, Field Reset and per-Pokémon boost resets
  (`a75de0c`, `9f4735d`); a per-side Flash Fire toggle that survives Mega
  Evolution and stacks with Solar Power, via a pinned, `patch-package`-patched
  `@smogon/calc` 0.11.0; the picker tooltip closes on pick (`71d2394`); Load
  from Team grouped by regulation (`804841a`).
- **Calc Type Override** scoped with Legs 2-3 filed (`67de556`).
- **Four split legs:** `megaEvolution.ts` 405 → 254 (`cb1daa3`),
  `useDamageCalc.ts` 282 → 212 plus a 581-line test file in four
  (`8e3637d`), `damageCalcEngine.ts` 647 → 256 (`1f1014f`), `CalcPage.tsx`
  382 → 248 (`e4a6ae7`).
- **Reg M-D Sample Teams** Blocked: the VGCPastes sheet has no M-D tab yet
  (`ff5c348`), moved to Unscheduled per the done-when (`ab832b4`).

## What went well

- Planning ran `wc -l` on the files each leg added to and filed three split
  legs up front, so every feature leg landed in files under the soft cap.
- The done-when anticipated the external block ("or that item is Blocked on
  the sheet"), so the milestone closed without waiting on VGCPastes.
- Tatsugiri's TODO item blamed the stone tables; the leg checked them first,
  found them correct, and fixed the real leak in `getFormeFamily`'s Mega list
  instead of "fixing" correct data.
- Sibling checks filed new gaps rather than absorbing them: Meowstic's missing
  Mega toggle and bare `aegislash`'s duplicate roster row are TODO items.
- The `patch-package` approach was decided in the TODO item before the leg
  started (`f3bfb58`), with a version pin and `.gitattributes` LF rule so the
  patch can't silently drop on Windows or a version bump.

## What didn't / friction points

- **The engine split was missed at planning.** `damageCalcEngine.ts` was
  already 647 lines, past the 500-line hard cap, but wasn't in the Flash Fire
  leg's planned file list: only once the leg settled on the `isFlashFire` side
  flag did it touch the engine, and the split went in mid-milestone
  (`f3bfb58`). The planning `wc -l` check covers only files known at planning.
- **Six other source files sit past the hard cap with no split filed:**
  `RecordMatchForm.tsx` 696, `BoxPage.tsx` 540, `CalcPokemonPanel.tsx` 532
  (filed), `AddPokemonStatTable.tsx` 527, `EditOverlays.tsx` 515,
  `SpeedTiersPage.tsx` 513. Nothing checks for them until a leg happens to
  add to one.
- **Splits left stale comments twice.** `/leg-review` caught comments still
  pointing at moved code after `useDamageCalc` (`48585f9`) and `CalcPage`
  (`ec979f9`, two comments). The review worked, but a grep for each moved
  symbol before committing would have caught them first.

## Scope creep observed

- 4 of 12 legs were splits, one of them unplanned. That's within the
  planning rule, but it means the milestone was a third maintenance.
- The Sirfetch'd species-picker fix (`a07b9d7`) landed just before planning
  and rides in this milestone's Unreleased changelog. That's fine but not
  part of the plan.
- No feature leg grew past its item; Type Override stayed scoping-only.

## What changes for the next milestone

- Re-run `wc -l` whenever a leg's approach settles on files its plan didn't
  list, before the first edit to them.
- At milestone planning, list `src` files over 500 lines (excluding data and
  `_archived/`) and file a split for each, not only those a leg adds to.
- After a split or move, grep `src` for each moved symbol's name in comments
  and repoint them before committing.
