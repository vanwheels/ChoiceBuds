# Post Mortem: Reg M-D Follow-ups

**Shipped:** 2026-12-02 (5 legs, planned in `ba98b64`). Not yet released;
the three user-visible fixes sit under CHANGELOG.md's `## Unreleased`.

## What shipped

1. **Flaky Regulation Patches Test** (`b604a49`): the REG-MD case's
   uncached Psych Up/Tera Blast sent `getMoveData` to live PokeAPI, so
   full-suite load pushed it past the 5s timeout. Mocked `fetchMoveData`;
   a run with `fetch` forced to throw showed no other test hits the network.
2. **Species Clause Across Forms** (`8988d0c`): Validate Team's duplicate
   check keys on National Dex number, so Greninja/Greninja-Bond,
   Rotom-Wash/Rotom-Heat and Tatsugiri/Tatsugiri-Droopy are flagged.
3. **Calc Forme Toggle Legality** (`54c88e3`): `getFormeFamily` takes a
   legality predicate; Ash-Greninja is gone everywhere, Battle Bond shows
   only from M-D, and the current pick survives a regulation switch.
4. **Stale Globally Removed Moves** (`bd5149b`): 20 moves the `champions`
   mod still teaches (Slash, Milk Drink, Pyro Ball, Magma Storm, Order
   Up...) removed, with a snapshot test against the mod's learnsets.
5. **Move Effect Chance Text** (`f71b660`, `2474873`): PokeAPI's
   short_effect lost its percentages; `effectChance` is now stored and
   filled back in at the read boundary, under the Champions overrides.

Suite: 1310 tests, three consecutive clean runs at close.

## What went well

- Ordering the flaky test first meant every later leg was gated by a suite
  that could be trusted; no leg closed on a "probably the flake" failure.
- The sibling check in `54c88e3` found two pre-existing gaps (bare
  default-form names failing legality; Rotom/Tauros-Paldea classified as
  stat formes) and filed them as TODO items instead of absorbing them.
- `bd5149b` turned a hand-maintained list into one checked against a saved
  source snapshot, so the next mod update shows up as a failing test.
- The effect-chance fix was audited against PokeAPI's whole
  `move_effect_prose` table rather than patched for Rock Slide alone.

## What didn't / friction points

- **Backfill failure path missed on first pass.** `f71b660` re-fetched
  cached moves lacking `effectChance`, but a failed or 404'd fetch wrote
  nothing back, so offline every picker open fired one failing request per
  legacy chance move. `2474873` added a per-session attempted set. The
  success path was tested; the failure path wasn't asked about.
- **A test silently depended on the network.** The flake was a real
  PokeAPI request, invisible until load made it slow. Nothing in the test
  setup stops a new test from doing the same.
- **BOMs in tracked docs.** `6811dd8` stripped a stray BOM from
  COMPLETED.md; TODO.md still carried one (since `8b93c84`) at close.

## Scope creep observed

None absorbed. Two discoveries were filed as Unscheduled items (Default
Form Legality Slugs, Calc Forme Toggle Classification). Reg M-D Data
Cross-check stayed blocked on unpublished sources (re-check 1).

## What changes for the next milestone

1. Tests can't reach the network: the test setup should make `fetch`
   reject by default, so an unmocked PokeAPI path fails fast and loudly.
2. A lazy backfill of a cached entry (re-fetch when a new field is
   missing) gets a test with the fetch rejecting, and bounds its retries.
3. Tracked docs stay BOM-free; check before committing a docs edit.
