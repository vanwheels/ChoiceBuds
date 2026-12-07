# ChoiceBuds TODO

Format follows the global Task Tracking rules; items are listed
highest-to-lowest priority within each section.

## Current Milestone: Reg M-D Sample Teams

Done when:
- M-D sample teams load in the catalog, and every M-D species and form
  name the sheet's "Champions M-D" tab uses shows the right sprite.
- Real sets for each M-D Mega and form the sheet uses (Tatsugiri's forms
  and Megas, Heatran-Mega, Latias-Mega, Latios-Mega, Greninja) come from
  the matching rows.
- Every gap in `docs/investigations/reg-m-d.md` is closed or has its own
  TODO item.

- **[Reg M-D Sample Teams] — Leg 1** *(Last touched: 2026-12-07 ·
  Re-checks: 0)*
  The VGCPastes sheet has a "Champions M-D" tab (171 teams, checked
  2026-12-07). Add `'Reg M-D': 'Champions M-D'` to `services/vgcPastes.ts`'s
  tab map and drop its "no M-D tab yet" comment. The tab names Tatsugiri's
  Mega four ways (`Tatsugiri-Mega`, `Tatsugiri-Curly/Droopy/Stretchy-Mega`),
  uses bare and named Tatsugiri forms, and has plain `Greninja`. Audit
  catalog sprites for every M-D name the tab uses, fix misses, and list the
  variants in `docs/investigations/reg-m-d-sample-teams.md` for Leg 2.
  Systems: `services/vgcPastes`, sample team catalog.
  Done check: the M-D tab loads in the catalog, and each variant's sprite
  resolves, with a test per variant. Manual verification: yes · Review: no
  Blocked: Vanny's manual check of the live catalog's Reg M-D tab. Code,
  tests and the variant list are in the repo; the COMPLETED.md entry waits on
  that check.

- **[Reg M-D Sample Teams] — Leg 2** *(Last touched: 2026-12-07 ·
  Re-checks: 0)*
  `matchesSpecies` in `services/vgcRealSets.ts` matches on an exact
  normalized key, so `Tatsugiri-Mega` or bare `Tatsugiri` rows never feed a
  Droopy/Stretchy target, and Greninja (Battle Bond) may miss plain
  `Greninja` rows. Using Leg 1's variant list, propose in the investigation
  doc which target each variant feeds, get Vanny's call, then implement.
  Systems: `services/vgcRealSets`.
  Done check: tests written from the variant list pass, and the live
  real-sets panel shows M-D sets for a Tatsugiri Mega and Latias-Mega.
  Manual verification: yes · Review: no

- **[Reg M-D Data Cross-check] — Leg 1** *(Last touched: 2026-12-07 ·
  Re-checks: 2)*
  Close the remaining "Gaps to close after launch" in
  `docs/investigations/reg-m-d.md`: the Heatranite/Tatsugirinite/
  Latiasite/Latiosite spellings on Serebii's items page and a Bulbapedia
  cross-check. Retry both sources once. If they're still unavailable, close
  the gaps on Showdown's data plus the VGCPastes M-D tab, which uses all
  four spellings (decided by Vanny, 2026-12-07). Systems: docs only.
  Done check: every gap in that doc is closed or has its own TODO item.
  Manual verification: no · Review: no

## Unscheduled

- **[Add Pokémon Mega Chip Tests] — Leg 1** *(Last touched: 2026-12-07 ·
  Re-checks: 0)*
  The Add Pokémon table's Mega chip matching (`matchesMegaChips` in
  `hooks/useAddPokemonTableRows.ts`) has no tests; the split into a hook
  makes it testable with `renderHook`. Cover type/ability chips against the
  Mega's own values, the no-override ability fallback, and move chips using
  the base species. The hook is at 301 lines, so put tests in their own file.
  Done check: tests pass. Manual verification: no · Review: no

- **[Modal Drag-Release Close] — Leg 1** *(Last touched: 2026-12-07 ·
  Re-checks: 0)*
  `Modal.tsx` closes on the overlay's `click`, and a click whose mousedown
  started inside the panel and whose mouseup lands on the backdrop fires on
  the overlay. So drag-selecting text in Add Pokémon's search box and
  releasing outside the panel closes the modal. Close only when the
  mousedown also started on the overlay.
  Done check: a drag-release onto the backdrop doesn't close; a plain
  backdrop click still does. Manual verification: yes · Review: no

- **[Auth Modal Backdrop Close] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  `WebAuthScreen.tsx` closes on any backdrop click even while its
  email/password fields hold typed text. That breaks the exclusion rule the
  Click-Outside Dismiss audit (`docs/investigations/click-outside-dismiss.md`)
  set for modals. Decide whether to drop its backdrop close or keep it
  because the fields are short.
  Done check: the behavior matches the decision. Manual verification: yes ·
  Review: no

- **[Box Entry Rename Backdrop Close] — Leg 1** *(Last touched: 2026-12-07 ·
  Re-checks: 0)*
  `BoxEntryModal` closes on a backdrop click mid-rename and drops the typed
  draft, which breaks the typed-input exclusion in
  `docs/investigations/click-outside-dismiss.md`. Either skip the backdrop
  close while a rename draft is open or commit the draft on close.
  Done check: a backdrop click mid-rename no longer loses the draft.
  Manual verification: yes · Review: no

- **[Calc Popup Outside-Click Close] — Leg 1** *(Last touched: 2026-12-07 ·
  Re-checks: 0)*
  `CalcPopup` has its own overlay shell with no outside-click close, so it's
  the one popup the Click-Outside Dismiss milestone left out. It stays
  mounted while hidden, so closing loses nothing. Decide whether a backdrop
  click should hide it, and wire it if so.
  Done check: the behavior matches the decision. Manual verification: yes ·
  Review: no

- **[Investigation Doc Gap Triage] — Leg 1** *(Last touched: 2026-12-07 ·
  Re-checks: 0)*
  Older investigation docs list out-of-scope gaps with no TODO item:
  `live-calc-layout-rework-scope.md` (Battle Log auto-populate, doubles
  support) and `live-calc-turn-order-speed-stage-boosts-scope.md` (defender
  paralysis and Tailwind/weather Speed untracked). File each one that still
  applies as its own item, and note the rest as superseded in the doc.
  Done check: every listed gap has a TODO item or a superseded note.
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
