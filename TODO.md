# ChoiceBuds TODO

Format follows the global Task Tracking rules; items are listed
highest-to-lowest priority within each section.

## Current Milestone: Calc Type Override & Form Fixes

Done when:
- Bare `aegislash` is gone from the M-A roster table while it and both
  formes stay legal, and in the calc Meowstic and Meowstic-F each get a Mega
  toggle for only their own Mega.
- `CalcPokemonPanel.tsx` and `CalcPokemonPanelFields.tsx` are each under
  300 lines with no visible change.
- A calc type override changes damage and a species change clears it (in
  the repo, checked in the app).

- **[Aegislash Roster Duplicate] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  Found by Tauros-Paldea Slug Table: `REG_MA_SPECIES` still lists bare
  `'aegislash'` beside `-blade`/`-shield`, though
  `SHOWDOWN_FORM_TO_POKEAPI_SLUG` already maps the bare name to
  `aegislash-shield` before the legality check. Drop the bare row.
  Done check: a test in a new file (`pokemonRules.test.ts` is already 313
  lines) keeps "aegislash" and both formes legal.
  Manual verification: no · Review: no

- **[Meowstic Calc Mega Toggle] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  Found by Tatsugiri Mega Form Binding's sibling check: neither Meowstic
  nor Meowstic-F gets a Calc Mega toggle, because @smogon/calc names the
  Megas `Meowstic-M-Mega`/`Meowstic-F-Mega` while `getOwnCalcMegaSlugs`
  produces `meowstic-mega`/nothing. Map both in its calc slug aliases.
  Done check: a calcFormes test gives each gender only its own Mega.
  Manual verification: no · Review: no

- **[CalcPokemonPanel Split] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  `components/calc/CalcPokemonPanel.tsx` is 532 lines, past the hard cap,
  and `CalcPokemonPanelFields.tsx` is 352. Split both by concern before the
  next leg that adds to either.
  Done check: both under 300 with no visible change; suite passes.
  Manual verification: yes · Review: yes (refactor)

- **[Calc Type Override] — Leg 2** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  Add `typeOverride` to `CalcPokemonState`, clear it in `useCalcState` on a
  species change, and pass it through `buildPokemon` via a `toCalcTypes`
  helper that pads a single type with `'???'` (the calc's deep merge
  otherwise keeps the old second type). Expose each side's species types
  from `useCalcSideStats`. See
  [calc-type-override-scope.md](docs/investigations/calc-type-override-scope.md).
  Done check: new `damageCalcEngine.typeOverride.test.ts` plus state tests
  cover the scope doc's rules; suite passes. Manual verification: no ·
  Review: no

- **[Calc Type Override] — Leg 3** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  A Type row next to Species in the Pokémon panel (`CalcTypeOverride.tsx`):
  species typing as badges, a two-slot picker with Typeless, a reset
  button, and an amber outline while overridden. Needs Leg 2 and
  CalcPokemonPanel Split first. See
  [calc-type-override-scope.md](docs/investigations/calc-type-override-scope.md).
  Done check: Soaking a Charizard in the calc changes Thunderbolt/Earthquake
  damage and a species change resets it. Manual verification: yes ·
  Review: no

## Unscheduled

- **[Click-Outside Dismiss] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  Clicking outside a dropdown or popup should close it (e.g. the Add Pokémon
  popup). Audit every dropdown/popup for the behavior and add it through one
  shared hook rather than per-component handlers.
  Done check: a hook test covers outside vs. inside clicks; each audited
  popup closes on an outside click. Manual verification: yes · Review: no

- **[Box Nat Dex Sort] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  Add National Dex number as a Box sort option.
  Done check: a test pins the order, forms included. Manual verification:
  yes · Review: no

- **[Media Content-Ready Waits] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  `.claude/rules/media-capture.md` says to wait for proof that content loaded
  before capturing. `scripts/media.mjs` does that only for `teams.png`
  (`waitForMoveColors`). Type Matchup, Speed Tiers, `teams-mobile.png` and
  both GIFs rely on `networkidle` plus fixed sleeps. Give each one a
  condition that proves its pictured content has rendered.
  Done check: `npm run media` passes twice, and each new wait fails if its
  content is removed. Manual verification: yes (Vanny views the six files) ·
  Review: no

- **[Reg M-D Sample Teams] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 1)*
  Blocked: the VGCPastes sheet had no M-D tab on 2026-12-03 (its tabs stop
  at Champions M-C).
  Confirm the VGCPastes sheet has a "Champions M-D" tab, then add
  `'Reg M-D': 'Champions M-D'` to `services/vgcPastes.ts`'s tab map and drop
  its "no M-D tab yet" comment. If the tab still doesn't exist, mark this
  item Blocked instead. Re-check Reg M-D Data Cross-check's sources in the
  same pass and bump its counter.
  Done check: M-D sample teams load in the app. Manual verification: yes ·
  Review: no

- **[Reg M-D Data Cross-check] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 2)*
  Blocked: on 2026-12-03 Serebii's items page still didn't list the four
  stones, and Bulbapedia's stone pages returned 403 to scripted fetches.
  Close the remaining "Gaps to close after launch" in
  `docs/investigations/reg-m-d.md`: the Heatranite/Tatsugirinite/
  Latiasite/Latiosite spellings on Serebii's items page and a Bulbapedia
  cross-check. The VGCPastes tab map is tracked separately under Reg M-D
  Sample Teams.
  Done check: every gap in that doc is closed or has its own TODO item.
  Manual verification: no · Review: no

- **[TypeScript 7 Upgrade] — Leg 1** *(Last touched: 2026-12-02 ·
  Re-checks: 0)*
  Blocked: waiting on real `typescript-eslint` 7.x support.
  `typescript-eslint` doesn't support TypeScript 7.0.2 yet (confirmed
  peer-range rejection + real runtime crash reports). Currently on
  TypeScript ^6.0.3.
  Done check: type-check, lint and the full suite pass on TypeScript 7.
  Manual verification: no · Review: no

## Future Milestones (unscheduled)

### Oversized File Splits

- **[RecordMatchForm Split] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  `components/battlelog/RecordMatchForm.tsx` is 696 lines, past the 500-line hard cap. Split it by concern
  (module-level helpers and sub-components out of the page body).
  Done check: under 300 with no visible change; suite passes.
  Manual verification: yes · Review: yes (refactor)

- **[BoxPage Split] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  `components/BoxPage.tsx` is 540 lines, past the 500-line hard cap. Split it by concern
  (module-level helpers and sub-components out of the page body).
  Done check: under 300 with no visible change; suite passes.
  Manual verification: yes · Review: yes (refactor)

- **[AddPokemonStatTable Split] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  `components/AddPokemonStatTable.tsx` is 527 lines, past the 500-line hard cap. Split it by concern
  (module-level helpers and sub-components out of the page body).
  Done check: under 300 with no visible change; suite passes.
  Manual verification: yes · Review: yes (refactor)

- **[EditOverlays Split] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  `components/EditOverlays.tsx` is 515 lines, past the 500-line hard cap. Split it by concern
  (module-level helpers and sub-components out of the page body).
  Done check: under 300 with no visible change; suite passes.
  Manual verification: yes · Review: yes (refactor)

- **[SpeedTiersPage Split] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  `components/speedtiers/SpeedTiersPage.tsx` is 513 lines, past the 500-line hard cap. Split it by concern
  (module-level helpers and sub-components out of the page body).
  Done check: under 300 with no visible change; suite passes.
  Manual verification: yes · Review: yes (refactor)

- **[Hook Test Files Split] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  `hooks/useSavedPokemon.test.ts` (624), `hooks/useTeams.test.ts` (620) and
  `hooks/useGameData.test.ts` (603) are past the 500-line hard cap. Split
  each by the behavior area its describe blocks cover.
  Done check: each resulting file under 300, same test count; suite passes.
  Manual verification: no · Review: no

### Standalone

- **[In-App Auto-Update: macOS] — Leg 1** *(Last touched: 2026-12-02 ·
  Re-checks: 0)*
  Blocked: user needs a paid Apple Developer account ($99/yr) + notarization.
  Windows shipped in v0.2.1 (see COMPLETED.md). macOS is blocked: Squirrel.Mac
  (what `electron-updater` uses there) requires code signing to auto-update
  at all, and Gatekeeper heavily restricts unsigned builds regardless. Once
  unblocked, `registerAutoUpdater()`'s `process.platform !== 'win32'` guard
  in `main.ts` is the one line to revisit. A paid Windows code-signing cert
  (~$100-400+/yr) would remove the SmartScreen warning; not yet decided.
  Done check: a signed macOS build auto-updates from one release to the next.
  Manual verification: yes · Review: no

- **[Password Reset Flow] — Leg 1** *(Last touched: 2026-11-24 ·
  Re-checks: 0)*
  Deferred out of Web Version: Teams & Box MVP's scoping (2026-09-29, see
  `docs/investigations/web-version-scope.md`). Needs a transactional email
  API plus SPF/DKIM deliverability setup on a dedicated
  vannyproductions.com subdomain before it's worth a leg.
  Done check: to be set when scoped.
  Manual verification: yes · Review: yes

- **[Public Route Bundle Split] — Leg 1** *(Last touched: 2026-11-24 ·
  Re-checks: 0)*
  `/u/<username>` shares the main `web/` bundle with the full app
  (`web/main.tsx` statically imports both `AppWeb` and
  `PublicProfilePage`), so anonymous visitors download everything. Split it
  into a dedicated `web/public/` Vite entry, served via the same `404.html`
  redirect trick, once a second public dynamic route exists (e.g. public
  team displays not tied to a profile); one example doesn't justify the
  restructure.
  Done check: to be set when scoped.
  Manual verification: yes · Review: no
