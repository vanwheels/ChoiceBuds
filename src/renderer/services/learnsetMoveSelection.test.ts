/**
 * Reg M-D's added species have no PokeAPI champions tag, so they get
 * SV ∪ Z-A as an interim movepool. Fixtures are real /pokemon responses
 * (2026-12-01), trimmed to the version groups this logic reads plus one
 * other group for moves in neither, so the all-time list is still complete.
 * The expected counts came from a separate live tally of those responses.
 */

import { describe, it, expect } from 'vitest';
import { selectLearnsetMoves, type PokeAPIMoveEntry } from './learnsetMoveSelection';
import fixtures from './__fixtures__/pokeapiLearnsets.json';

const real = fixtures as Record<'heatran' | 'flygon' | 'kecleon', { moves: PokeAPIMoveEntry[] }>;

describe('selectLearnsetMoves', () => {
  it('gives a species in both games exactly SV ∪ Z-A (Heatran)', () => {
    const { moves, hasChampionsMoveData } = selectLearnsetMoves('heatran', real.heatran.moves);
    expect(hasChampionsMoveData).toBe(false);
    expect(moves).toHaveLength(58);
    expect(new Set(moves).size).toBe(58);
    expect(moves).toEqual(
      expect.arrayContaining(['magma-storm', 'scary-face', 'first-impression']),
    );
    expect(moves).not.toContain('roar');
  });

  it('gives an SV-only species its SV movepool (Flygon)', () => {
    const { moves } = selectLearnsetMoves('flygon', real.flygon.moves);
    expect(moves).toHaveLength(73);
    expect(moves).toContain('fire-punch');
    expect(moves).not.toContain('mega-kick');
  });

  it('gives a Z-A-only species its Z-A movepool (Kecleon)', () => {
    const { moves } = selectLearnsetMoves('kecleon', real.kecleon.moves);
    expect(moves).toHaveLength(49);
    expect(moves).toContain('ice-punch');
    expect(moves).not.toContain('scratch');
  });

  it('keeps the all-time list for an untagged species outside Reg M-D', () => {
    // Same real data under a slug with no interim movepool.
    const { moves, hasChampionsMoveData } = selectLearnsetMoves('gengar', real.heatran.moves);
    expect(hasChampionsMoveData).toBe(false);
    expect(moves).toHaveLength(real.heatran.moves.length);
  });

  it('prefers the champions tag over the interim movepool once PokeAPI has one', () => {
    const entries: PokeAPIMoveEntry[] = [
      ...real.heatran.moves,
      {
        move: { name: 'champions-only' },
        version_group_details: [{ version_group: { name: 'champions' } }],
      },
    ];
    expect(selectLearnsetMoves('heatran', entries)).toEqual({
      moves: ['champions-only'],
      hasChampionsMoveData: true,
    });
  });
});
