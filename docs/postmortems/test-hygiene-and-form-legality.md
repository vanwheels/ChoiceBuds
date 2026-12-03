# Post Mortem: Test Hygiene & Form Legality

**Shipped:** 2026-12-02 (6 legs, planned in `8112686`). Not yet released;
the three user-visible fixes sit under CHANGELOG.md's `## Unreleased`.

## What shipped

1. **Network-Free Test Setup** (`48a49e3`): the shared Vitest setup makes
   global `fetch` reject by default; service tests opt in with
   `vi.stubGlobal`. No existing test hit the guard.
2. **Test Array.at Lib Mismatch** (`96fe554`): closed with no code change.
   The file never had an `.at()` call, `tsc --listFiles` includes all 114
   test files, and VS Code showed no diagnostics.
3. **useGameData Split** (`5e2b144`): move getters and the effectChance
   attempted set moved to `hooks/useGameDataMoves.ts`, cutting
   `useGameData.ts` from 304 to 250 lines; `/leg-review` clean.
4. **Cached Move Backfill Retry Cap** (`34bb5b7`): a cached move missing
   `target`/`meta` is re-fetched at most once per session, tested with the
   fetch rejecting.
5. **Default Form Legality Slugs** (`f5f44b9`): bare Lycanroc, Gourgeist,
   Toxtricity, Tatsugiri, plus Mimikyu, Morpeko, Maushold and Palafin found
   by the sibling check, now legal; the mapping moved from `pokeapi.ts`'s
   private `formMappings` into `SHOWDOWN_FORM_TO_POKEAPI_SLUG`.
6. **Calc Forme Toggle Classification** (`5c55bc0`): `statFormes` comes from
   the curated `config/inBattleFormes.ts` instead of "any non-regional,
   non-gendered sibling"; user-verified in the calc.

Suite: 1361 tests (up from 1310), lint, type-check and format clean at close.

## What went well

- Last milestone's two lessons were in place before the work they guard:
  the fetch-rejecting setup landed first, and the retry-cap leg was written
  to the new `persisted-data-corrections.md` rule.
- The planning-time `wc -l` check caught `useGameData.ts` at 304 lines and
  scheduled the split before the leg that added to it, so the retry cap
  went into a 250-line file and a new sibling test file.
- The sibling check doubled the Default Form fix's coverage (four extra
  species, all REG-MA since launch) inside the same leg.
- Deciding the toggle rule up front ("in-battle state changes only") let
  the classifier become a short allowlist rather than another exclusion.

## What didn't / friction points

- **A leg spent on a false premise.** The Array.at item (`a1396c2`) was
  filed from an IDE diagnostic nobody reproduced from the CLI; the leg
  found no `.at()` call and no tsc/IDE disagreement. Most likely an
  unsaved buffer.
- **Two tables for one name translation.** Bare default-form slugs lived in
  `pokeapi.ts`'s private `formMappings`, which fetching read and legality
  didn't, so eight species had failed every legality filter since Reg M-A.
  The Tauros-Paldea breed slugs are still split the same way (worked
  around with duplicate roster entries).
- **The toggle was fixed twice in two milestones.** `54c88e3` added a
  legality predicate to the exclusion-based classifier, treating the
  Ash-Greninja symptom; the classification rule itself was only settled
  here. Its sibling check did file the gap rather than missing it.

## Scope creep observed

None absorbed. The four sibling species in `f5f44b9` were in scope under
the sibling-check rule. Reg M-D Data Cross-check stays blocked (re-check 1).

## What changes for the next milestone

1. An IDE-only diagnostic gets reproduced with `npm run type-check`/`lint`
   on the saved file before it's filed as a TODO item.
2. A name translation (Showdown name to PokeAPI slug, etc.) has one table
   that every consumer reads; before adding a mapping, grep for another
   table covering the same names.
