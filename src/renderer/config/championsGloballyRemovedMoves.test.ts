/**
 * GLOBALLY_REMOVED_MOVES may only hold moves no species learns in
 * Showdown's `champions` mod. The fixture is the union of every learnset
 * key in the mod's learnsets.ts at the commit it records.
 */

import { describe, expect, it } from 'vitest';
import learnedFixture from './__fixtures__/showdownChampionsLearnedMoves.json';
import { GLOBALLY_REMOVED_MOVES } from './championsGloballyRemovedMoves';

interface LearnedMovesFixture {
  commit: string;
  moves: string[];
}

/** PokeAPI slugs whose Showdown id isn't just the slug minus hyphens. */
const SHOWDOWN_ID_EXCEPTIONS: Record<string, string> = {
  'vice-grip': 'visegrip',
};

const toShowdownId = (slug: string): string =>
  SHOWDOWN_ID_EXCEPTIONS[slug] ?? slug.replace(/-/g, '');

const learned = new Set((learnedFixture as LearnedMovesFixture).moves);

describe('GLOBALLY_REMOVED_MOVES', () => {
  it('reads a non-trivial fixture', () => {
    expect(learned.size).toBeGreaterThan(400);
    expect(learned.has('protect')).toBe(true);
  });

  it('lists no move that any species in the champions mod learns', () => {
    const learnable = GLOBALLY_REMOVED_MOVES.filter((slug) => learned.has(toShowdownId(slug)));
    expect(learnable).toEqual([]);
  });

  it('has no duplicate rows', () => {
    expect(new Set(GLOBALLY_REMOVED_MOVES).size).toBe(GLOBALLY_REMOVED_MOVES.length);
  });
});
