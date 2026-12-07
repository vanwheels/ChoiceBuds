---
paths:
  - "scripts/media.mjs"
  - "scripts/media/**"
---

# README media capture

- Pick a capture viewport by grepping the pictured component's breakpoint and
  container thresholds (e.g. `TeamCardRosterGrid`'s column steps), not by
  guessing a size.
- Before a screenshot or a GIF's first frame, wait on a condition that proves
  the pictured content has loaded (e.g. `waitForMoveColors`, or the waits in
  `scripts/media/ready.mjs`), not only on `networkidle`. Check a new wait
  fails when its content is missing (no team picked, sprites blocked).
- Demo data is a real export Vanny supplies, frozen by
  `scripts/media/freezeDemoTeam.mjs`. Never hand-invent a team.
