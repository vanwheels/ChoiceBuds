/**
 * AddPokemonStatTable.tsx - Sortable Base-Stat Table for Adding a Pokémon
 * (Add Pokémon: Sortable Base-Stat Table Leg 1, see TODO.md)
 *
 * Replaces SpeciesPickerCard.tsx at TeamCard.tsx's trailing "+ Add Pokémon"
 * slot, PokemonCard.tsx's Roster Swap picker, and BoxPage.tsx's "+ New
 * Build" flow - SpeciesPickerCard.tsx itself is only still used by Battle
 * Logger's RecordMatchForm.tsx opponent picker now. Renders as a modal/
 * overlay (Modal.tsx) rather than in-slot: a 10-column stat table (sprite+
 * name, types, abilities, HP/Atk/Def/SpA/SpD/Spe, BST) doesn't fit
 * SpeciesPickerCard's 280px card width; the modal is `max-w-5xl` to fit
 * them without cramming.
 *
 * This file is the modal shell. Search/chip/sort state, the PokeAPI-cache
 * stats join, Mega form rows and their implicit chip matching live in
 * hooks/useAddPokemonTableRows.ts (see its header for the full writeup);
 * the table itself is AddPokemonStatTableGrid.tsx and the "From Box" row is
 * AddPokemonFromBoxStrip.tsx.
 *
 * TagChipInput (type/move/ability chips, see types/tagChip.ts) is the only
 * search input rendered - its typed query doubles as the plain species-name
 * filter (via `onQueryChange`), rather than this component also rendering
 * its own separate text box (an earlier pass did that - two search bars for
 * one search).
 *
 * `savedPokemon`/`onSelectSaved` (From Box) mirrors SpeciesPickerCard's own
 * opt-in pair exactly - same filtering rules, same omitted-means-no-section
 * behavior - so TeamCard.tsx's existing "From Box" support carries over
 * unchanged. Box's "+ New Build" flow (hooks/useBoxNewBuild.ts) omits them:
 * picking a Box entry from inside Box's own creation flow would be circular.
 */

import type { PokeAPICacheEntry, SavedPokemonEntry, SpeciesRosterEntry } from '../types/pokemon';
import type { RegulationId } from '../utils/pokemonRules';
import { ALL_TYPES } from '../config/typeEffectiveness';
import { useAddPokemonTableRows } from '../hooks/useAddPokemonTableRows';
import Modal from './Modal';
import TagChipInput from './TagChipInput';
import AddPokemonFromBoxStrip from './AddPokemonFromBoxStrip';
import AddPokemonStatTableGrid from './AddPokemonStatTableGrid';

interface AddPokemonStatTableProps {
  roster: SpeciesRosterEntry[];
  rulesetId: RegulationId;
  resolveSprite: (remoteUrl: string) => string;
  getCachedEntry: (species: string) => PokeAPICacheEntry | null;
  onSelect: (species: SpeciesRosterEntry, itemOverride?: string) => void;
  onClose: () => void;
  savedPokemon?: SavedPokemonEntry[];
  onSelectSaved?: (entry: SavedPokemonEntry) => void;
}

export default function AddPokemonStatTable({
  roster,
  rulesetId,
  resolveSprite,
  getCachedEntry,
  onSelect,
  onClose,
  savedPokemon,
  onSelectSaved,
}: AddPokemonStatTableProps) {
  const {
    chips,
    setChips,
    setSearch,
    moveOptions,
    abilityOptions,
    sort,
    handleSortClick,
    sortedRows,
    filteredSaved,
  } = useAddPokemonTableRows({
    roster,
    rulesetId,
    getCachedEntry,
    onSelect,
    savedPokemon,
    onSelectSaved,
  });

  return (
    // Fixed h-[85vh], not max-h: with only a max-height, Modal.tsx's panel
    // shrink-wraps to however few rows a narrow chip/search match leaves,
    // which visibly resized the whole dialog smaller on every keystroke and
    // could squeeze matching rows out of view below the fold. A fixed
    // height keeps the dialog's size constant regardless of result count -
    // the table's own overflow-auto area handles scrolling as before.
    <Modal panelClassName="max-w-5xl h-[85vh]" onOverlayClick={onClose}>
      <div className="px-6 py-4 border-b border-zinc-700 flex items-center justify-between shrink-0">
        <h2 className="text-xl font-bold text-zinc-100">Add Pokémon</h2>
        <button onClick={onClose} className="text-zinc-400 hover:text-zinc-200 transition-colors">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>

      <div className="flex-1 min-h-0 flex flex-col gap-3 p-4">
        <TagChipInput
          chips={chips}
          onChipsChange={setChips}
          typeOptions={[...ALL_TYPES]}
          moveOptions={moveOptions}
          abilityOptions={abilityOptions}
          onQueryChange={setSearch}
          autoFocus
        />

        <AddPokemonFromBoxStrip
          entries={filteredSaved}
          onSelect={(entry) => onSelectSaved?.(entry)}
          resolveSprite={resolveSprite}
        />

        <AddPokemonStatTableGrid
          rows={sortedRows}
          sort={sort}
          onSortClick={handleSortClick}
          resolveSprite={resolveSprite}
        />
      </div>
    </Modal>
  );
}
