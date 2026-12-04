# ChoiceBuds TODO

Format follows the global Task Tracking rules; items are listed
highest-to-lowest priority within each section.

## Current Milestone: Small QoL & Media Tooling

Done when:
- The Box can be sorted by National Dex number, forms included, and
  `BoxPage.tsx` is under ~250 lines.
- Every dropdown, popover and popup closes on an outside click, except modals
  holding unsaved typed input, which the audit doc lists as exceptions.
- Every `npm run media` capture waits on a condition proving its content
  rendered, and the script passes twice in a row.

- **[BoxPage Split] — Leg 1** *(Last touched: 2026-12-03 · Re-checks: 0)*
  `components/BoxPage.tsx` is 540 lines, past the 500-line hard cap, and Box
  Nat Dex Sort edits it next. Split it by concern (module-level helpers and
  sub-components out of the page body), targeting ~250 since a later leg
  adds to it. Repoint comments that name moved symbols.
  Done check: `BoxPage.tsx` at or under ~250 lines with no visible change;
  suite passes. Manual verification: yes · Review: yes (refactor)

- **[Box Nat Dex Sort] — Leg 1** *(Last touched: 2026-12-03 · Re-checks: 0)*
  Add `'natdex'` to `BoxSortMode` (`types/settings.ts`) as a third Box sort
  option alongside Alphabetical and Custom, on desktop and mobile Box. Order
  by National Dex number, then base form before alternate forms, then form
  name alphabetically; favorites still float to the top via
  `sortSavedPokemonByFavorite`.
  Done check: a test pins the order, forms and favorites included; re-run
  `wc -l` on `BoxPage.tsx` (still ~250). Manual verification: yes · Review:
  yes (persisted setting value)

- **[Click-Outside Dismiss] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  `hooks/useDismissable.ts` already handles Escape + outside click and 18
  pickers use it. Audit every dropdown/popover/popup into
  `docs/investigations/click-outside-dismiss.md` (including which modals
  Leg 2 covers and which are excluded for holding unsaved typed input), and
  move components with their own outside-click handlers (`ContextMenu`,
  `MobileFilterPopover`, `CalcDropdown`, etc.) onto the hook.
  Done check: the audit doc exists; a hook test covers inside vs. outside
  clicks; each migrated dropdown closes on an outside click. Manual
  verification: yes · Review: no

- **[AddPokemonStatTable Split] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  `components/AddPokemonStatTable.tsx` is 527 lines, past the 500-line hard
  cap, and Click-Outside Dismiss Leg 2 edits it. Split it by concern
  (module-level helpers and sub-components out of the page body). Repoint
  comments that name moved symbols.
  Done check: under 300 with no visible change; suite passes.
  Manual verification: yes · Review: yes (refactor)

- **[Click-Outside Dismiss] — Leg 2** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  `Modal.tsx`'s outside-click is opt-in via `onOverlayClick` so accidental
  clicks don't discard typed input. Wire it on every modal the Leg 1 audit
  doc doesn't exclude (exclusion rule: closing would lose text the user
  typed), Add Pokémon included, and update `Modal.tsx`'s header comment.
  Done check: each covered modal closes on a backdrop click, Add Pokémon
  included; excluded modals don't. Manual verification: yes · Review: no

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

## Unscheduled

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
