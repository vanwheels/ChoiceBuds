# Completed: Reg M-D Sample Teams (2026-12-07)

Archived from `COMPLETED.md` at the milestone's close. See
[the post mortem](../postmortems/reg-m-d-sample-teams.md).

## [Reg M-D Sample Teams] — Leg 1 (2026-12-07)

The Sample Team Catalog now reads the sheet's "Champions M-D" tab, and the
one sprite miss among its 121 species names, `Tatsugiri-Mega`, maps to
Curly's Mega. Manually verified on the live web app: the Reg M-D tab loads
its teams, and Tatsugiri forms and Megas, Latias, Heatran and Greninja rows
all show sprites. Variants for Leg 2 are in
`docs/investigations/reg-m-d-sample-teams.md`. See commit bf37059.

## [Reg M-D Sample Teams] — Leg 2 (2026-12-07)

Real sets now match the sheet's Tatsugiri strings for every Tatsugiri form
and Mega, and plain "Greninja" rows for Greninja-Bond. Each fetched paste
decides the form (stone for Mega, Battle Bond ability for Greninja-Bond),
per Vanny's decision in `docs/investigations/reg-m-d-sample-teams.md`.
Manually verified on `npm run dev:web`: Reg M-D Calc lookups for
Tatsugiri-Droopy-Mega and Latias-Mega show sets. The live retest is
deferred to `[Reg M-D Real Sets Live Retest] — Leg 1` because a GitHub
Actions outage held the deploy. See commit 7be1603.

## [Reg M-D Real Sets Live Retest] — Leg 1 (2026-12-07)

Vanny checked the live site in a private window once `deploy-web.yml` had
deployed bf850ed, which includes 7be1603: Reg M-D Calc lookups for
Tatsugiri-Droopy-Mega and Latias-Mega show sets. Run 47900680940, held
over from the outage, still shows as queued for 8431438 and can't be
cancelled; if it ever runs, push to `main` again to redeploy. See commit
bf850ed.

## [Reg M-D Data Cross-check] — Leg 1 (2026-12-07)

Retried Serebii's items page (still no Heatranite, Tatsugirinite,
Latiasite or Latiosite) and Bulbapedia (still 403), then closed gaps 4, 5
and 7 in `docs/investigations/reg-m-d.md` on Showdown's `items.ts`,
`@smogon/calc` and the VGCPastes M-D tab, which all use the four
spellings. See commit f98d9d1.
