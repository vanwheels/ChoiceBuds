# ChoiceBuds TODO

Format follows the global Task Tracking rules; items are listed
highest-to-lowest priority within each section.

## Current Milestone: Reg M-D Live & Calc QoL

Done when:
- M-D is the default format everywhere the app picks one, and M-D sample
  teams load in the app (or that item is Blocked on the sheet).
- Each Tatsugiri form Mega Evolves only into its own Mega, and the
  Tauros-Paldea breeds resolve through the single slug table.
- The calc has Clear All plus Field and boost resets, a Flash Fire toggle
  that still boosts after Mega Evolution, an item tooltip that closes on
  pick, and a Load From Team list grouped by regulation.
- Calc Type Override has a scope doc with its build legs filed.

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

- **[Damage Calc Engine Split] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  `utils/damageCalcEngine.ts` is 647 lines, past the 500 hard cap, and Calc
  Resets and Flash Fire adds to it. Split it by concern (state shapes and
  defaults, result-entry builders, boosted-stat math, side results) with no
  behavior change, and keep `useDamageCalc`'s re-exports working.
  Done check: every resulting file under 300; suite, lint and type-check
  pass. Manual verification: no · Review: yes (moves code many files import)

- **[Calc Resets and Flash Fire] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  Hook side only. Add Clear All, Field-reset and boost-reset actions to the
  calc state, each resetting only its own section, and a Flash Fire boost
  flag per side. An activated Flash Fire boost persists after Mega Evolving
  even when the Mega loses the ability (Houndoom, Heatran). In Champions
  it's a separate Fire Boost status that stacks with Mega Houndoom's Solar
  Power. `@smogon/calc` picks only one attacker ability modifier, so add
  patch-package with a side flag that adds a 1.5× attack modifier to Fire
  moves, the way its Flower Gift side flag does (decided 2026-12-03).
  Runs after Damage Calc Engine Split.
  Done check: hook tests show each reset touches only its own state, and
  the flag boosts Fire damage for a Mega without Flash Fire.
  Manual verification: no · Review: no

- **[CalcPage Split] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  `components/calc/CalcPage.tsx` is 382 lines and the Clear All button
  lands there. Extract sub-components by concern so the page is under 300
  with no visible change.
  Done check: `CalcPage.tsx` under 300; suite, lint and type-check pass.
  Manual verification: yes (calc page looks and behaves the same) ·
  Review: yes (refactor)

- **[Calc Resets and Flash Fire] — Leg 2** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  UI side. Wire a Clear All button, a Field panel reset, a stat-boost reset
  and a Flash Fire toggle in the Field panel to Leg 1's actions.
  Done check: each button resets only its section and the toggle changes
  Fire damage on a Mega Houndoom. Manual verification: yes · Review: no

- **[Calc Item Tooltip Dismiss] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  In the calc, after picking a new item, the item tooltip stays visible
  until the item box is hovered again. It should close as soon as the
  selection is made.
  Done check: the tooltip is gone right after a pick. Manual verification:
  yes · Review: no

- **[Calc Load From Team Sort] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  The calc's "Load from team" list should be grouped by regulation, with
  the calc's current regulation first and the rest in descending order
  (in an M-D calc: M-D, then M-C, M-B, M-A), and alphabetical within each
  group. Put the sort in a util; wiring it in is one call site.
  Done check: a test pins the group order and the in-group sort.
  Manual verification: no · Review: no

- **[Calc Type Override] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  Scoping only; the leg ends at the plan. The calc needs a way to change a
  Pokémon's current typing for damage calcs: Protean and Color Change, plus
  Soak and Burn Up, all change it. The override also changes STAB to match
  the new type (Tera isn't in Champions yet, so it's out of scope). Scope
  the UI and whether it lives per side in the calc state.
  Done check: a scope doc in `docs/investigations/` with the build legs
  filed. Manual verification: no · Review: no

## Unscheduled

- **[Aegislash Roster Duplicate] — Leg 1** *(Last touched: 2026-12-03 ·
  Re-checks: 0)*
  Found by Tauros-Paldea Slug Table: `REG_MA_SPECIES` still lists bare
  `'aegislash'` beside `-blade`/`-shield`, though
  `SHOWDOWN_FORM_TO_POKEAPI_SLUG` already maps the bare name to
  `aegislash-shield` before the legality check. Drop the bare row.
  Done check: a pokemonRules test keeps "aegislash" and both formes legal.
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
  `components/calc/CalcPokemonPanel.tsx` is 527 lines, past the hard cap,
  and `CalcPokemonPanelFields.tsx` is 352. Split both by concern before the
  next leg that adds to either.
  Done check: both under 300 with no visible change; suite passes.
  Manual verification: yes · Review: yes (refactor)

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
