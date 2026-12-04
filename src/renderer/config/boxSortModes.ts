import type { BoxSortMode } from '../types/pokemon';

/**
 * Box's sort-mode buttons in display order, shared by the desktop toolbar
 * (BoxPageToolbar.tsx) and the mobile sort popover
 * (BoxMobileHeaderControls.tsx) so the two can't list different modes.
 */
export const BOX_SORT_MODE_OPTIONS: ReadonlyArray<{ mode: BoxSortMode; label: string }> = [
  { mode: 'alphabetical', label: 'Alphabetical' },
  { mode: 'natdex', label: 'National Dex' },
  { mode: 'custom', label: 'Custom order' },
];
