# ChoiceBuds TODO

Format follows the global Task Tracking rules; items are listed
highest-to-lowest priority within each section.

## Unscheduled

- **[Reg M-D Default Format] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  Reg M-D is now the live regulation, so it should be the default format
  wherever the app picks one (new teams, the calc, format filters). Grep
  every place that defaults to M-C and switch them together.
  Done check: a test pins the default to M-D; suite, lint and type-check
  pass. Manual verification: yes (a new team and a fresh calc open on M-D) ·
  Review: no

- **[Reg M-D Sample Teams] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  M-D sample teams should be available now. Confirm the VGCPastes sheet has
  a "Champions M-D" tab, then add `'Reg M-D': 'Champions M-D'` to
  `services/vgcPastes.ts`'s tab map and drop its "no M-D tab yet" comment.
  If the tab still doesn't exist, mark this item Blocked instead.
  Done check: M-D sample teams load in the app. Manual verification: yes ·
  Review: no

- **[Tatsugiri Mega Form Binding] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  Now that the Tatsugiri forms are separate species entries, each form
  should Mega Evolve only into its own Mega, not into any of the three.
  Tie the Mega mapping in `config/megaEvolution.ts` to the form, and run the
  table-driven sibling check for other multi-form species sharing one stone.
  Done check: a test pins each form to its own Mega and rejects the others.
  Manual verification: no · Review: no

- **[Calc Item Tooltip Dismiss] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  In the calc, after picking a new item, the item tooltip stays visible
  until the item box is hovered again. It should close as soon as the
  selection is made.
  Done check: the tooltip is gone right after a pick. Manual verification:
  yes · Review: no

- **[Click-Outside Dismiss] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  Clicking outside a dropdown or popup should close it (e.g. the Add Pokémon
  popup). Audit every dropdown/popup for the behavior and add it through one
  shared hook rather than per-component handlers.
  Done check: a hook test covers outside vs. inside clicks; each audited
  popup closes on an outside click. Manual verification: yes · Review: no

- **[Calc Load From Team Sort] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  The calc's "Load from team" list should be grouped by regulation, with
  the calc's current regulation first and the rest in descending order
  (in an M-D calc: M-D, then M-C, M-B, M-A), and alphabetical within each
  group.
  Done check: a test pins the group order and the in-group sort.
  Manual verification: no · Review: no

- **[Calc Clear and Reset Buttons] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  Add a Clear All button to the calc, plus separate reset buttons for the
  Field panel and for the stat boosts. Each resets only its own section.
  Done check: hook tests show each reset touches only its own state.
  Manual verification: yes · Review: no

- **[Calc Flash Fire Toggle] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  Add a Flash Fire boost toggle to the calc's Field panel. An activated
  Flash Fire boost persists after Mega Evolving even when the Mega loses the
  ability, which matters for Pokémon like Houndoom and Heatran.
  Done check: a test shows the toggle boosts Fire damage for a Mega that
  lacks Flash Fire. Manual verification: no · Review: no

- **[Box Nat Dex Sort] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  Add National Dex number as a Box sort option.
  Done check: a test pins the order, forms included. Manual verification:
  yes · Review: no

- **[Calc Type Override] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  Needs scoping. The calc needs a way to change a Pokémon's current typing
  for damage calcs: Protean and Color Change, plus Soak and Burn Up, all
  change it. The override also changes STAB to match the new type (Tera
  isn't in Champions yet, so it's out of scope for now). Scope the UI and whether it
  lives per side in the calc state.
  Done check: a scope doc in `docs/investigations/` with the build legs
  filed. Manual verification: no · Review: no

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

- **[Tauros-Paldea Slug Table] — Leg 1** *(Last touched: 2026-12-02 ·
  Re-checks: 0)*
  `normalizeSpeciesForAPI` in `services/pokeapi.ts` still keeps a private
  `formMappings` for the Tauros-Paldea breeds (`-combat` to
  `-combat-breed`), and `REG_MA_SPECIES` lists both spellings to keep
  legality passing. That breaks the one-table rule
  (`.claude/rules/name-translation-tables.md`). Move the breeds into
  `SHOWDOWN_FORM_TO_POKEAPI_SLUG`, drop the identity entries and the
  duplicate roster rows, and update the roster header comment.
  Done check: a test pins both spellings legal and fetching the `-breed`
  slug; suite, lint and type-check pass.
  Manual verification: no · Review: no

- **[Reg M-D Data Cross-check] — Leg 1** *(Last touched: 2026-12-02 ·
  Re-checks: 1)*
  Blocked: Mega Stone spellings, Bulbapedia pages and the VGCPastes M-D
  tab weren't published on 2026-12-02.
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
