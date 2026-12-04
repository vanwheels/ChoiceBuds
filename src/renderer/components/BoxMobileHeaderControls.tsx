/**
 * BoxMobileHeaderControls.tsx - Box's search and sort-mode popovers for
 * Sidebar.tsx's compact mobile top bar (Mobile Compact Top Bar: Teams & Box).
 *
 * BoxPage.tsx publishes this via useMobileHeaderActions in place of
 * BoxPageToolbar.tsx, which is hidden below `md`. Shares BoxPage's one
 * `chips`/`search` state with the desktop toolbar (see useBoxSearch.ts).
 */

import type { BoxSortMode } from '../types/pokemon';
import { BOX_SORT_MODE_OPTIONS } from '../config/boxSortModes';
import type { TagChip } from '../types/tagChip';
import { ALL_TYPES } from '../config/typeEffectiveness';
import MobileFilterPopover from './MobileFilterPopover';
import TagChipInput from './TagChipInput';
import { SearchIcon, FilterIcon } from './icons/SidebarIcons';

interface BoxMobileHeaderControlsProps {
  isSearching: boolean;
  chips: TagChip[];
  onChipsChange: (chips: TagChip[]) => void;
  moveOptions: string[];
  abilityOptions: string[];
  onQueryChange: (query: string) => void;
  sortMode: BoxSortMode;
  onSetSortMode: (mode: BoxSortMode) => void;
}

export default function BoxMobileHeaderControls({
  isSearching,
  chips,
  onChipsChange,
  moveOptions,
  abilityOptions,
  onQueryChange,
  sortMode,
  onSetSortMode,
}: BoxMobileHeaderControlsProps) {
  return (
    <>
      <MobileFilterPopover label="Search builds" icon={<SearchIcon />} isActive={isSearching}>
        <TagChipInput
          chips={chips}
          onChipsChange={onChipsChange}
          typeOptions={[...ALL_TYPES]}
          moveOptions={moveOptions}
          abilityOptions={abilityOptions}
          placeholder="Search builds..."
          onQueryChange={onQueryChange}
        />
      </MobileFilterPopover>
      <MobileFilterPopover
        label="Sort builds"
        icon={<FilterIcon />}
        isActive={sortMode !== 'alphabetical'}
      >
        <div className="flex flex-col gap-1">
          {BOX_SORT_MODE_OPTIONS.map(({ mode, label }) => (
            <button
              key={mode}
              onClick={() => onSetSortMode(mode)}
              className={`px-3 py-2 rounded-md text-left text-sm font-medium transition-colors ${
                sortMode === mode
                  ? 'bg-accent-gold text-zinc-900'
                  : 'text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </MobileFilterPopover>
    </>
  );
}
