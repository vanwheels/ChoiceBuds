# ChoiceBuds TODO

Format follows the global Task Tracking rules; items are listed
highest-to-lowest priority within each section.

## Current Milestone: README Media & Refresh

Done when:
- `npm run media` regenerates every file in `docs/media/` from the fixed demo
  dataset, with no real user data.
- `README.md` follows the `rules/docs.md` shape: badges, hero media, Try it /
  Download, captioned screenshots, and the Credits section intact.
- A `LICENSE` file matching `package.json`'s MIT declaration exists.

`[Screenshot & GIF Script] — Leg 1` shipped before the 2026-11-24 deferral.

- **[README Refresh] — Leg 1** *(Last touched: 2026-12-02 · Re-checks: 0)*
  Restructure `README.md` to the `rules/docs.md` README shape, without media:
  name, pitch and CI/version badges; Try it / Download (web link first, then
  installers); user-voice Features matching the changelog; For developers
  (setup, link to ARCHITECTURE.md); then Credits and data sources (the existing
  long section), the AI-involvement and not-affiliated lines, and the license.
  Add the missing `LICENSE` file (MIT, per `package.json`).
  Done check: README renders on GitHub with all sections present; `LICENSE`
  is MIT and matches `package.json`.
  Manual verification: yes · Review: no

- **[Screenshot & GIF Script] — Leg 2** *(Last touched: 2026-12-02 ·
  Re-checks: 0)*
  Extend `npm run media` with scripted Playwright interactions recorded to
  video and converted to GIF with `ffmpeg` (installed on Windows; the Mac is
  unchecked): `team-import.gif` plus one more, each one interaction, 3-8s,
  ~800px wide, 10-15 fps, a few MB max, all from `scripts/media/demoData.mjs`.
  If GIF recording pushes `scripts/media.mjs` (128 lines) toward ~300, put it
  in its own module under `scripts/media/`.
  Done check: `npm run media` regenerates the four PNGs and both GIFs from
  demo data, and the GIFs fit the size budget.
  Manual verification: yes · Review: no

- **[Screenshot & GIF Script] — Leg 3** *(Last touched: 2026-12-02 ·
  Re-checks: 0)*
  Add a step to CLAUDE.md's GitHub Releases sequence: run `npm run media`
  before tagging when the release changed a pictured screen. This lives in
  the project CLAUDE.md, not the global `release` skill, which other
  projects share.
  Done check: the step is in the sequence and CLAUDE.md stays under its
  ~200-line cap.
  Manual verification: no · Review: no

- **[README Refresh] — Leg 2** *(Last touched: 2026-12-02 · Re-checks: 0)*
  Depends on `[Screenshot & GIF Script] — Leg 2` and `[README Refresh] — Leg
  1`. Place the hero GIF and 3-4 captioned screenshots from `docs/media/`.
  Exit condition: at most 2 revision passes; notes after that go to
  Unscheduled.
  Done check: Vanny approves the rendered README.
  Manual verification: yes · Review: no

## Unscheduled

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
  cross-check. Add `'Reg M-D': 'Champions M-D'` to
  `services/vgcPastes.ts`'s tab map once the sheet has that tab.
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
