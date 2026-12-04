# Click-Outside Dismiss Audit

Audit for Click-Outside Dismiss Leg 1 (2026-12-03). It covers every dropdown,
popover and popup in `src/renderer` (skipping `_archived/`) and records which
modals Leg 2 wires to backdrop-click close.

## Shared mechanism

`hooks/useDismissable.ts` calls `onDismiss` on Escape or on a `mousedown`
outside its ref. Leg 1 added three options so every popover can use it
instead of its own listeners:

- `enabled`: listeners attach only while the popover is open. For components
  that stay mounted while closed.
- `ignoreRefs`: extra nodes that count as inside. A portaled panel isn't a DOM
  descendant of its trigger, so without this a mousedown on the trigger closes
  the panel and the trigger's own click reopens it.
- `dismissOnScroll`: also dismiss on resize and on any scroll outside the
  panel and ignored nodes. For fixed-position panels whose position is
  computed once when they open.

## Popovers and dropdowns

All of these close on an outside click.

| Component | How | Notes |
|---|---|---|
| AbilityPickerPanel, ItemPickerPanel, MovePickerPanel, NaturePickerPanel | hook | Rendered in `FloatingCardPanel` from `EditOverlays`, and inside `CalcDropdown` |
| SpeciesPickerCard, SavedSetPicker, StatsColumn | hook | |
| RealSetsButton, RegulationBadge, TeamValidationButton, TeamVisibilityBadge | hook | |
| TeamPickerDropdown | hook | Used by RecordMatchForm, CalcTeamTray, SpeedTiersPage, TypeMatchupPage |
| CalcAutocomplete, CalcStatusPanel, CalcTypeOverride | hook | |
| ContextMenu | hook, `dismissOnScroll` | **Migrated in Leg 1** from inline listeners |
| MobileFilterPopover | hook, `enabled` + `ignoreRefs` + `dismissOnScroll` | **Migrated in Leg 1** (used by TeamsPage, BoxMobileHeaderControls) |
| TeamOverflowMenu | hook, `enabled` + `ignoreRefs` + `dismissOnScroll` | **Migrated in Leg 1** |
| CalcDropdown | through its panel's hook | Not migrated, see below |
| Sidebar mobile drawer | backdrop `onClick` | A drawer with a real backdrop, not a popover. It already closes on a backdrop click |

**CalcDropdown** was listed in the TODO item as having its own outside-click
handler. It doesn't. Its panel content (NaturePickerPanel, CalcStatusPanel,
CalcTypeOverride) already owns dismissal through the hook. The trigger's
`onMouseDown` only records whether the panel was open, so that the trigger's
own click doesn't reopen what that same mousedown just closed. Removing this
would mean passing the trigger ref into each panel component, and those panels
are also used outside CalcDropdown. That's a change to the panels' API with no
change in behavior, so it was left alone.

**TagChipInput** deliberately doesn't clear its query on an outside click. Its
results render as siblings outside its own DOM, so a mousedown-based clear
fired on the mousedown that started a click on a result (see its header
comment). Excluded by design.

## Modals (Leg 2)

The exclusion rule is that closing would lose text the user typed. In this
audit a **search or filter query doesn't count**: it's quick to retype and
holds no work. Add Pokémon is included in Leg 2 explicitly, and a search query
is the only text it holds. Excluded modals hold composed content: a name, a
paste, or form fields.

| Modal | Typed input | Leg 2 |
|---|---|---|
| AddPokemonStatTable (Add Pokémon) | search query (TagChipInput) | **Cover** |
| AddToTeamDialog | none | **Cover** |
| ExportTeamModal | none (read-only export text) | **Cover** |
| ReleaseNotesModal | none | **Cover** |
| TeamExportImageModal | none | **Cover** |
| profile/AddTeamToProfileDialog | none | **Cover** |
| profile/FavoritePokemonEditor | species search only; shiny/public toggles commit immediately | **Cover** |
| VgcPasteCatalogModal | search query | **Cover** |
| BoxEntryModal | inline rename draft | Already wired (`onOverlayClick={onClose}`); a backdrop click mid-rename drops the draft. Leg 2 leaves it as is |
| ImportTeamModal | pasted team text, team name, author | **Exclude** |
| SaveToLibraryDialog | build name | **Exclude** |
| TeamSheetPdfModal | battle team number + name | **Exclude** |

### Outside Leg 2's scope (not `Modal.tsx`)

- **CalcPopup**: its own overlay shell that stays mounted when hidden, so
  closing it loses nothing. It has no backdrop-click close today. Leg 2 is
  scoped to `Modal.tsx`, so adding one would be a separate decision.
- **WebAuthScreen**: its own overlay that already closes on a backdrop click,
  even though it holds typed email/password fields. This breaks the exclusion
  rule above. Filed as an Unscheduled TODO item rather than fixed here.
