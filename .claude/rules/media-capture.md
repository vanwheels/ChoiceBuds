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
  the pictured content has loaded (e.g. `waitForMoveColors`), not only on
  `networkidle`.
- Demo data is a real export Vanny supplies, frozen by
  `scripts/media/freezeDemoTeam.mjs`. Never hand-invent a team.
