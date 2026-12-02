# ChoiceBuds TODO

Format follows the global Task Tracking rules; items are listed
highest-to-lowest priority within each section.

## Current Milestone: Reg M-D Update

Resumed 2026-12-01 from its 2026-11-24 deferral, with Legs 1-8 and 10
done. Datamine batch 1 (`docs/investigations/reg-m-d.md` §9) is final
per Vanny, 2026-12-01: its 20 species, Mega Latias/Latios and eight
items are the whole M-D addition, and Ash-Greninja stays out.

Done when:
- Every Reg M-D change in `docs/investigations/reg-m-d.md` has a source
  (DM1 counts as final) and is either applied in `config/` or deferred
  with a TODO.md item, with the post-launch gaps closed.
- All 23 Reg M-D species are legal in M-D and not M-C, with their Megas,
  and each has a Champions movepool, reconciled against Showdown's
  `champions` mod.
- Item legality is regulation-scoped: DM1's items and each regulation's
  Mega Stones are legal only from their regulation onward, in import
  validation, the team item picker and the calc.
- `config/seasons.ts` covers M-D's seasons.

Clause map: line 1 → Legs 12, 13, 16 apply, Leg 9 closes the gaps;
line 2 → Leg 12 (legality, Megas), Leg 16 (movepools), Leg 17
(Showdown); line 3 → Leg 13 (import), Leg 14 (picker, calc); line 4 →
Leg 9.

Order: Leg 12 needs Leg 11; Leg 14 needs Leg 13; Leg 16 needs Legs 12
and 15; Leg 17 needs Leg 16. Legs 9 and 17 are blocked on outside data.

- **[Regulation Roster Split] — Leg 11** *(Last touched: 2026-12-01 ·
  Re-checks: 0)*
  `utils/pokemonRules.ts` is 637 lines, past the 500 hard cap, and Leg 12
  adds about 20 more. Move the `REG_M*_SPECIES` allowlists and their
  source comments into `config/regulationRosters.ts`, which also follows
  the static-tables-in-`config/` rule. Leave the ruleset/legality logic
  in `pokemonRules.ts`. No behavior change.
  Done check: both files are under 500 lines and the full suite passes.
  Manual verification: no · Review: no

- **[Reg M-D Datamined Roster & Megas] — Leg 12** *(Last touched:
  2026-12-01 · Re-checks: 0)*
  Add DM1's 20 species to `REG_MD_ADDED_SPECIES`, checking each slug
  against PokeAPI's live resources. Add Mega Latias/Latios across
  `megaEvolution.ts`, `megaAbilities.ts` (Levitate, provisional until
  Leg 17) and `VGC_MEGA_STONES` (Latiasite, Latiosite). Ash-Greninja
  stays out (DM1 is final). Run the Mega Stone slug-coverage sibling
  check.
  Done check: tests show all 20 species legal in M-D and not in M-C, and
  both stones resolve to their Mega in M-D. Full suite passes.
  Manual verification: no · Review: no

- **[Reg M-D Item Legality Rules] — Leg 13** *(Last touched: 2026-12-01 ·
  Re-checks: 0)*
  Item legality becomes regulation-scoped (Vanny, 2026-12-01): each
  regulation's hold items and Mega Stones are what it and earlier ones
  added, as with species. Add `config/regulationItems.ts` with each
  regulation's added items (M-C's 12 and every regulation's stones
  scoped retroactively, plus DM1's eight items) and a per-regulation
  lookup, make `validateItemLegality` real so import validation uses it,
  and fix `vgcData.ts`'s "no Choice items" header. Check its call sites
  first.
  Done check: tests show the DM1 items legal in M-D only, M-C's items
  absent from M-A/M-B, and each regulation's Mega Stones gated with it.
  Full suite passes.
  Manual verification: no · Review: yes (`/leg-review`, import behavior)

- **[Reg M-D Item Legality Wiring] — Leg 14** *(Last touched: 2026-12-01 ·
  Re-checks: 0)*
  Thread the regulation into the item lists `useGameData.ts` (team item
  picker) and `useDamageCalc.ts` (calc, via its `regulationId`) build from
  `VGC_ITEMS`, using Leg 13's lookup. Surfaces with no regulation (Box)
  get the latest regulation's pool, matching §7's balance-change rule.
  Done check: hook tests show an M-C team's item list lacks the DM1 items
  and an M-D team's has them, and the calc's list follows its selected
  regulation. Full suite passes.
  Manual verification: yes (item picker on an M-C and an M-D team, and
  in the calc) · Review: yes (`/leg-review`, several surfaces)

- **[Movepool Changes Split] — Leg 15** *(Last touched: 2026-12-01 ·
  Re-checks: 0)*
  `config/championsMovepoolChanges.ts` is 800 lines, past the hard cap,
  and Leg 16 adds rows for 23 species. Move its dated history header to
  `docs/investigations/champions-showdown-mod-audit.md`, leaving a short
  why-comment, and move the per-species M-C tables into their own config
  file. No behavior change.
  Done check: every file it touches is under 300 lines and the full suite
  passes.
  Manual verification: no · Review: no

- **[Reg M-D Species Movepools] — Leg 16** *(Last touched: 2026-12-01 ·
  Re-checks: 0)*
  Showdown's `champions` mod has no M-D learnsets yet (checked
  2026-12-01), so per Vanny, each of the 23 M-D species gets its Gen 9
  (Scarlet/Violet) moveset plus its Legends Z-A learnset as an interim
  movepool. First run the `hasChampionsMoveData` check to see which
  species need it, and decide whether the fallback's all-time baseline
  can express this through additions/removals or needs a per-species
  replacement.
  Done check: tests show sample species (one of each kind: SV-only, Z-A
  only, both) get exactly SV ∪ Z-A under M-D. Full suite passes.
  Manual verification: no · Review: no

- **[Reg M-D Showdown Movepool Reconcile] — Leg 17** *(Last touched:
  2026-12-01 · Re-checks: 0)*
  Blocked: Showdown's `champions` mod has no M-D species learnsets yet
  (expected within a few days of launch).
  Diff Leg 16's interim movepools against each species' Showdown
  `learnsets.ts` entry, the usual method, and apply the differences.
  Also confirm Mega Latias/Latios's abilities from the mod's data.
  Done check: tests show each of the 23 species' movepool matches its
  Showdown entry. Full suite passes.
  Manual verification: no · Review: no

- **[Reg M-D Post-Launch Re-check] — Leg 9** *(Last touched: 2026-12-01 ·
  Re-checks: 0)*
  Blocked: Reg M-D launches 2026-12-02; the data isn't published before then.
  Close the doc's "Gaps to close after launch" list: the M-D season rows
  (three seasons), the Premium Grade/Heatranite/Tatsugirinite/Latiasite/
  Latiosite spellings on Serebii, and a Bulbapedia and Showdown
  `champions`-mod cross-check of the S5 balance changes. DM1's species,
  Megas and items need no re-confirmation (final per Vanny). Also add
  `'Reg M-D': 'Champions M-D'` to `services/vgcPastes.ts`'s tab map once
  the VGCPastes sheet has that tab (absent 2026-11-24).
  Done check: every gap in `docs/investigations/reg-m-d.md` is closed or
  has its own TODO item.
  Manual verification: no · Review: no

## Unscheduled

- **[Move Effect Chance Text] — Leg 1** *(Last touched: 2026-11-24 ·
  Re-checks: 0)*
  PokeAPI's `short_effect` for some moves omits the percentage (Rock
  Slide: "Has a chance to make the target flinch."), carrying it in a
  separate `effect_chance` field that `pokeapiService.ts` never stores, so
  move tooltips show no number. Found during Reg M-D Move Overrides Leg 6.
  Store `effect_chance` and fill it into texts that lack it, or audit which
  moves are affected first.
  Done check: Rock Slide's M-C tooltip shows 30%, with a test over a saved
  PokeAPI fixture.
  Manual verification: yes (Rock Slide tooltip) · Review: no

- **[In-App Auto-Update: macOS] — Leg 1** *(Last touched: not recorded ·
  Re-checks: 0)*
  Blocked: user needs a paid Apple Developer account ($99/yr) + notarization.
  Windows shipped in v0.2.1 (see COMPLETED.md). macOS is blocked: Squirrel.Mac
  (what `electron-updater` uses there) requires code signing to auto-update
  at all, and Gatekeeper heavily restricts unsigned builds regardless. Once
  unblocked, `registerAutoUpdater()`'s `process.platform !== 'win32'` guard
  in `main.ts` is the one line to revisit.
  - Separately, a paid Windows code-signing cert (~$100-400+/yr) isn't
    required for Windows auto-update to function, but would remove the
    SmartScreen warning — not yet decided.

- **[TypeScript 7 Upgrade] — Leg 1** *(Last touched: not recorded ·
  Re-checks: 0)*
  Blocked: waiting on real `typescript-eslint` 7.x support.
  `typescript-eslint` doesn't support TypeScript 7.0.2 yet (confirmed
  peer-range rejection + real runtime crash reports). Currently on
  TypeScript ^6.0.3.

## Future Milestones (unscheduled)

### README Media & Refresh (deferred 2026-11-24)

Moved out of Current Milestone intact to make room for the Reg M-D update
(Reg M-D launches ~2026-12-02). Resume via `/plan-milestone` when picked
back up; `[Screenshot & GIF Script] — Leg 1` is already done.

Done when:
- `npm run media` regenerates every file in `docs/media/` from the fixed demo
  dataset, with no real user data.
- `README.md` follows the `rules/docs.md` shape: badges, hero media, Try it /
  Download, captioned screenshots, and the Credits section intact.
- A `LICENSE` file matching `package.json`'s MIT declaration exists.

- **[Screenshot & GIF Script] — Leg 2** *(Last touched: 2026-10-31 ·
  Re-checks: 0)*
  Extend `npm run media` with scripted Playwright interactions recorded to
  video and converted to GIF with `ffmpeg`: one or two total (`team-import.gif`
  plus one more), each one interaction, 3-8s, ~800px wide, 10-15 fps, a few MB
  max. Wire the `release` skill to run it before tagging when a release
  changed a pictured screen.
  `ffmpeg` is missing on the Windows machine (`winget install Gyan.FFmpeg`);
  the Mac is unchecked.
  Done check: GIFs generate and fit the size budget.
  Manual verification: yes · Review: no

- **[README Refresh] — Leg 1** *(Last touched: 2026-10-31 · Re-checks: 0)*
  Restructure `README.md` to the `rules/docs.md` README shape, without media:
  name, pitch and CI/version badges; Try it / Download (web link first, then
  installers); user-voice Features matching the changelog; For developers
  (setup, link to ARCHITECTURE.md); then Credits and data sources (the existing
  long section), the AI-involvement and not-affiliated lines, and the license.
  Add the missing `LICENSE` file (MIT, per `package.json`). Independent of the
  media legs, so it may run first.
  Done check: README renders on GitHub with all sections present.
  Manual verification: yes · Review: no

- **[README Refresh] — Leg 2** *(Last touched: 2026-10-31 · Re-checks: 0)*
  Depends on `[Screenshot & GIF Script] — Leg 2` and `[README Refresh] — Leg
  1`. Place the hero GIF and 3-4 captioned screenshots from `docs/media/`. The
  exact layout is TBD and may take a couple of iterations.
  Done check: Vanny approves the rendered README.
  Manual verification: yes · Review: no

### Standalone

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

