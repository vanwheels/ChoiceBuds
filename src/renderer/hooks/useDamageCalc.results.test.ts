import { describe, it, expect } from 'vitest';
import { act } from '@testing-library/react';
import { setup } from './useDamageCalcTestHelpers';

describe('useDamageCalc results and selection', () => {
  it('p1Results/p2Results are 4 empty entries per side until both species are set', () => {
    const { result } = setup();

    expect(result.current.p1Results).toHaveLength(4);
    expect(
      result.current.p1Results.every((e) => e.percent === null && e.errorMessage === null),
    ).toBe(true);

    act(() => result.current.setPokemon1({ species: 'Gengar' }));
    // p2 still has no species - still empty entries for both sides.
    expect(result.current.p1Results.every((e) => e.percent === null)).toBe(true);
    expect(result.current.p2Results.every((e) => e.percent === null)).toBe(true);
  });

  it('calculates a real damage result once both sides and a move are set', () => {
    const { result } = setup();
    act(() => {
      result.current.setPokemon1({ species: 'Gengar' });
      result.current.setPokemon2({ species: 'Garchomp' });
    });
    act(() => result.current.setPokemon1Move(0, { name: 'Shadow Ball' }));

    const entry = result.current.p1Results[0];
    expect(entry.errorMessage).toBe(null);
    expect(entry.range).toEqual([66, 78]);
    expect(entry.percent).toBe('36.1 - 42.6%');
    expect(entry.desc).toContain('Shadow Ball');
    expect(entry.kochanceText).toBe('guaranteed 3HKO');
    expect(entry.possibleDamages).toEqual([66, 67, 69, 70, 72, 73, 75, 76, 78]);
    expect(entry.multihitRange).toBe(null);
    expect(entry.effectiveHits).toBe(null);
  });

  it('a crit slot produces a higher damage range than the same move without it', () => {
    const { result } = setup();
    act(() => {
      result.current.setPokemon1({ species: 'Gengar' });
      result.current.setPokemon2({ species: 'Garchomp' });
    });
    act(() => result.current.setPokemon1Move(0, { name: 'Shadow Ball', isCrit: true }));

    expect(result.current.p1Results[0].range).toEqual([99, 117]);
  });

  it("exposes a multihit move's selectable hit-count range and the engine-chosen default hit count", () => {
    const { result } = setup();
    act(() => {
      result.current.setPokemon1({ species: 'Gengar' });
      result.current.setPokemon2({ species: 'Garchomp' });
    });
    act(() => result.current.setPokemon1Move(0, { name: 'Bullet Seed' }));

    const entry = result.current.p1Results[0];
    expect(entry.multihitRange).toEqual([2, 5]);
    expect(entry.effectiveHits).not.toBe(null);
    expect(entry.effectiveHits).toBeGreaterThanOrEqual(2);
    expect(entry.effectiveHits).toBeLessThanOrEqual(5);
  });

  it('an explicit hit count on the move slot overrides the engine default', () => {
    const { result } = setup();
    act(() => {
      result.current.setPokemon1({ species: 'Gengar' });
      result.current.setPokemon2({ species: 'Garchomp' });
    });
    act(() => result.current.setPokemon1Move(0, { name: 'Bullet Seed', hits: 3 }));

    expect(result.current.p1Results[0].effectiveHits).toBe(3);
  });

  it("a move fully blocked by the defender's ability produces a clean blocked entry, not an error", () => {
    const { result } = setup();
    act(() => {
      result.current.setPokemon1({ species: 'Garchomp' });
      result.current.setPokemon2({ species: 'Rotom-Wash', ability: 'Levitate' });
    });
    act(() => result.current.setPokemon1Move(0, { name: 'Earthquake' }));

    const entry = result.current.p1Results[0];
    expect(entry.errorMessage).toBe(null);
    expect(entry.range).toEqual([0, 0]);
    expect(entry.percent).toBe('0.0 - 0.0%');
    expect(entry.desc).toContain('Levitate');
    expect(entry.possibleDamages).toEqual([0]);
    expect(entry.kochanceText).toBe(null);
  });

  it('a move blocked by plain type immunity (no ability involved) also produces a clean blocked entry', () => {
    const { result } = setup();
    act(() => {
      result.current.setPokemon1({ species: 'Pikachu' });
      result.current.setPokemon2({ species: 'Gengar' });
    });
    act(() => result.current.setPokemon1Move(0, { name: 'Tackle' }));

    const entry = result.current.p1Results[0];
    expect(entry.errorMessage).toBe(null);
    expect(entry.range).toEqual([0, 0]);
    expect(entry.desc).toContain('Tackle');
    expect(entry.possibleDamages).toEqual([0]);
  });

  it('an unresolvable species produces an error entry for every move slot on that side', () => {
    const { result } = setup();
    act(() => {
      result.current.setPokemon1({ species: 'Not A Real Species At All' });
      result.current.setPokemon2({ species: 'Garchomp' });
    });
    act(() => result.current.setPokemon1Move(0, { name: 'Shadow Ball' }));

    const entry = result.current.p1Results[0];
    expect(entry.moveName).toBe('Shadow Ball');
    expect(entry.errorMessage).toEqual(expect.any(String));
    expect(entry.percent).toBe(null);
    expect(entry.range).toBe(null);
  });

  it('setSelectedResult/selectedEntry track the chosen result, and an out-of-range index yields null', () => {
    const { result } = setup();
    act(() => {
      result.current.setPokemon1({ species: 'Gengar' });
      result.current.setPokemon2({ species: 'Garchomp' });
    });
    act(() => result.current.setPokemon1Move(0, { name: 'Shadow Ball' }));

    act(() => result.current.setSelectedResult({ side: 'p1', index: 0 }));
    expect(result.current.selectedEntry).toBe(result.current.p1Results[0]);

    act(() => result.current.setSelectedResult({ side: 'p1', index: 99 }));
    expect(result.current.selectedEntry).toBe(null);

    // Clearing the manual pick falls back to the default best move (Calc
    // Auto Damage-Roll Display) rather than back to null - Gengar/Shadow
    // Ball here is both the only move set and the default best.
    act(() => result.current.setSelectedResult(null));
    expect(result.current.selectedEntry).toBe(result.current.p1Results[0]);
  });

  it("effectiveSelectedResult defaults to the faster side's highest-damaging move with no manual click", () => {
    const { result } = setup();
    act(() => {
      // Gengar (base Spe 110) outspeeds Garchomp (base Spe 102) at equal
      // level/EVs/nature, so the default pick should land on Gengar's side.
      result.current.setPokemon1({ species: 'Gengar' });
      result.current.setPokemon2({ species: 'Garchomp' });
    });
    act(() => {
      result.current.setPokemon1Move(0, { name: 'Lick' });
      result.current.setPokemon1Move(1, { name: 'Shadow Ball' });
    });

    expect(result.current.selectedResult).toBe(null);
    expect(result.current.pokemon1Speed).not.toBeNull();
    expect(result.current.pokemon2Speed).not.toBeNull();
    expect(result.current.pokemon1Speed! > result.current.pokemon2Speed!).toBe(true);
    // Shadow Ball out-damages the weaker Lick, so index 1 is the default pick.
    expect(result.current.effectiveSelectedResult).toEqual({ side: 'p1', index: 1 });
    expect(result.current.selectedEntry).toBe(result.current.p1Results[1]);
  });

  it('a manual setSelectedResult overrides the default highest-damaging pick', () => {
    const { result } = setup();
    act(() => {
      result.current.setPokemon1({ species: 'Gengar' });
      result.current.setPokemon2({ species: 'Garchomp' });
    });
    act(() => {
      result.current.setPokemon1Move(0, { name: 'Lick' });
      result.current.setPokemon1Move(1, { name: 'Shadow Ball' });
    });
    expect(result.current.effectiveSelectedResult).toEqual({ side: 'p1', index: 1 });

    act(() => result.current.setSelectedResult({ side: 'p1', index: 0 }));

    expect(result.current.effectiveSelectedResult).toEqual({ side: 'p1', index: 0 });
    expect(result.current.selectedEntry).toBe(result.current.p1Results[0]);
  });

  it('effectiveSelectedResult stays null until both sides have a species selected', () => {
    const { result } = setup();
    expect(result.current.effectiveSelectedResult).toBe(null);

    act(() => result.current.setPokemon1({ species: 'Gengar' }));
    act(() => result.current.setPokemon1Move(0, { name: 'Shadow Ball' }));
    expect(result.current.effectiveSelectedResult).toBe(null);

    act(() => result.current.setPokemon2({ species: 'Garchomp' }));
    expect(result.current.effectiveSelectedResult).toEqual({ side: 'p1', index: 0 });
  });
});
