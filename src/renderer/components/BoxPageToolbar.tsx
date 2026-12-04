import type { BoxSortMode } from '../types/pokemon';
import { BOX_SORT_MODE_OPTIONS } from '../config/boxSortModes';
import type { TagChip } from '../types/tagChip';
import TagChipInput from './TagChipInput';

interface BoxPageToolbarProps {
  displayedCount: number;
  chips: TagChip[];
  onChipsChange: (chips: TagChip[]) => void;
  typeOptions: string[];
  moveOptions: string[];
  abilityOptions: string[];
  onQueryChange: (query: string) => void;
  sortMode: BoxSortMode;
  onSetSortMode: (mode: BoxSortMode) => void;
}

// Desktop header: build count, chip search (TagChipInput, Search & Filter:
// Tag-Chip Redesign Leg 3 - see hooks/useBoxSearch.ts's header comment), and
// the sort-mode toggle (config/boxSortModes.ts). Hidden below `md`, where
// BoxPage.tsx publishes BoxMobileHeaderControls.tsx (its own TagChipInput
// instance, sharing the same `chips` state) into Sidebar.tsx's mobile top bar
// instead.
export default function BoxPageToolbar({
  displayedCount,
  chips,
  onChipsChange,
  typeOptions,
  moveOptions,
  abilityOptions,
  onQueryChange,
  sortMode,
  onSetSortMode,
}: BoxPageToolbarProps) {
  return (
    <header className="hidden md:block bg-zinc-800 border-b border-zinc-700 px-8 py-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-zinc-100">Box</h2>
          <p className="text-sm text-zinc-400 mt-1">
            {displayedCount} saved {displayedCount === 1 ? 'build' : 'builds'}
          </p>
        </div>

        <div className="flex gap-2 items-center flex-wrap">
          <div className="w-full md:w-64">
            <TagChipInput
              chips={chips}
              onChipsChange={onChipsChange}
              typeOptions={typeOptions}
              moveOptions={moveOptions}
              abilityOptions={abilityOptions}
              placeholder="Search builds..."
              onQueryChange={onQueryChange}
            />
          </div>

          {/* Sort-mode toggle (Box Tab: Reorder Leg 7, see TODO.md) - same
              pill-button filter style TeamsPage.tsx uses for its format
              filters. */}
          {BOX_SORT_MODE_OPTIONS.map(({ mode, label }) => (
            <button
              key={mode}
              onClick={() => onSetSortMode(mode)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                sortMode === mode
                  ? 'bg-accent-gold text-zinc-900'
                  : 'bg-zinc-700 text-zinc-300 hover:bg-zinc-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
