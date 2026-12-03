# ChoiceBuds TODO

Format follows the global Task Tracking rules; items are listed
highest-to-lowest priority within each section.

## Current Milestone: Test Hygiene & Form Legality

Done when:
- The full suite passes with `fetch` rejecting by default, and the IDE and
  `tsc` agree on test files.
- An offline cached-move read with missing `target`/`meta` makes at most one
  fetch per session.
- Lycanroc, Gourgeist, Toxtricity and Tatsugiri are legal where their
  regulation's roster has them, and the calc forme toggle offers only
  in-battle state changes while team-building forms (Rotom, Tauros-Paldea,
  Indeedee, Basculegion and those four) are separately searchable.

- **[Network-Free Test Setup] — Leg 1** *(Last touched: 2026-12-02 ·
  Re-checks: 0)*
  The shared test setup (`src/renderer/test/setupElectronMock.ts`) leaves
  global `fetch` live, so a new test on an uncached PokeAPI path silently
  hits the network (the Reg M-D Follow-ups flake). Make `fetch` reject by
  default there, letting the four service tests that stub it opt back in.
  Done check: full suite passes with the default in place.
  Manual verification: no · Review: no

- **[Test Array.at Lib Mismatch] — Leg 1** *(Last touched: 2026-12-02 ·
  Re-checks: 0)*
  The IDE flags `.at()` in `championsRegMdMovepools.test.ts:44` because
  `tsconfig.json`'s `lib` stops at ES2020, yet `npm run type-check` passes,
  which suggests test files sit outside the type-checked set. Confirm why,
  then either add `ES2022.Array` to `lib` or swap the call, so the IDE and
  `tsc` agree. Done check: no IDE diagnostic and type-check still passes.
  Manual verification: no · Review: no

- **[useGameData Split] — Leg 1** *(Last touched: 2026-12-02 ·
  Re-checks: 0)*
  `hooks/useGameData.ts` is 304 lines, past the soft cap, and the Retry Cap
  leg adds to it. Extract a cohesive piece (e.g. the move read/backfill
  callbacks) into a sibling module, keeping the hook's public interface
  (`useGameData.types.ts`) unchanged, and fix every comment that names the
  moved code (`championsMoveOverrides.ts`, `missingMoveDescriptions.ts`).
  Done check: `useGameData.ts` under ~250 lines; suite, lint and type-check
  pass; grep shows no stale references.
  Manual verification: no · Review: yes

- **[Cached Move Backfill Retry Cap] — Leg 1** *(Last touched: 2026-12-02 ·
  Re-checks: 0)*
  `getCachedMove` in `hooks/useGameData.ts` treats an entry missing
  `target`/`meta` as a miss, with no per-session attempted set, so offline
  each read likely retries a failing fetch (the shape `2474873` fixed for
  `effectChance`). Confirm, then cap it the same way; the test goes in a new
  sibling file, not the 603-line `useGameData.test.ts`.
  Done check: a test with the fetch rejecting shows one attempt per session.
  Manual verification: no · Review: no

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
  Decided 2026-12-02: the calc forme toggle offers only in-battle state
  changes (Mega, Aegislash stance); every form picked at team building is
  its own search. `classify` in `calcFormes.ts` currently puts Rotom's
  appliances, Tauros-Paldea's breeds and (after the Default Form leg)
  Lycanroc/Gourgeist/Toxtricity/Tatsugiri in `statFormes`; fix it and the
  header, and pin Indeedee/Basculegion `-F` staying out.
  Done check: tests pin those families as toggle-free, with Aegislash and
  Mega toggles unchanged.
  Manual verification: yes (calc) · Review: no

## Unscheduled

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

