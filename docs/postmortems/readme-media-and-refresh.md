# README Media & Refresh — post mortem

2026-10-31 to 2026-12-03 (Leg 1 on 2026-10-31, deferred 2026-11-24 for the
Reg M-D update, resumed 2026-12-02). Six legs.

## What shipped

- `npm run media` (`scripts/media.mjs` plus `scripts/media/`) regenerates
  all six `docs/media/` files from a frozen demo team: four PNGs and two GIFs
  (`team-import.gif`, `speed-tiers-trick-room.gif`, 800px/12fps, each under
  1 MB) (e2bce6b, f46fe89).
- The demo team is Vanny's own "Pod Sand", frozen from a real import through
  the Import Team modal by `scripts/media/freezeDemoTeam.mjs` (512513b,
  9325a1d, 9d6f409).
- `README.md` follows the public README shape, with a hero GIF and a captioned
  2x2 Screenshots section. An MIT `LICENSE` was added (bb87c2b, 79f7619).
- The release sequence in CLAUDE.md now has a step 0: regenerate the media
  before tagging (4f3ef36).

## What went well

- Both README legs passed Vanny's GitHub-rendered check on the first try.
- Freezing the demo team from a real import, not building it by hand, means
  the screenshots match what the import GIF produces.
- The deferral was clean. Leg 1's state and its ffmpeg prerequisite were
  written down, so resuming five weeks later needed no rediscovery.

## What didn't / friction points

- **Leg 1 checked that the output was deterministic, not what it showed.** Two
  runs gave identical checksums, but `type-matchup.png` and `speed-tiers.png`
  showed the empty "Pick a team" state. Leg 2 found this a month later.
- **The invented demo team read as AI-generated.** "Rain Goodstuffs" had no
  rain setter, and Leg 1 left its Champions legality unchecked. That cost an
  extra leg (`[Demo Team Replacement]`), blocked until Vanny chose a team
  source.
- **teams.png took two fixes.** 9325a1d grew the viewport for a second row.
  9d6f409 then found that `TeamCardRosterGrid` only goes to six columns at a
  1220px container, so it needed a 1600px viewport. It also found move
  bubbles captured gray, because their data arrives after `networkidle`.
  Both causes were in the component code before the first capture.

## Scope creep observed

- `[Demo Team Replacement] — Leg 1` was added mid-milestone. It was justified
  (the README hero would have shown the invented team) and was filed as its
  own leg, not absorbed into Leg 2.

## What changes for the next milestone

1. A leg that generates images or GIFs opens each output file and states what
   it shows before closing. Deterministic checksums are not a content check.
2. Choose a capture viewport from the pictured component's breakpoint and
   container thresholds, found by grep, not from a guessed size.
3. Before capturing, wait on a condition that proves the pictured content has
   loaded (for example, every move bubble colored), not only on `networkidle`.
4. User-visible demo or fixture data comes from a real source Vanny supplies,
   not invented teams.
