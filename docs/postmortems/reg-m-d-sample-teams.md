# Post mortem: Reg M-D Sample Teams

2026-12-07. Four legs, planned in a67c889.

## What shipped

- **Sample Teams Leg 1** (bf37059): the Sample Team Catalog reads the
  sheet's "Champions M-D" tab (171 teams). An audit of all 121 species
  names on it found one sprite miss, `Tatsugiri-Mega`, now mapped to
  Curly's Mega.
- **Sample Teams Leg 2** (7be1603): real-sets matching loosened for
  Tatsugiri (any sheet spelling feeds every form and Mega lookup) and
  Greninja (plain rows feed Greninja-Bond), with the fetched paste deciding
  the form. 12 new tests in `vgcRealSets.regMd.test.ts`.
- **Real Sets Live Retest Leg 1** (bf850ed): live check of Leg 2 on the
  deployed site, split out when a GitHub Actions outage held the deploy.
- **Data Cross-check Leg 1** (f98d9d1): closed gaps 4, 5 and 7 in
  `docs/investigations/reg-m-d.md` on Showdown `items.ts`, `@smogon/calc`
  and the VGCPastes M-D tab, because Serebii still doesn't list the four
  M-D stones and Bulbapedia still returns 403.

## What went well

- Planning read the real tab before scoping. It found the four Tatsugiri
  Mega spellings and the unmarked Greninja rows, so the milestone was sized
  as three systems instead of a one-line tab-map change.
- The cross-check leg had its fallback (Showdown + VGCPastes) decided at
  planning. When Serebii and Bulbapedia were still unavailable, it closed
  in one pass with no mid-leg decision.
- Leg 1's full-tab audit (121 names) found the one sprite miss up front,
  as `.claude/rules/lookup-table-coverage.md` asks.

## What didn't / friction points

- A GitHub Actions outage held the Leg 2 deploy, so its live retest became
  its own leg. Run 47900680940 (for 8431438) is still stuck as queued and
  can't be cancelled. `deploy-web.yml`'s `concurrency: pages` group should
  keep it from overwriting a newer deploy.
- Leg 2 exposed that `useVgcRealSetsCache` never drops an entry. Any
  browser that had looked up Tatsugiri-Droopy-Mega before 7be1603 keeps
  the old empty result after the fix ships. The live retest used a private
  window to get around it. Nothing in the leg's plan asked what happens to
  results cached before a matching change.

## Scope creep observed

- Cache invalidation was the obvious thing to absorb into Leg 2. It was
  filed as `[Real Sets Cache Invalidation] — Leg 1` (8431438) instead.
- None otherwise. Four legs as planned plus the outage-forced split.

## What changes for the next milestone

- A change to how a cached result is computed (matching, parsing,
  derivation) has to say what happens to entries cached before it: clear
  them, version-stamp them, or file a TODO. Then verify the change in a
  fresh profile.
