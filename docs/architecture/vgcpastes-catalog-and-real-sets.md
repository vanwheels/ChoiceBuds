# VGCPastes catalog and real sets

Two features read the community VGCPastes sheet, one regulation tab at a
time (`.claude/rules/external-data-sources.md`'s eighth exception).

## Sample Team Catalog

- `services/vgcPastes.ts` maps a regulation to its sheet tab
  (`REGULATION_TO_SHEET_TAB`), fetches the tab's CSV export, and keeps only
  rows the sheet flags with real EVs. Columns are read by fixed position;
  a header sanity check throws if the layout changes.
- `hooks/useVgcPastesCache.ts` holds the parsed rows per regulation.
- `utils/vgcPasteRowDisplay.ts` resolves the sheet's species text to a
  sprite slug. Form-less spellings the sheet uses (`Tatsugiri-Mega`) map
  to a default form, matching Showdown's bare-name convention.

## Real sets

- `services/vgcRealSets.ts` filters a regulation's cached rows to those
  naming a target species, fetches those pastes one at a time (never in
  parallel, for politeness), and merges the parsed sets by occurrence.
- Matching is exact on `toRealSetsSpeciesKey()` except where
  `sheetTokenFeeds` loosens it: any Tatsugiri string feeds every Tatsugiri
  lookup, and plain `Greninja` also feeds Greninja-Bond. The fetched paste
  then decides the form: the held stone for a Mega, Battle Bond for
  Greninja-Bond. Why: the sheet's species column drops form and Mega
  markers that the paste itself carries.
- `hooks/useVgcRealSetsCache.ts` caches results per (regulation, species)
  and never drops an entry, so a matching change doesn't reach lookups
  already cached (TODO.md's `[Real Sets Cache Invalidation] — Leg 1`).
- Consumers: `CalcRealSetsSection` (Calc, via `useCalcRealSetsLookup`) and
  `RealSetsButton` (Teams).
