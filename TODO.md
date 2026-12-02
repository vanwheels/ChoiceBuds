# ChoiceBuds TODO

Format follows the global Task Tracking rules; items are listed
highest-to-lowest priority within each section.

## Current Milestone: Reg M-D Update

Resumed 2026-12-01 from its 2026-11-24 deferral, with Legs 1-8, 10 and
12-19 done. Datamine batch 1 (`docs/investigations/reg-m-d.md` §9) is
final per Vanny, 2026-12-01, except where the launch-day game data diff
(§10, "reliable" per Vanny 2026-12-02) supersedes it: Mega Tatsugiri's
ability is Special Order, and Greninja (Battle Bond) is an M-D addition.

Done when:
- Every Reg M-D change in `docs/investigations/reg-m-d.md` has a source
  (DM1 and the §10 game data diff count as final) and is either applied
  in `config/` or deferred with a TODO.md item, with the post-launch
  gaps closed.
- All 23 Reg M-D species plus Greninja (Battle Bond) are legal in M-D and
  not M-C, with their Megas, and each has its Champions movepool from
  §10 (which matches Showdown's `champions` mod).
- Item legality is regulation-scoped: DM1's items and each regulation's
  Mega Stones are legal only from their regulation onward, in import
  validation, the team item picker and the calc.
- `config/seasons.ts` covers M-D's seasons.

Clause map: line 1 → Legs 12, 13, 16, 19 apply, Leg 9 closes the gaps;
line 2 → Leg 12 (legality, Megas), Leg 16 (interim movepools), Leg 17
(exact movepools), Leg 20 (Greninja Battle Bond); line 3 → Leg 13
(import), Leg 14 (picker, calc); line 4 → Leg 19 (M-9), Leg 9 (M-10,
M-11).

Order: Leg 17 runs before Leg 20, so Greninja-Bond's movepool lands on
the exact-movepool path. Leg 9 is blocked on outside data.

- **[Greninja Battle Bond Legality] — Leg 20** *(Last touched:
  2026-12-02 · Re-checks: 0)*
  Built in `b9b744e`, tests pass. Manual check passed 2026-12-02 (web:
  import, card ability/Mega/moves, M-C validation, picker name, calc);
  waiting on `/leg-review`.
  §10's game data diff and Serebii's M-D page add Greninja (Battle Bond)
  in Reg M-D: a separate form with Battle Bond (Gen 9 effect, +1
  Atk/SpA/Spe once on a KO, no Ash form), base Greninja's movepool, and
  Mega Evolution into Mega Greninja. Make it legal from M-D only, import
  Showdown's `Greninja-Bond`, and resolve its PokeAPI slug, sprite, calc
  species and Greninjite mapping. Check the gender/form rule
  (`.claude/rules/gender-form-handling.md`) and list every property the
  form changes before building (`.claude/rules/form-toggle-features.md`).
  Done check: a `Greninja-Bond` import validates in M-D, fails in M-C,
  shows Battle Bond and can Mega Evolve; tests cover the legality and
  parse. Full suite passes.
  Manual verification: yes (import, card, calc) · Review: yes

- **[Reg M-D Post-Launch Re-check] — Leg 9** *(Last touched: 2026-12-02 ·
  Re-checks: 1)*
  Blocked: M-10/M-11 dates, Mega Stone spellings and the VGCPastes M-D
  tab weren't published on 2026-12-02.
  Close the doc's remaining "Gaps to close after launch": the M-10/M-11
  season rows, the Heatranite/Tatsugirinite/Latiasite/Latiosite spellings
  on Serebii's items page, and a Bulbapedia cross-check. Also add
  `'Reg M-D': 'Champions M-D'` to `services/vgcPastes.ts`'s tab map once
  the VGCPastes sheet has that tab.
  Done check: every gap in `docs/investigations/reg-m-d.md` is closed or
  has its own TODO item.
  Manual verification: no · Review: no

## Unscheduled

- **[Species Clause Across Forms] — Leg 1** *(Last touched: 2026-12-02 ·
  Re-checks: 0)*
  `teamValidation.ts` flags duplicates by species text, so Greninja plus
  Greninja-Bond (or Rotom-Wash plus Rotom-Heat, Tatsugiri plus
  Tatsugiri-Droopy) passes Validate Team, though the Species Clause goes
  by Pokédex number. Key the duplicate check on the dex number instead.
  Done check: tests cover a cross-form duplicate per family. Full suite passes.
  Manual verification: no · Review: no

- **[Calc Forme Toggle Legality] — Leg 1** *(Last touched: 2026-12-02 ·
  Re-checks: 0)*
  `calcFormes.ts`'s `getFormeFamily` lists every @smogon/calc stat forme,
  so the calc's forme toggle offers Greninja-Ash (illegal everywhere) and
  Greninja-Bond under M-C. Filter `statFormes` by the selected
  regulation's legality, keeping the current species selectable.
  Done check: tests show Greninja's toggle is Base/Bond in M-D and absent
  in M-C. Full suite passes.
  Manual verification: yes (calc) · Review: no

- **[Stale Globally Removed Moves] — Leg 1** *(Last touched: 2026-12-02 ·
  Re-checks: 0)*
  `GLOBALLY_REMOVED_MOVES` lists ten moves Showdown's `champions` mod
  already let species learn before M-D (Slash with 36 learners, Milk
  Drink, Pyro Ball, Glaive Rush and six other signatures), plus nine M-D
  signature moves. It only feeds the untagged PokeAPI fallback path, so
  re-derive it from the current mod. List in
  `docs/investigations/reg-m-d.md` §10.
  Done check: a test asserts no listed move has a learner in a saved
  Showdown learnset fixture. Full suite passes.
  Manual verification: no · Review: no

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

