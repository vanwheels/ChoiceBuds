import { describe, it, expect } from 'vitest';
import { sortTeams, sortTeamsForCalc } from './teamSort';
import type { Team } from '../types/pokemon';

function makeTeam(overrides: Partial<Team> = {}): Team {
  return {
    id: 'team-1',
    name: 'Test Team',
    format: 'Reg M-B',
    pokemon: [],
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  };
}

describe('sortTeams', () => {
  it('moves favorited teams to the top', () => {
    const teams = [
      makeTeam({ id: 'a' }),
      makeTeam({ id: 'b', favorite: true }),
      makeTeam({ id: 'c' }),
    ];

    expect(sortTeams(teams).map((t) => t.id)).toEqual(['b', 'a', 'c']);
  });

  it('preserves relative order within the favorited and unfavorited groups', () => {
    const teams = [
      makeTeam({ id: 'a' }),
      makeTeam({ id: 'b', favorite: true }),
      makeTeam({ id: 'c' }),
      makeTeam({ id: 'd', favorite: true }),
    ];

    expect(sortTeams(teams).map((t) => t.id)).toEqual(['b', 'd', 'a', 'c']);
  });

  it('does not mutate the input array', () => {
    const teams = [makeTeam({ id: 'a' }), makeTeam({ id: 'b', favorite: true })];
    const original = [...teams];

    sortTeams(teams);

    expect(teams).toEqual(original);
  });

  it('is a no-op when no teams are favorited and all share a regulation', () => {
    const teams = [makeTeam({ id: 'a' }), makeTeam({ id: 'b' })];

    expect(sortTeams(teams).map((t) => t.id)).toEqual(['a', 'b']);
  });

  it('sorts unfavorited teams by regulation, newest first', () => {
    const teams = [
      makeTeam({ id: 'a', format: 'Reg M-A' }),
      makeTeam({ id: 'b', format: 'Reg M-C' }),
      makeTeam({ id: 'c', format: 'Reg M-B' }),
    ];

    expect(sortTeams(teams).map((t) => t.id)).toEqual(['b', 'c', 'a']);
  });

  it('sorts Reg M-D ahead of every earlier regulation', () => {
    const teams = [
      makeTeam({ id: 'a', format: 'Reg M-C' }),
      makeTeam({ id: 'b', format: 'Reg M-A' }),
      makeTeam({ id: 'c', format: 'Reg M-D' }),
      makeTeam({ id: 'd', format: 'Reg M-B' }),
    ];

    expect(sortTeams(teams).map((t) => t.id)).toEqual(['c', 'a', 'd', 'b']);
  });

  it('preserves drag-order within a regulation group', () => {
    const teams = [
      makeTeam({ id: 'a', format: 'Reg M-C' }),
      makeTeam({ id: 'b', format: 'Reg M-A' }),
      makeTeam({ id: 'c', format: 'Reg M-C' }),
      makeTeam({ id: 'd', format: 'Reg M-A' }),
    ];

    expect(sortTeams(teams).map((t) => t.id)).toEqual(['a', 'c', 'b', 'd']);
  });

  it('puts favorited teams first regardless of regulation, ahead of all unfavorited teams', () => {
    const teams = [
      makeTeam({ id: 'a', format: 'Reg M-C' }),
      makeTeam({ id: 'b', format: 'Reg M-A', favorite: true }),
      makeTeam({ id: 'c', format: 'Reg M-B' }),
    ];

    expect(sortTeams(teams).map((t) => t.id)).toEqual(['b', 'a', 'c']);
  });

  it('breaks ties within a regulation group by sortOrder, ascending, even against raw array order', () => {
    const teams = [
      makeTeam({ id: 'a', format: 'Reg M-C', sortOrder: 2 }),
      makeTeam({ id: 'b', format: 'Reg M-C', sortOrder: 0 }),
      makeTeam({ id: 'c', format: 'Reg M-C', sortOrder: 1 }),
    ];

    expect(sortTeams(teams).map((t) => t.id)).toEqual(['b', 'c', 'a']);
  });

  it('falls back to raw array order when sortOrder is missing on either side of a tie', () => {
    const teams = [
      makeTeam({ id: 'a', format: 'Reg M-C' }),
      makeTeam({ id: 'b', format: 'Reg M-C', sortOrder: 0 }),
      makeTeam({ id: 'c', format: 'Reg M-C' }),
    ];

    expect(sortTeams(teams).map((t) => t.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('sortTeamsForCalc', () => {
  const ids = (teams: Team[]) => teams.map((t) => t.id);

  it('puts the current regulation first, then the rest newest-first', () => {
    const teams = [
      makeTeam({ id: 'a', format: 'Reg M-A' }),
      makeTeam({ id: 'c', format: 'Reg M-C' }),
      makeTeam({ id: 'd', format: 'Reg M-D' }),
      makeTeam({ id: 'b', format: 'Reg M-B' }),
    ];

    expect(ids(sortTeamsForCalc(teams, 'Reg M-D'))).toEqual(['d', 'c', 'b', 'a']);
    expect(ids(sortTeamsForCalc(teams, 'Reg M-B'))).toEqual(['b', 'd', 'c', 'a']);
  });

  it('sorts alphabetically within each regulation group, ignoring case', () => {
    const teams = [
      makeTeam({ id: 'c-zeta', format: 'Reg M-C', name: 'Zeta' }),
      makeTeam({ id: 'd-rain', format: 'Reg M-D', name: 'rain' }),
      makeTeam({ id: 'c-alpha', format: 'Reg M-C', name: 'Alpha' }),
      makeTeam({ id: 'd-Bulky', format: 'Reg M-D', name: 'Bulky' }),
      makeTeam({ id: 'd-trick', format: 'Reg M-D', name: 'Trick Room' }),
    ];

    expect(ids(sortTeamsForCalc(teams, 'Reg M-D'))).toEqual([
      'd-Bulky',
      'd-rain',
      'd-trick',
      'c-alpha',
      'c-zeta',
    ]);
  });

  it('ignores favorite and sortOrder', () => {
    const teams = [
      makeTeam({ id: 'b', format: 'Reg M-D', name: 'B', favorite: true, sortOrder: 0 }),
      makeTeam({ id: 'old', format: 'Reg M-A', name: 'A', favorite: true }),
      makeTeam({ id: 'a', format: 'Reg M-D', name: 'A', sortOrder: 5 }),
    ];

    expect(ids(sortTeamsForCalc(teams, 'Reg M-D'))).toEqual(['a', 'b', 'old']);
  });

  it('puts teams with an unknown format last', () => {
    const teams = [
      makeTeam({ id: 'x', format: 'Reg Z' as Team['format'] }),
      makeTeam({ id: 'a', format: 'Reg M-A' }),
    ];

    expect(ids(sortTeamsForCalc(teams, 'Reg M-D'))).toEqual(['a', 'x']);
  });

  it('does not mutate the input', () => {
    const teams = [
      makeTeam({ id: 'a', format: 'Reg M-A' }),
      makeTeam({ id: 'd', format: 'Reg M-D' }),
    ];
    sortTeamsForCalc(teams, 'Reg M-D');
    expect(ids(teams)).toEqual(['a', 'd']);
  });
});
