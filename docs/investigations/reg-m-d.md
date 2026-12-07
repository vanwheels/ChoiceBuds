# Regulation M-D research

Research for `TODO.md`'s `[Reg M-D Data Research] — Leg 1`, done
2026-11-24, eight days before Reg M-D launches. Sources follow
`.claude/rules/external-data-sources.md`: Serebii manual research
(exception #2) and Showdown source reads (exception #7). Bulbapedia's
"Ranked Battles Seasons in Pokémon Champions" and "Regulation Sets in
Pokémon Champions" pages returned HTTP 403 to automated fetches, so
nothing here is cross-checked against Bulbapedia. A 2026-12-07 retry
still got 403s, so Showdown and the VGCPastes M-D tab stand in for it
(gap 5).

Status of each change: **confirmed** means a primary source states it.
**Provisional** means it comes from Showdown's mainline `data/`, which
models Legends Z-A rather than Champions, and needs re-checking once
Serebii publishes it. **Datamined** means it's from the pre-launch
datamine Vanny relayed (§9), and needs a Serebii re-check after launch.
**Open** means no source has it yet.

## Sources read

| Ref | URL | Read |
|---|---|---|
| S1 | serebii.net/pokemonchampions/rankedbattle/seasonm-7.shtml | 2026-11-24 |
| S2 | serebii.net/pokemonchampions/rankedbattle/seasonm-8.shtml | 2026-11-24 |
| S3 | serebii.net/news/2026/25-November-2026.shtml (M-D announcement, posted 02:00 GMT 25 Nov) | 2026-11-24 |
| S4 | serebii.net/pokemonchampions/rankedbattle/regulationm-d.shtml | 2026-11-24 |
| S5 | serebii.net/news/2026/November.shtml, 18-11-2026 entry (M-D balance changes) | 2026-11-24 |
| S6 | serebii.net/pokedex-champions/heatran/, /tatsugiri/ | 2026-11-24 |
| S7 | serebii.net/pokemonchampions/items.shtml | 2026-11-24 |
| D1 | smogon/pokemon-showdown `data/pokedex.ts`, `data/items.ts` (master) | 2026-11-24 |
| D2 | `@smogon/calc` in node_modules, `dist/data/items.js`/`species.js` | 2026-11-24 |
| DM1 | Pre-launch datamine, relayed by Vanny (§9) | 2026-12-01 |
| GD | Launch game data diff, [`reg-m-d-game-data-diff.txt`](reg-m-d-game-data-diff.txt), from Vanny, "reliable" (§10) | 2026-12-02 |
| S8 | serebii.net/pokemonchampions/rankedbattle/seasonm-9.shtml; regulationm-d.shtml and pokedex-champions/{tatsugiri,greninja,latias,latios} re-read | 2026-12-02 |
| D3 | smogon/pokemon-showdown `data/mods/champions/learnsets.ts`, `moves.ts`, `abilities.ts` at master after 273d6e767 ("Implement Champions v1.3.0 data") and d5a4a8f1e (balance changes) | 2026-12-02 |
| S9 | serebii.net/pokemonchampions/items.shtml re-read; Bulbapedia's two pages above retried (403) | 2026-12-07 |
| D4 | smogon/pokemon-showdown `data/items.ts` at master 20923d437 | 2026-12-07 |
| VP | VGCPastes sheet, "Champions M-D" tab (the tab `services/vgcPastes.ts` reads) | 2026-12-07 |

Showdown's `data/mods/champions/` has no M-D changes yet. Its last commit
was 2026-11-15, Last Resort. No source returned a 404 except
`seasonm-9.shtml`, which isn't published yet.

## 1. Seasons (`config/seasons.ts`)

| Season | Regulation | Dates | Status | Source |
|---|---|---|---|---|
| M-7 | Reg M-C | 2026-10-07 to 2026-11-04 | confirmed | S1 |
| M-8 | Reg M-C | 2026-11-04 to 2026-12-02 | confirmed | S2. S5's 04-11 entry: "until December 2nd at 01:59 UTC" |
| M-D seasons | Reg M-D | not published | open | S4's seasons table is empty and `seasonm-9.shtml` 404s |

- One search summary gave M-7's end as November 5. S1 itself says
  "October 7th 2026 - November 4th 2026", and S2 starts M-8 on November 4,
  so November 4 is correct.
- Reg M-D runs **2026-12-02 to 2027-03-03** (S3, S4). S4 says it covers
  "three further seasons", which presumably means M-9 to M-11. Per
  `seasons.ts`'s own header, don't infer their dates. Add them only once
  Serebii or Bulbapedia publishes the rows.

## 2. Species roster (`utils/pokemonRules.ts`)

S3 says "A total of 24 new Pokémon and 4 Mega Evolutions will be added".
S4's "Newly Useable Pokémon" table, read in full, has only 7 rows:

| Dex | Species | Status |
|---|---|---|
| 0485 | Heatran | confirmed (S4) |
| 0977 | Dondozo | confirmed (S4) |
| 0978 | Tatsugiri (Curly/Droopy/Stretchy) | confirmed (S4; three Mega rows with icons `978-m`/`-md`/`-ms` imply all three forms) |
| — | 20 further species | **datamined** (DM1, §9) |
| — | 1 remaining slot of S3's count | **open**: possibly Ash-Greninja (§9) |

- Heatran is the first Legendary legal in Champions. S4 calls it "the
  first Sub Legendary Pokémon".
- Tatsugiri's three forms differ only cosmetically in stats, but PokeAPI
  splits them into separate resources. Check whether
  `canonicalizeCosmeticVariantSlug` should collapse them, as it does for
  Squawkabilly. Commander behaves the same for all three, so collapsing is
  likely right. Confirm against PokeAPI's live slugs.
- No banned items or moves are mentioned. Legality stays species-only.

## 3. Mega Evolutions (`config/megaEvolution.ts`, `megaAbilities.ts`, `vgcData.ts`)

| Mega | Stone | Ability | Base stats | Status |
|---|---|---|---|---|
| Mega Heatran | Heatranite | Water Compaction (+2 Def when hit by a Water move) | 91/120/106/175/141/67 (700) | ability and stats confirmed (S3, S6). Stone confirmed as Heatranite (D2, D4, VP; S9 still doesn't list it) |
| Mega Tatsugiri (Curly/Droopy/Stretchy) | Tatsugirinite | Premium Grade (+1 SpA on switch-in) | 68/65/90/135/125/92 (575), all three forms | stats confirmed (S6). Stone confirmed as Tatsugirinite (D2, D4, VP). Ability name from Vanny, 2026-11-24. S6's ability field is still blank, and D1 holds placeholder base abilities (Commander/Storm Drain), the same pattern Reg M-C's Megas had before launch. Effect from S3 |

- S3 says "4 Mega Evolutions". S4's four Mega rows are Mega Heatran plus
  three Mega Tatsugiri forms, so no Mega for an unnamed species is implied.
- `@smogon/calc` already has `Heatran-Mega` and a `Tatsugirinite` entry
  (D2). The stats are in the calc dex already, so only legality and the
  ability need wiring.
- **Shape problem:** `MEGA_STONE_TO_SPECIES` maps one stone to a single
  `{ species, suffix }`. Tatsugirinite maps to three base forms, each with
  its own Mega (D1 `megaStone`: Tatsugiri → Tatsugiri-Curly-Mega,
  Tatsugiri-Droopy → Tatsugiri-Droopy-Mega, and so on). The build leg has
  to decide whether forms collapse under one Mega, matching the roster
  decision above, or the table gains a per-form mapping.
  Resolved in Leg 4: a per-form mapping. `MULTI_FORM_MEGA_STONES` holds
  Tatsugirinite's three rows, `MEGA_FORMS` flattens both tables, and bare
  "Tatsugiri" aliases to `tatsugiri-curly` for the stone lookup.
- `hitReactiveAbilities.ts` already has `water-compaction`, because it's a
  mainline ability. No change is needed there.
- `onSwitchInAbilities.ts` needs `premium-grade` as a `stat` effect
  (`spa +1`, target self).
- `vgcData.ts`'s `VGC_MEGA_STONES` gets Heatranite and Tatsugirinite. S3,
  S4 and S5 announce no new hold items or berries.

## 4. Move balance changes (`config/championsMoveOverrides.ts`)

All of these are from S5, effective December 2:

| Move | Change |
|---|---|
| Screech | accuracy 85 → 100 |
| Rock Slide | accuracy 90 → 95; flinch chance 30% → 20% |
| Steel Wing | accuracy 90 → 100 |
| Metal Sound | accuracy 85 → 100 |
| Frost Breath | accuracy 90 → 100 |

- `ChampionsMoveOverride` has `accuracy` and `description` but no
  secondary-chance field. Rock Slide's flinch change goes in through
  `description`, which is how `iron-head`'s existing row handles its own
  flinch text.
- Accuracy doesn't feed damage, so `getChampionsCalcMoveOverride` should
  need nothing. Confirm in the build leg.

## 5. Movepool additions (`config/championsMovepoolChanges.ts`)

S5 lists moves newly learnable as of December 2:

| Move | Species |
|---|---|
| Psych Up | Alakazam, Starmie, Mr. Mime, Mawile, Altaria, Castform, Absol, Roserade, Weavile, Rotom (all six forms: base, Heat, Wash, Frost, Fan, Mow), Liepard, Musharna, Audino, Cofagrigus, Slurpuff, Drampa, Annihilape |
| Slack Off | Emboar |
| Roost | Beedrill, Hydreigon |
| Tailwind | Emolga |
| Wonder Room | Umbreon |
| Play Rough | Vaporeon, Jolteon, Flareon, Espeon, Umbreon, Leafeon, Glaceon |

- **Mechanism gap:** `CHAMPIONS_MOVEPOOL_ADDITIONS` is consulted only when
  PokeAPI has no Champions-tagged moves for a species (the
  `hasChampionsMoveData` gate in `useGameData.ts`). Every species above
  has Champions tag data already, so a row there would never apply. These
  additions have to bypass that gate, as the existing
  `CHAMPIONS_PATCH_MOVEPOOL_REMOVALS` does, because PokeAPI's tag snapshot
  predates the patch. They also have to be regulation-scoped (§7).
- **Conflict:** `CHAMPIONS_MOVEPOOL_REMOVALS['mr-mime']` removes
  `psych-up`, but the patch adds it to Mr. Mime. That removals table is
  gated too, so it shouldn't fire for a tagged species. Even so, the build
  leg should order patch additions after every removal and add a test for
  Mr. Mime.
- Rotom's forms are separate PokeAPI slugs (`rotom-heat` and so on), so
  each one needs its own row.
- **Added species' own movepools (Leg 16):** on 2026-12-01 none of the 23
  M-D species (25 slugs) had PokeAPI `champions`-tagged moves, and
  Showdown's mod had no M-D learnsets. Per Vanny, each gets SV ∪ Z-A
  (`config/championsInterimMovepools.ts`) in the interim, chosen at fetch
  time (`services/learnsetMoveSelection.ts`). Expressing that as
  additions/removals against the all-time list would have needed ~30 hand
  rows per species. The same species skip the gated hand tables:
  `GLOBALLY_REMOVED_MOVES` lists Magma Storm, Crush Grip and Mist Ball,
  because no pre-M-D species learned them. Kinds on that date: SV-only
  (Flygon, the six Regis), Z-A-only (Kecleon), both (the rest).
  Superseded 2026-12-02 by Leg 17: the exact §10 lists in
  `config/championsRegMdMovepools.ts`, applied always-on at the read
  boundary (tagged or not), and the interim path is gone.

## 6. Ability changes (`config/championsAbilityOverrides.ts`)

Both are from S5:

| Ability | Change |
|---|---|
| Flash Fire | the Fire boost now persists through Mega Evolution |
| Stalwart | also ignores the opponent's substitutes |

- The app doesn't track Flash Fire's boost state, and only
  `typeImmunityAbilities.ts` references it. Stalwart is Mega Skarmory's
  ability (`megaAbilities.ts`). Neither has modeled behavior here, so both
  changes are description overrides only.

## 7. Regulation scoping (decided by Vanny, 2026-11-24)

The §4–6 balance changes take effect from Reg M-D onward. They must not
show in M-C or earlier calcs, or in those teams' move and ability text.
Every override table today applies globally:

- `useGameData.ts`'s `getCachedMove`, `getCachedAbility` and
  `getCachedSpeciesLearnset` apply move, ability and movepool overrides
  with no regulation input.
- `damageCalcEngine.ts` calls `getChampionsCalcMoveOverride(moveName)`,
  also with no regulation input.

The calc already holds a `regulationId` (`CalcPage.tsx`), and team surfaces
have `team.regulation`. A dated patch layer therefore needs a regulation
parameter threaded through those getters to roughly 8 caller files.
Surfaces with no regulation of their own default to the latest
regulation (confirmed by Vanny, 2026-11-24: Box and other regulation-less surfaces show the latest balance). Existing global overrides
(launch-era corrections, Archaludon's patch removals) keep applying to
every regulation. Only new dated entries get scoped.

## 8. Not applicable

- ~~No items added or removed (S3, S5).~~ Superseded by DM1: eight hold
  items plus two Mega Stones (§9).
- No move power or type changes, and no new moves (S5).

## 9. Datamine batch 1 (DM1, 2026-12-01)

Relayed by Vanny the day before launch, described as "confirmed so far" by
the datamine. Vanny confirmed on 2026-12-01 that this list is final: these
species, Megas and items are the whole M-D addition, and Ash-Greninja is out.
Only stone spellings and the Megas' abilities stay provisional.

**Species.** Twenty beyond the §2 three: Grumpig, Flygon, Zangoose,
Seviper, Kecleon, Regirock, Regice, Registeel, Latias, Latios, Porygon-Z,
Regigigas, Cryogonal, Cobalion, Terrakion, Virizion, Regieleki,
Regidrago, Grafaiai, Flamigo. With Heatran, Dondozo and Tatsugiri that's
23 species against S3's 24. The datamine flags Ash-Greninja (Battle Bond)
as possible. Base Greninja is already legal from M-A, so Ash-Greninja
would be a form and an open question, not a roster add, until confirmed.
The build leg checks each slug against PokeAPI's live resources. Regional
or alternate forms of these species aren't implied.

**Megas.** Mega Latias (Latiasite) and Mega Latios (Latiosite), alongside
§3's Heatran and Tatsugiri. That makes four Mega *species*, which fits
S3's "4 Mega Evolutions" if it counted species. It conflicts with S4's
Mega table, which listed only Heatran's and Tatsugiri's four rows, so S4
was either incomplete or DM1 is wrong. The Serebii re-check settles it.
Abilities and stats are the mainline ones (Levitate, D1/D2) and stay
provisional until Serebii lists them, since Champions has changed Mega
abilities before.

**Items.** Choice Band, Choice Specs, Assault Vest, Weakness Policy, Toxic
Orb, Flame Orb, Adrenaline Orb and Mirror Herb, plus Latiasite and
Latiosite. This contradicts S3/S5 (no items) and `vgcData.ts`'s header
("no Choice items, Assault Vest... exist in this game").

- **Scoping gap:** `VGC_HOLD_ITEMS` is one global pool, and every
  `CHAMPIONS_RULESETS` entry's `allowedItems` is empty. Adding these items
  shows them in M-A to M-C teams too, unless item legality becomes
  regulation-scoped the way §7 scoped balance changes. Decided by Vanny,
  2026-12-01: scope it. Each regulation's legal items are what it and
  earlier regulations added, the same cumulative model as species, and
  Mega Stones included.
- Built in Leg 13 (`config/regulationItems.ts`). Re-reading Serebii's M-B
  page for it (2026-12-01) showed M-B also added 15 hold items (Life Orb,
  Expert Belt, the weather rocks and others) and 16 Megas, including
  Raichu X/Y for an M-A species. Those are scoped to M-B too. M-A's page
  lists no item additions.
- `@smogon/calc` already models all eight, so damage needs no new logic.
  Choice Band/Specs, Assault Vest and Weakness Policy only need to be
  reachable from the calc's item picker. The orbs and Mirror Herb have
  no damage effect at selection time.

## 10. Launch-day data (GD, S8, D3; 2026-12-02)

GD is the game's own version diff: 32 new entries with full stats,
abilities and movepools, plus 47 changed entries (the §5 additions,
listed per form including Megas and Castform/Rotom forms). It supersedes
DM1 where they differ:

- **Mega Tatsugiri's ability is Special Order**, not Premium Grade
  (GD, all three Megas; Serebii's Mega Tatsugiri entry agrees, effect
  "Sp. Atk +1 stage on entering battle"). Applied: `megaAbilities.ts`,
  `onSwitchInAbilities.ts`.
- **Greninja (Battle Bond) is a Reg M-D addition** (GD `0658001`, S8's
  regulation table). This reverses DM1's "Ash-Greninja is out": it's the
  Battle Bond form, not Ash-Greninja (no form change; Serebii: "+1 Atk,
  SpA and Spe once per battle on a KO", and it can Mega Evolve into Mega
  Greninja). Its movepool equals base Greninja's (D3 `greninjabond: {}`
  inherits Greninja's). Showdown id `Greninja-Bond`, PokeAPI
  `greninja-battle-bond`; male-only (GD gender ratio 1, as Latios). Applied
  (Leg 20): `regulationRosters.ts`'s `REG_MD_ADDED_FORMS`,
  `championsRegMdMovepools.ts`, `megaEvolution.ts`, Battle Bond's
  description in `championsAbilityOverrides.ts`.
- **Mega Latias/Latios are Levitate**, stats mainline. Every new entry's
  stats and abilities match mainline, so no stat/ability overrides apply.
- **Movepools.** GD lists each new species' full Champions movepool, and
  Megas and Tatsugiri's forms share their base's list. After dropping
  GD's entries that are in `GLOBALLY_REMOVED_MOVES` (Poison Tail,
  Astonish, Camouflage, Metal Claw, Double Kick, Tera Blast, Splash:
  learnset-table leftovers no species can use in Champions), GD matches
  D3's learnsets exactly for all 24 species. Applied for the 23 Leg 16
  species: `config/championsRegMdMovepools.ts` (Leg 17), and Greninja
  (Battle Bond) (Leg 20).
- **Changed entries.** D3's learnset diff over pre-M-D species is exactly
  GD's changed list, which matches §5's dated additions (already applied).
  D3's balance-change moves match §4, and its Flash Fire change matches §6.
- **Seasons.** M-9 runs 2026-12-02 to 2027-01-06 (S8). Applied.
- **Items.** S8's regulation page lists DM1's eight items as new. Mega
  Stone spellings for Heatran/Tatsugiri/Latias/Latios still aren't on
  Serebii's items page.
- **Stale removed-moves rows (pre-existing).** Ten moves in
  `GLOBALLY_REMOVED_MOVES` already had learners in D3 before M-D (Slash
  with 36, plus Milk Drink, Drum Beating, Court Change, Pyro Ball,
  Overdrive, Shift Gear, Zing Zap, Jaw Lock, Glaive Rush). Nine more
  gained M-D learners (Magma Storm, Crush Grip, Mist Ball, Luster Purge,
  Conversion, Thunder Cage, Dragon Energy, Doodle, Order Up), plus
  Conversion 2. All 20 removed (Stale Globally Removed Moves, Leg 1),
  checked against a learnset snapshot at Showdown commit 362d3972f. Seven
  `isNonstandard: "Past"` moves with no learners (Blood Moon, Astral
  Barrage, Dragon Hammer, Hyper Drill, Revelation Dance, Spin Out, Triple
  Dive) were left off: `championsMoveOverrides.ts` balance-patches them, so
  the game still has them.

## Gaps to close after launch (~2026-12-02)

1. ~~The other 21 Reg M-D species~~: 20 named by DM1 (§9), plus
   Greninja (Battle Bond) per GD (§10).
2. ~~The M-D season rows~~: M-9 added (§10). M-10/M-11 waived by Vanny
   (2026-12-02); add them when their dates matter
   (`[Reg M-D Season Rows] — Leg 1`).
3. ~~Mega Tatsugiri's ability name~~: Special Order (GD, §10).
4. ~~Heatranite and Tatsugirinite on S7~~: S9 still doesn't list
   either, so confirmed on D2, D4 and VP instead, which all use those
   spellings (VP: 15 and 13 sets). Decided by Vanny, 2026-12-07.
5. ~~A Bulbapedia cross-check of everything above~~: Bulbapedia still
   403s (S9), so closed on Showdown (D3, D4) plus VP per Vanny,
   2026-12-07. VP has sets for 20 of the 24 M-D species (none yet for
   Grumpig, Seviper, Kecleon or Porygon-Z) and for six of DM1's eight
   items (none yet for Flame Orb or Adrenaline Orb). VP is usage data, so
   a missing species or item there is no evidence against legality, and
   nothing on it contradicts the doc.
6. ~~Showdown's `champions` mod cross-check of the S5 balance changes~~:
   matches (D3, §10).
7. ~~Latiasite/Latiosite spelling against S7~~: same as 4. S9 doesn't
   list them; D2, D4 and VP (8 and 2 sets) spell them Latiasite and
   Latiosite. ~~Mega Latias/Latios's
   abilities~~: Levitate (GD, §10).
8. ~~DM1's eight hold items against S7~~: final per Vanny (2026-12-01).
