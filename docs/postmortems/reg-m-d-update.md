# Post Mortem: Reg M-D Update

**Shipped:** 2026-11-24 to 2026-12-02 (21 legs: Legs 1-8 and 10-20 plus
two pulled-in Unscheduled legs; planned in `18b263b`, deferred in
`69c9ba2` pending launch data, resumed in `14a1f54`). Released in part as
v0.17.0 and v0.18.0.

## What shipped

1. **Pre-launch (2026-11-24, Legs 1-8, 10):** Reg M-D as a selectable
   regulation (`6f3f00d`), Heatran/Dondozo/Tatsugiri and their Megas
   (`764e936`, `7bce07e`), the dated regulation patch layer
   (`069c553`) and the Dec 2 move, movepool and ability changes on it
   (`fe03144`, `7a501ab`, `5b60012`), bare Tatsugiri mapped to Curly
   (`879823b`).
2. **Datamine batch (2026-12-01, Legs 12-14, 16):** DM1's 20 species and
   Mega Latias/Latios (`50aef0c`), cumulative per-regulation item legality
   in Validate Team (`e89c6f7`) and in the team/calc item pickers
   (`caf53d0`), an interim SV ∪ Z-A movepool for untagged M-D species
   (`49f9f2d`).
3. **Launch day (2026-12-02, Legs 17, 19, 20):** game data corrections
   (Mega Tatsugiri → Special Order, Season M-9; `8bf8284`), exact
   Champions movepools for all 23 species replacing the interim path
   (`f382cc1`), Greninja (Battle Bond) legal in M-D (`b9b744e`).
4. **Splits (Legs 11, 15, 18, Audit Script Split):** rosters, movepool
   tables, `useGameData`/`useDamageCalc` and the audit script, each run as
   its own leg before a feature leg would have pushed a file past the cap.
5. **Pyroar Species Legality Alias** (`a6a8118`): bare and gendered Pyroar
   imports now pass Validate Team.

Line 4 of Done when (M-D's seasons) closed with M-9 only: Vanny waived the
M-10/M-11 rows on 2026-12-02. Leg 9's other gaps (Mega Stone spellings,
Bulbapedia cross-check, the VGCPastes M-D tab) moved to Unscheduled as
`[Reg M-D Data Cross-check] — Leg 1`, still blocked on outside data.

## What went well

- The dated patch layer (Leg 5) made every later balance change a table
  row: M-C teams and calcs never saw an M-D value, and no surface needed a
  second change.
- The planning-time `wc -l` check worked: four split legs ran before the
  feature legs that would have overflowed `pokemonRules.ts` (637 lines),
  `championsMovepoolChanges.ts` (800), `useGameData.ts` (569) and the
  audit script (549).
- Leg 17's test parses the launch game data diff directly and checks every
  species, so the movepool table can't drift from its source unnoticed.
- Deferring the milestone on 2026-11-24 instead of guessing unpublished
  data kept the guessed-data surface small: only Levitate and the stone
  spellings were provisional.

## What didn't / friction points

- Interim data shipped in a release: v0.18.0 carried the SV ∪ Z-A
  movepools and a provisional Mega Tatsugiri ability, both replaced the
  next day. The changelog had to un-say "until Champions data is out".
- Pre-launch secondary sources were wrong once: Serebii's Premium Grade
  for Mega Tatsugiri became Special Order in the game data.
- Greninja (Battle Bond) surfaced only in the launch diff, and adding a
  second legal form of an existing species exposed two consumers keyed on
  species name rather than form: the Species Clause check and the calc
  forme toggle (both filed in Unscheduled).
- A COMPLETED.md hash was wrong again (Leg 14, fixed in `967736f`) despite
  the global paste-from-`rev-parse` rule.
- Prettier drift needed two standalone style commits (`90bb2b7`,
  `dfb4926`), each caught only at release time.
- Leg numbering ran 1-20 out of order (11, 15, 18 inserted; 9 never
  closed), which made the clause map in TODO.md necessary to read status.

## Scope creep observed

- Pyroar Species Legality Alias and Audit Script Split were pulled into
  the milestone from Unscheduled (`a826522`). Both small and adjacent;
  recorded as such rather than absorbed silently.
- Leg 20's `/leg-review` follow-up shared the Greninja-Bond slug mapping
  across two files, which is in-scope cleanup, not creep.

## What changes for the next milestone

- Run `npm run format:check` before each leg's commit, not only at
  release, so formatting never needs its own commit.
- When adding a new form of an already-legal species, grep consumers that
  key on species name or forme lists (`teamValidation.ts`, `calcFormes.ts`,
  sprite and import-slug maps) and test the form there before closing.
- Mark every guessed or pre-launch value in `config/` with a
  `PROVISIONAL:` comment naming its source; the post-launch leg greps for
  them, and a release while any remain lists them in its notes.
- Write the COMPLETED.md hash in the same shell call as the commit
  (`git commit ... && git rev-parse HEAD`), so there is never a gap to
  type it from memory.
