# Completed: Reg M-D Follow-ups

The milestone's five legs, split out of COMPLETED.md at the 2026-12-02
Reg M-D Follow-ups boundary. See
[the post mortem](../postmortems/reg-m-d-follow-ups.md).

## [Move Effect Chance Text] — Leg 1 (2026-12-02)

Move descriptions fill PokeAPI's `effect_chance` back into its now-bare
"a chance to" text, with older cache entries re-fetched at most once per
session; manually checked Rock Slide's team-editor tooltip at 30% in M-C and
20% in M-D, plus a 10% chance move. See commits f71b660 and 2474873.

## [Stale Globally Removed Moves] — Leg 1 (2026-12-02)

Removed 20 moves from `GLOBALLY_REMOVED_MOVES` that species in Showdown's
`champions` mod still learn. A new test now checks the list against a saved
snapshot of the mod's learnsets. See commit bd5149b.

## [Calc Forme Toggle Legality] — Leg 1 (2026-12-02)

The calc's forme toggle now drops stat formes the selected regulation bans,
keeping the current pick; manually checked Greninja as Base/Bond in M-D, no
toggle in M-C, a Bond pick surviving the switch to M-C, and Aegislash's
stances. See commit 54c88e3.

## [Species Clause Across Forms] — Leg 1 (2026-12-02)

Validate Team's duplicate check now keys on National Dex number, so two forms
of one species (Greninja/Greninja-Bond, Rotom-Wash/Rotom-Heat,
Tatsugiri/Tatsugiri-Droopy) are flagged; tests cover each family. See commit
8988d0c.

## [Flaky Regulation Patches Test] — Leg 1 (2026-12-02)

The REG-MD case's two uncached moves sent `getMoveData` to the live PokeAPI,
so the test's speed depended on the network; it now mocks `fetchMoveData`,
and a suite run with `fetch` forced to throw showed no other test reaches
the network. Three consecutive full-suite runs pass. See commit b604a49.
