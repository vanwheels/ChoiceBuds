# Completed: Test Hygiene & Form Legality

The milestone's six legs, split out of COMPLETED.md at the 2026-12-02
Test Hygiene & Form Legality boundary. See
[the post mortem](../postmortems/test-hygiene-and-form-legality.md).

## [Calc Forme Toggle Classification] — Leg 1 (2026-12-02)

The calc forme toggle now offers only in-battle formes from the curated
`config/inBattleFormes.ts` plus Megas; the user verified Rotom-Wash,
Tauros-Paldea-Combat, Lycanroc, Tatsugiri and Greninja-Bond show no toggle
while Aegislash's stances and Charizard's Megas are unchanged. See commit 5c55bc0.

## [Default Form Legality Slugs] — Leg 1 (2026-12-02)

Bare default-form names (Lycanroc, Gourgeist, Toxtricity, Tatsugiri, plus
sibling-check finds Mimikyu, Morpeko, Maushold, Palafin) now resolve through
`SHOWDOWN_FORM_TO_POKEAPI_SLUG` for legality as well as fetching; pinned in
`defaultFormSlugs.test.ts`. See commit f5f44b9.

## [Cached Move Backfill Retry Cap] — Leg 1 (2026-12-02)

`getMoveData` now backfills a cached move missing `target`/`meta` at most
once per session, sharing the effectChance attempted set; tested with the
fetch rejecting in `useGameData.moveBackfill.test.ts`. See commit 34bb5b7.

## [useGameData Split] — Leg 1 (2026-12-02)

Moved `getCachedMove`, `getMoveData` and the effectChance attempted set
into `hooks/useGameDataMoves.ts`, cutting `useGameData.ts` from 304 to 250
lines with its public contract unchanged; `/leg-review` found no blocking
issues. See commit 5e2b144.

## [Test Array.at Lib Mismatch] — Leg 1 (2026-12-02)

Closed with no code change: the item's premises didn't hold.
`championsRegMdMovepools.test.ts` has no `.at()` call, and git history
shows it never had one (line 44 uses `entries[entries.length - 1]`).
`tsc --listFiles` shows all 114 test files are in the type-checked set, and
VS Code reports no warnings or errors anywhere, so the IDE and `tsc`
already agree. The diagnostic most likely came from an unsaved buffer.

## [Network-Free Test Setup] — Leg 1 (2026-12-02)

The shared Vitest setup now makes global `fetch` reject by default, with
service tests opting back in via `vi.stubGlobal`; the full suite passes
with no test hitting the guard. See commit 48a49e3.

