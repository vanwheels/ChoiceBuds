# Small QoL & Media Tooling — Post Mortem

2026-12-03 to 2026-12-07 (planned in `a9df1dc`, closed after `9f25072`).
6 legs planned, 6 shipped.

## What shipped

- **BoxPage split:** `BoxPage.tsx` 540 → 189 via `useBoxSort`,
  `useBoxSearch`, `useBoxNewBuild`, `useBoxPasteActions`, a unit-tested
  `utils/boxChipMatch.ts` and `BoxMobileHeaderControls.tsx` (`89c56fe`),
  plus explicit hook return interfaces from its review (`a0fe9b8`).
- **Box National Dex sort:** dex number, base form first, then form name,
  favorites on top, in `savedPokemonSort.ts`'s `sortSavedPokemonByMode`
  (`61d3892`), with review fixes for an unknown stored mode (`991d4f8`).
- **Click-outside dismiss:** `useDismissable` gained
  `enabled`/`ignoreRefs`/`dismissOnScroll`; ContextMenu, MobileFilterPopover
  and TeamOverflowMenu moved onto it (`b0b0508`). Every non-form modal in
  the `docs/investigations/click-outside-dismiss.md` audit now closes on a
  backdrop click (`2a85e85`).
- **AddPokemonStatTable split:** 527 → 130-line shell plus
  `useAddPokemonTableRows`, `AddPokemonStatTableGrid` and
  `AddPokemonFromBoxStrip` (`cff4f61`, `dc40067`), ordered before the modal
  leg that edits it.
- **Media content-ready waits:** `scripts/media/ready.mjs` replaces
  `networkidle` plus sleeps for every screenshot and GIF frame; the script
  passed twice and each wait was shown to time out with its content missing
  (`cbd6227`).

## What went well

- Planning ordered both splits before the legs that touch the split files,
  so Nat Dex sort and the modal wiring landed in small files.
- The media leg checked each wait against a negative case (content missing
  → timeout). A wait that always passes would have looked identical in a
  green run.
- All three reviewed legs (BoxPage Split, Box Nat Dex Sort,
  AddPokemonStatTable Split) had their review findings fixed or filed
  before close: `a0fe9b8`, `991d4f8`, and the Add Pokémon Mega Chip Tests
  item.

## What didn't / friction points

- **The audit found three gaps and filed one.** The click-outside audit
  doc lists WebAuthScreen (closes on backdrop despite typed credentials),
  CalcPopup (no outside-click close at all) and BoxEntryModal (a backdrop
  click drops an in-progress rename) as outside Leg 2's scope. Only
  WebAuthScreen got a TODO item. The other two existed only as prose in an
  investigation doc. The milestone's done-when ("every … popup closes on an
  outside click") was only met for the scope Leg 2 itself chose. Both were
  filed as Unscheduled items at close-out.
- **A split's output landed on the soft cap.** `useAddPokemonTableRows.ts`
  came out at 301 lines, so the follow-up tests item has to say "put tests
  in their own file". Nobody re-split before close.
- **Click-Outside Leg 1 sat four days between commit and close**
  (`b0b0508` on 12-03, closed in `0234e01` on 12-07) waiting on manual
  verification. That's expected for a manual check, not a process failure.

## Scope creep observed

- None. The six planned legs shipped, with no unplanned splits.

## What changes for the next milestone

- A gap an investigation or audit doc puts outside a leg's scope gets a
  TODO.md item in the same commit as the doc, the same as a "deferred" in
  COMPLETED.md.
