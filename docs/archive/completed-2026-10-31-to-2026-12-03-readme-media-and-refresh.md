# Completed: README Media & Refresh

The milestone's six legs, split out of COMPLETED.md at the 2026-12-03
README Media & Refresh boundary. See
[the post mortem](../postmortems/readme-media-and-refresh.md).

## [README Refresh] — Leg 2 (2026-12-03)

Placed `team-import.gif` as the README hero and added a captioned 2x2
Screenshots section (teams, type matchup, Trick Room speed tiers GIF,
mobile). Vanny checked the rendered README on GitHub and approved it on the
first pass. See commit 79f76196ae5a55948587a7e5a383fa67af9e04e8.

## [Screenshot & GIF Script] — Leg 3 (2026-12-03)

CLAUDE.md's GitHub Releases sequence now opens with a step to run
`npm run media` and commit the result before tagging when the release changed
a screen pictured in `docs/media/`. See commit
4f3ef364fe6ccdd9463766f86f1addf1ab2ac3bf.

## [Demo Team Replacement] — Leg 1 (2026-12-03)

Replaced the invented "Rain Goodstuffs" demo team with Vanny's own "Pod Sand"
team, frozen from a real import by `scripts/media/freezeDemoTeam.mjs`;
`teams.png` now shows all six Pokémon in one row with every move colored.
Vanny checked all six `docs/media/` files. See commit
9d6f409d7cf7339386ff381b0bda3508d1b80aaa.

## [Screenshot & GIF Script] — Leg 2 (2026-12-03)

`npm run media` now records `team-import.gif` and `speed-tiers-trick-room.gif`
(Playwright video to ffmpeg, 800px/12fps, both under 1 MB), and fixes Leg 1's
Type Matchup/Speed Tiers PNGs, which had captured the empty team picker.
Vanny checked all six files; the demo team itself still needs replacing
(`[Demo Team Replacement] — Leg 1`). See commit
f46fe89a8e1c59df5b68787e556410ed357ac8d2.

## [README Refresh] — Leg 1 (2026-12-02)

Restructured `README.md` to the public README shape (badges, Try it /
Download, Features, For developers, then the unchanged Credits section, AI and
not-affiliated lines, license) and added an MIT `LICENSE` matching
`package.json`. Vanny checked the README as rendered on GitHub and approved it:
badges, section order, Features wording, and LICENSE detected as MIT. See
commit bb87c2b5b2b87fd5ca81d056592ed4dd3d40632a.

## [Screenshot & GIF Script] — Leg 1 (2026-10-31)

Added `npm run media` (`scripts/media.mjs`) and a fixed, invented Reg M-A demo
team (`scripts/media/demoData.mjs`), seeded into the web build's IndexedDB;
writes `teams.png`, `type-matchup.png`, `speed-tiers.png` and
`teams-mobile.png` to `docs/media/`. Two consecutive runs gave identical
checksums; type-check, lint and the full suite pass. Not yet verified by
Vanny: image content, and Champions legality of the six demo species.
`ffmpeg` is not installed on this machine (Leg 2 prerequisite; the other
machine is unchecked). See commit e2bce6be73c4126b2bd10c5468c64a57111c84b5.
