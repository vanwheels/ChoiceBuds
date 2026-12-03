import type { Team } from '../types/pokemon';

/**
 * Regulation display/chronological order, oldest first - same list as
 * TeamsPage.tsx's filterButtons / pokemonRules.ts's ALL_REGULATION_IDS.
 * sortTeams below reverses this (newest first) for its secondary sort key.
 */
const REGULATION_ORDER: readonly string[] = ['Reg M-A', 'Reg M-B', 'Reg M-C', 'Reg M-D'];

function regulationRank(format: string): number {
  const index = REGULATION_ORDER.indexOf(format);
  return index === -1 ? REGULATION_ORDER.length : index;
}

/**
 * Sorts teams: favorited teams first (across every regulation), then by
 * regulation newest-first, then by each team's own `sortOrder` (ascending -
 * see that field's doc comment in types/pokemon.ts for why drag-reorder
 * position lives there instead of just this array's element order),
 * otherwise falling back to the existing relative order for teams that
 * don't have a `sortOrder` yet - see Favorite Teams and Teams List
 * Regulation Sort in TODO.md/COMPLETED.md. Returns a new array; does not
 * mutate the input.
 */
export function sortTeams(teams: Team[]): Team[] {
  return [...teams].sort((a, b) => {
    const favoriteDiff = Number(!!b.favorite) - Number(!!a.favorite);
    if (favoriteDiff !== 0) return favoriteDiff;
    const regulationDiff = regulationRank(b.format) - regulationRank(a.format);
    if (regulationDiff !== 0) return regulationDiff;
    if (a.sortOrder !== undefined && b.sortOrder !== undefined) return a.sortOrder - b.sortOrder;
    return 0;
  });
}

/**
 * Sorts teams for the calc's "Load from Team" picker: the calc's current
 * regulation first, then every other regulation newest-first (in an M-D
 * calc: M-D, M-C, M-B, M-A; in an M-B calc: M-B, M-D, M-C, M-A), then
 * unknown formats last, and alphabetical by name (case-insensitive) within
 * each group. Ignores `favorite`/`sortOrder` on purpose: the picker is a
 * lookup list, not the user's curated Teams page order. Returns a new array.
 */
export function sortTeamsForCalc(teams: Team[], currentRegulation: string): Team[] {
  // Unknown formats get regulationRank's past-the-end index, which would
  // invert to -1 and tie with the current group, so they're ranked last here.
  const groupRank = (format: string): number => {
    if (format === currentRegulation) return -1;
    const rank = regulationRank(format);
    return rank === REGULATION_ORDER.length ? rank : REGULATION_ORDER.length - 1 - rank;
  };
  return [...teams].sort((a, b) => {
    const groupDiff = groupRank(a.format) - groupRank(b.format);
    if (groupDiff !== 0) return groupDiff;
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  });
}
