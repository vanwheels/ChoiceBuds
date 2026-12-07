# Reg M-D Sample Teams: sheet name variants

Source: the VGCPastes sheet's "Champions M-D" tab, pulled 2026-12-07 via the
gviz CSV export. 171 teams, 121 unique species strings across the six
species columns; every row with a Pokepaste link had `EVs == Yes`.

## Sprite audit (Leg 1)

Each of the 121 strings was run through `resolveCatalogSpriteEntry`
(`utils/vgcPasteRowDisplay.ts`) against a roster built from PokeAPI's full
`/pokemon` list, with the Mega tier backed by the same list's ids. 81
resolved through the roster, 39 through the Mega tier, and one missed:
`Tatsugiri-Mega`. There is no form-less Tatsugiri Mega slug, only
`tatsugiri-{curly,droopy,stretchy}-mega`. It now maps to
`tatsugiri-curly-mega`, since bare "Tatsugiri" is Curly in Showdown and in
`config/megaEvolution.ts`'s base-species alias. Per-variant tests live in
`vgcPasteRowDisplay.test.ts`.

## Variants for Leg 2 (real-sets matching)

Counts are team appearances on the tab.

| Sheet string | Teams | Sprite shown | Real-sets question for Leg 2 |
|---|---|---|---|
| `Tatsugiri` | 5 | Curly | Bare name; Showdown pastes write Curly this way. Which target(s) should it feed? |
| `Tatsugiri-Droopy` | 1 | Droopy | Exact form. |
| `Tatsugiri-Stretchy` | 3 | Stretchy | Exact form. |
| `Tatsugiri-Mega` | 9 | Curly Mega | Form unknown from the text alone; the paste itself names the form. Feed Curly only, all forms, or read the paste? |
| `Tatsugiri-Curly-Mega` | 1 | Curly Mega | Exact form. |
| `Tatsugiri-Droopy-Mega` | 1 | Droopy Mega | Exact form. |
| `Tatsugiri-Stretchy-Mega` | 2 | Stretchy Mega | Exact form. |
| `Greninja` | 3 | Greninja | Plain name; no `Greninja-Bond` string appears on the tab. Should these rows feed a Greninja-Bond target? |
| `Heatran` / `Heatran-Mega` | 61 / 15 | base / Mega | Mega rows should feed Heatran-Mega. |
| `Latias` / `Latias-Mega` | 7 / 8 | base / Mega | Same. |
| `Latios` / `Latios-Mega` | 4 / 2 | base / Mega | Same. |

Other Mega spellings on the tab (`Floette-Eternal-Mega` and `Floette-Mega`,
`Garchomp-Mega` and `Garchomp-Mega-Z`, `Raichu-Mega-X`/`-Y`) were already
present in M-C and resolve unchanged.
