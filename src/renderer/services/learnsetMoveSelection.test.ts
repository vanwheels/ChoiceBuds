/**
 * Fixtures are real /pokemon responses (2026-12-01) for species PokeAPI
 * hasn't champions-tagged, trimmed to a few version groups plus one other
 * group for moves in none of them, so the all-time list is still complete.
 */

import { describe, it, expect } from 'vitest';
import { selectLearnsetMoves, type PokeAPIMoveEntry } from './learnsetMoveSelection';
import fixtures from './__fixtures__/pokeapiLearnsets.json';

const real = fixtures as Record<'heatran' | 'flygon' | 'kecleon', { moves: PokeAPIMoveEntry[] }>;

describe('selectLearnsetMoves', () => {
  it('keeps the whole all-time list for an untagged species', () => {
    const { moves, hasChampionsMoveData } = selectLearnsetMoves(real.heatran.moves);
    expect(hasChampionsMoveData).toBe(false);
    expect(moves).toHaveLength(real.heatran.moves.length);
  });

  it('takes only the champions-tagged moves once PokeAPI has any', () => {
    const entries: PokeAPIMoveEntry[] = [
      ...real.heatran.moves,
      {
        move: { name: 'champions-only' },
        version_group_details: [{ version_group: { name: 'champions' } }],
      },
    ];
    expect(selectLearnsetMoves(entries)).toEqual({
      moves: ['champions-only'],
      hasChampionsMoveData: true,
    });
  });
});
