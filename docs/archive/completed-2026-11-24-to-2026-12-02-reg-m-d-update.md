# Completed: Reg M-D Update

The milestone's 21 legs, split out of COMPLETED.md at the 2026-12-02
Reg M-D Update boundary. See
[the post mortem](../postmortems/reg-m-d-update.md).

## [Reg M-D Data Research] — Leg 1 (2026-11-24)

Recorded every published Reg M-D change with its source in
`docs/investigations/reg-m-d.md` (Serebii; Bulbapedia returned 403) and
planned build Legs 3-8 from it. Leg 8 holds what is unpublished until the
2026-12-02 launch. See commit 18b263b5ae8305f62a01c49f2cfc1993cc77d887.

## [Reg M-D Regulation Plumbing] — Leg 2 (2026-11-24)

Added Reg M-D as a regulation everywhere (REG-MD = M-C's roster plus an
empty `REG_MD_ADDED_SPECIES`) and the M-7/M-8 season rows; the VGCPastes
catalog hides M-D until the sheet has that tab. Vanny verified live that
Reg M-D is selectable on a team and existing M-A/B/C teams keep their
regulation; `/leg-review` found nothing blocking. See commits
6f3f00d1c1c0ccbdee27307a794874ed2a18023d and
5f00d7b371e787f8c5660b9513b8f34f98161274.

## [Reg M-D Species Roster] — Leg 3 (2026-11-24)

Added Heatran, Dondozo and Tatsugiri (curly/droopy/stretchy, not collapsed,
since the form changes Order Up's boost) to REG-MD, with a saved PokeAPI
fixture checking each slug. Bare "Tatsugiri" imports still 404 on PokeAPI;
tracked as TODO.md's Leg 10. See commit 764e93601ca800319094634f3be0bce3662a15ad.

## [Reg M-D Mega Evolutions] — Leg 4 (2026-11-24)

Added Mega Heatran (Heatranite, Water Compaction) and Mega Tatsugiri
(Tatsugirinite, Premium Grade, a separate Mega for each of the three forms
via a new `MEGA_FORMS` list), plus Premium Grade's +1 SpA switch-in row.
Vanny verified live that the Mega toggle on a Heatran card and a Tatsugiri
card switches each one to its Mega. See commit 7bce07ec4b942158a5ed986aa5621dff34e41e70.

## [Reg M-D Regulation-Scoped Overrides] — Leg 5 (2026-11-24)

Added the dated patch layer (`championsRegulationPatches.ts`, empty until
Legs 6-8) and a required regulation on every move/ability/learnset getter
and the calc override, threaded through the calc, team, profile and Box
surfaces. `/leg-review` found no blockers; its unknown-format fallback
fix is the second commit. See commits 069c5532ba69ed884ef5c7b112828ff137d02e26
and 06fe3e19cefe8b4f4e0fd0b347b40b76feeb0db2.

## [Reg M-D Move Overrides] — Leg 6 (2026-11-24)

Added the Dec 2 accuracy changes (Screech, Metal Sound, Steel Wing, Frost
Breath, Rock Slide) and Rock Slide's 20% flinch text as `REG-MD` dated
patches; the calc needed no change. Vanny verified live that Rock Slide's
tooltip shows 95% and 20% flinch on an M-D team and the mainline values on
an M-C team, which surfaced the missing-percentage gap now tracked as
[Move Effect Chance Text]. See commit fe0314439d8a48e11592600903f99de5a0ba878f.

## [Reg M-D Patch Movepool Additions] — Leg 7 (2026-11-24)

Filled `CHAMPIONS_DATED_MOVEPOOL_ADDITIONS` with the Dec 2 additions as
`REG-MD` rows (33 rows, one per Rotom form); tests cover tagged and untagged
species, M-C absence, and Mr. Mime keeping Psych Up past the gated removal.
`/leg-review` found no defects; its full-table slug check is the second
commit. No manual verification (not required). See commits
7a501abc9fb85d1f7406b02e10ac0570166306c7 and 9f45412bfec8b9d13b39fbae13f89bffa1e1ac33.

## [Reg M-D Ability Overrides] — Leg 8 (2026-11-24)

Added Flash Fire's persists-through-Mega and Stalwart's ignores-substitutes
text as `REG-MD` dated ability patches (description only); tests assert both
under M-D and the mainline text under M-C. No manual verification (not
required). See commit 5b600124eff923c974f19ae9fe98b010f91870b9.

## [Reg M-D Tatsugiri Import Slug] — Leg 10 (2026-11-24)

Mapped bare "Tatsugiri" to `tatsugiri-curly` in `normalizeSpeciesForAPI`; tests
show all three forms resolve to REG-MD-legal slugs. Heatran and Dondozo needed
no mapping. No manual verification (not required). See commit
879823b3c343a664d162f771cc6cbfe297286803.

## [Regulation Roster Split] — Leg 11 (2026-12-01)

Moved the `REG_M*_SPECIES` allowlists and their sourcing notes from
`utils/pokemonRules.ts` (637 → 235 lines) into `config/regulationRosters.ts`
(412 lines); legality logic stayed put. Full suite passes. No manual
verification (not required). See commit
a809da449ac97efcbfe67cdd768f9d7bd7e80904.

## [Reg M-D Datamined Roster & Megas] — Leg 12 (2026-12-01)

Added DM1's 20 species to `REG_MD_ADDED_SPECIES` (each slug checked live
against PokeAPI) and Mega Latias/Latios with Latiasite/Latiosite and a
provisional Levitate; the Mega Stone slug-coverage test covers both. See
commit 50aef0c688c16d2560761109cc967fdb4d980044.

## [Reg M-D Item Legality Rules] — Leg 13 (2026-12-01)

Item legality is now a cumulative per-regulation allowlist
(`config/regulationItems.ts`, including M-B's 15 hold items and 16 stones
found on Serebii), checked by `validateItemLegality` in Validate Team. DM1's
items stay out of `VGC_HOLD_ITEMS` until Leg 14; the Pyroar species gap it
surfaced is tracked in TODO.md. See commit
e89c6f716c8f89743b88ae2009da710e5fe1b648.

## [Reg M-D Item Legality Wiring] — Leg 14 (2026-12-01)

The team item picker (`useGameData`'s new `getItems(regulation)`) and the
calc's `itemOptions` now list only the regulation's legal items, with the
Box on the latest pool; DM1's eight hold items joined `VGC_HOLD_ITEMS`.
Vanny manually checked the picker on M-C and M-D teams and in the calc;
the hook split it deferred is Leg 18. See commit
caf53d0cf8fc8255835b18d6e8f7a48383b4e80b.

## [Movepool Changes Split] — Leg 15 (2026-12-01)

Split `config/championsMovepoolChanges.ts` (800 lines) into the logic file,
`championsGloballyRemovedMoves.ts` and `championsSpeciesMovepoolChanges.ts`,
and moved its dated header history to the Showdown mod audit doc; no
behavior change. See commit 95f0f8b3a06f8acef535f1537db981c77c842a04.

## [Reg M-D Species Movepools] — Leg 16 (2026-12-01)

All 23 M-D species (25 slugs) lacked PokeAPI champions tags, so untagged
M-D species now get SV ∪ Z-A at fetch time and skip the gated hand tables,
which were stripping Magma Storm, Crush Grip and Mist Ball. Tests cover
Heatran (both), Flygon (SV only) and Kecleon (Z-A only). See commit
49f9f2d732db4afe96c9ed4f762c76a64a6e285d.

## [Game Data & Calc Hook Split] — Leg 18 (2026-12-01)

Split `useGameData.ts` (569 → 290 lines) into `useGameDataPersistence`,
`useGameDataItems` and the pure `utils/gameDataReadBoundary.ts`, and
`useDamageCalc.ts` (405 → 280) into `useCalcOptions` and `useCalcSideStats`;
no behavior change, `/leg-review` clean after five stale comments were
repointed. See commit 31ef9df0a2cdfcfc40673ac7c25e6a925f0900f2.

## [Pyroar Species Legality Alias] — Leg 1 (2026-12-01)

`canonicalizeCosmeticVariantSlug` now collapses bare, `-m`/`-f` and
`-male`/`-female` Pyroar onto the roster's `pyroar-male`; a test shows all
four legal from M-B (not M-A), and `regulationItems.test.ts` dropped its
alias. No manual verification (not required). See commit
a6a811806df1d49dd0920e875a41705b5fbcfe64.

## [Audit Script Split] — Leg 1 (2026-12-01)

`scripts/auditConfigTables.ts` (549 lines) now holds only the scope doc and
report; AST helpers, dex/findings, and curated vs. extended checks live in
`scripts/auditConfigTables/`, each under 130 lines, with byte-identical audit
output. See commit f1926422fba93248efc736e93b6640a0a7bc9014.

## [Reg M-D Launch Data Corrections] — Leg 19 (2026-12-02)

Applied the launch-day game data diff (now `docs/investigations/reg-m-d-game-data-diff.txt`): Mega Tatsugiri is Special Order, Season M-9 is in, and its movepools were verified against Showdown's `champions` mod, unblocking Leg 17 and filing Greninja Battle Bond as Leg 20. No manual verification (not required). See commit 8bf8284a6d81db9eeaeba4503c295c72dc01d4e6.

## [Reg M-D Showdown Movepool Reconcile] — Leg 17 (2026-12-02)

The 23 M-D species now take their exact §10 movepools from
`config/championsRegMdMovepools.ts`, applied always-on at the read boundary,
and the interim SV ∪ Z-A path is gone. A test parses the game data diff
directly and checks every species, tagged and untagged. No manual
verification (not required). See commit f382cc119b3247f31834ca6bfc3f43955d7212d0.

## [Greninja Battle Bond Legality] — Leg 20 (2026-12-02)

Greninja (Battle Bond) is legal from Reg M-D only. Showdown's `Greninja-Bond`
maps to PokeAPI's `greninja-battle-bond` through one shared table, and the
form gets the game data diff's 64-move list, Mega Evolution via Greninjite,
Battle Bond's Gen 9 description and Greninja's animated GIF. Vanny checked
it manually on web: import, card ability/Mega/moves, M-C validation, the
picker name and the calc. `/leg-review` found misplaced doc comments and the
duplicated slug mapping, both fixed in the second commit. See commits
b9b744ed263d96381509ca175237fe776377c61c and 8214cb99b5bfe47b4950c21f498455c2b56e3bf4.
