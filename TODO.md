# ChoiceBuds TODO

Format follows the global Task Tracking rules; items are listed
highest-to-lowest priority within each section.

## Current Milestone: Reg M-D Follow-ups

Done when:
- Validate Team flags a cross-form duplicate of the same Pokédex number, and
  the calc's forme toggle offers only forms legal in the selected regulation.
- `GLOBALLY_REMOVED_MOVES` matches the current Showdown `champions` mod, and
  move tooltips show effect chances (Rock Slide shows 30% in M-C).
- The full suite passes three consecutive runs with no timeout flake.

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

- **[Move Effect Chance Text] — Leg 1** *(Last touched: 2026-12-02 ·
  Re-checks: 0)*
  PokeAPI's `short_effect` for some moves omits the percentage (Rock
  Slide: "Has a chance to make the target flinch."), carrying it in a
  separate `effect_chance` field that `pokeapiService.ts` never stores, so
  move tooltips show no number. Found during Reg M-D Move Overrides Leg 6.
  Store `effect_chance` and fill it into texts that lack it, or audit which
  moves are affected first.
  Done check: Rock Slide's M-C tooltip shows 30%, with a test over a saved
  PokeAPI fixture.
  Storing it changes the persisted PokeAPI cache shape, so older cache
  entries without the field must still render.
  Manual verification: yes (Rock Slide tooltip) · Review: yes

## Unscheduled

- **[Default Form Legality Slugs] — Leg 1** *(Last touched: 2026-12-02 ·
  Re-checks: 0)*
  `validateSpeciesLegality` rejects Showdown's bare default-form names
  Lycanroc, Gourgeist, Toxtricity and Tatsugiri (PokeAPI has only
  `-midday`/`-average`/`-amped`/`-curly`), so they're missing from the
  calc's species picker in every regulation and from its forme toggles.
  Check `SHOWDOWN_FORM_TO_POKEAPI_SLUG` and team validation before mapping.
  Done check: tests show all four legal where their roster has them.
  Manual verification: no · Review: no

- **[Calc Forme Toggle Classification] — Leg 1** *(Last touched:
  2026-12-02 · Re-checks: 0)*
  `calcFormes.ts`'s header says separately searchable forms aren't
  toggles, but `classify` puts Rotom's appliances and Tauros-Paldea-Aqua/
  Blaze/Combat in `statFormes` (their suffixes aren't caught). Decide which
  families should toggle, then fix the classifier and its tests.
  Done check: tests pin the decided Rotom and Tauros behavior.
  Manual verification: yes (calc) · Review: no

- **[Reg M-D Data Cross-check] — Leg 1** *(Last touched: 2026-12-02 ·
  Re-checks: 1)*
  Blocked: Mega Stone spellings, Bulbapedia pages and the VGCPastes M-D
  tab weren't published on 2026-12-02.
  Close the remaining "Gaps to close after launch" in
  `docs/investigations/reg-m-d.md`: the Heatranite/Tatsugirinite/
  Latiasite/Latiosite spellings on Serebii's items page and a Bulbapedia
  cross-check. Add `'Reg M-D': 'Champions M-D'` to
  `services/vgcPastes.ts`'s tab map once the sheet has that tab.
  Done check: every gap in that doc is closed or has its own TODO item.
  Manual verification: no · Review: no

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

