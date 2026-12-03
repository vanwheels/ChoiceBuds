# Calc Type Override: scope

Scoping for `[Calc Type Override] — Leg 1`. Goal: let the calc change a
Pokémon's current typing (Protean/Libero, Color Change, Soak, Burn Up),
with STAB and type effectiveness following the new typing. Tera is out of
scope (not in Champions).

## What `@smogon/calc` 0.11.0 already does

Checked against `node_modules/@smogon/calc/dist` and probe scripts run on
2026-12-03.

- `new Pokemon(gen, name, { overrides: { types } })` drives both sides of
  the damage formula: defender effectiveness reads `defender.types`
  (`mechanics/gen789.js`), attacker STAB reads `hasOriginalType` (the same
  array), and grounding (Flying vs. Earthquake) follows it too. Probe: a
  Water-typed Charizard took 2× Thunderbolt, took Earthquake, lost STAB on
  Flamethrower and gained it on Surf.
- **Pitfall: a single-type override doesn't stick.** `overrides` is applied
  with a deep `extend`, which merges arrays by index, so `types: ['Water']`
  over Fire/Flying gives `['Water', 'Flying']`. Assigning `pokemon.types`
  after construction doesn't help either: `calculate()` clones the Pokémon,
  and the clone re-merges over the base species. What works is padding the
  second slot with the calc's typeless type: `['Water', '???']` survives
  the clone, and `'???'` is neutral to every attacking type.
- **Protean/Libero attackers already get STAB on every move.**
  `getStabMod` grants it whenever the ability is present. So for Protean
  the override matters defensively (what type it is after its last move);
  the attacking side needs nothing. The calc doesn't model Gen 9's
  once-per-switch-in limit. Left as is: whether Champions has that
  limit is unverified, and changing it is outside this item.

## Decisions

**State: per Pokémon, on `CalcPokemonState`.** Add
`typeOverride: TypeName[] | null` (null = the species' own typing). Typing
belongs to the Pokémon, not the side or field, so this puts it on each
side automatically. Clear All resets it for free through
`defaultPokemonState()`. Field reset and boost reset leave it alone. Calc
state is never persisted, so no stored data shape changes.

**A species change clears it.** `useCalcState`'s `setPokemon1/2` resets
`typeOverride` to null when an update changes `species` and doesn't set
`typeOverride` itself. In-game, Mega Evolution or a forme change replaces
the typing. Every load path (Team, Box, opponent tray, real sets, drag-drop)
goes through these setters, so one rule covers all of them.

**Engine: one pure helper.** `toCalcTypes(override)` returns the
`overrides.types` array, padding a single type with `'???'` (the pitfall
above). `buildPokemon` passes it when `typeOverride` is set. Everything that
builds a calc Pokémon goes through `buildPokemon`: results, the type-only
fallback, boosted stats, speed. Typing doesn't change stats, so speed
order and Speed Tiers are unaffected.

**Typeless is a pickable typing.** Burn Up on a pure Fire type (or Double
Shock on a pure Electric type) leaves it typeless. It is offered as
"Typeless" (`['???']`), and only as a whole typing. On a dual type, Burn
Up leaves the other type, which is just a one-type pick.

**Not covered:** third types from Forest's Curse and Trick-or-Treat. The
calc supports only two type slots, and neither move is a VGC staple.
Revisit if one becomes relevant.

## UI

A **Type** row in the Pokémon panel next to Species. It shows the current
typing as `TypeBadge`s: the species' typing by default, the override when
one is set. Clicking it opens a `CalcDropdown` with:

- Type 1: the 18 types (`config/typeEffectiveness.ts`'s `ALL_TYPES`) plus
  Typeless.
- Type 2: None plus the 18 types, minus Type 1. Disabled when Type 1 is
  Typeless.
- A "Reset to species typing" button, shown only while an override is set.

While an override is set, the badges get an amber outline and a tooltip
reading "Changed from Fire/Flying", so the user can't miss a stale override.
The row is always editable, with no edit-mode toggle (CLAUDE.md style rule).

Rejected: one-click Soak/Burn Up buttons. The generic two-slot picker covers
all four mechanics without a list of special cases. Adding shortcuts would
be a separate request.

The species' typing comes from `useCalcSideStats.ts`
(`gen.species.get(...).types`) as a new `pokemon1SpeciesTypes`/
`pokemon2SpeciesTypes` on `UseDamageCalcReturn`, so the component does no
species lookup of its own.

## File sizes and ordering

`CalcPokemonPanel.tsx` (532 lines) and `CalcPokemonPanelFields.tsx` (355)
are both past the cap, and the UI leg adds to one of them. The existing
`[CalcPokemonPanel Split] — Leg 1` has to land first. The engine leg touches
neither. `damageCalcEngine.test.ts` is 389 lines, so the engine tests go in
a new `damageCalcEngine.typeOverride.test.ts`, matching
`damageCalcEngine.flashFire.test.ts`.

## Build legs

1. **Leg 2: state and engine.** `typeOverride` on `CalcPokemonState`, the
   clear-on-species-change rule in `useCalcState`, `toCalcTypes` +
   `buildPokemon`, and the species types exposed from `useCalcSideStats`.
   Tests written from the rules: a single-type override on a dual type
   drops the old second type (Soaked Charizard takes neutral Earthquake and
   2× Thunderbolt), STAB moves to the new type, Typeless takes neutral
   damage from everything, a species change clears the override, a
   non-species update keeps it, and Clear All clears it.
   Manual verification: no. Review: no (not persisted).
2. **Leg 3: Type row UI.** Comes after CalcPokemonPanel Split. A new
   `CalcTypeOverride.tsx` in the panel, plus an ARCHITECTURE/calc-popup
   note. Manual verification: yes.
