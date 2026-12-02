/**
 * Reg M-D's added species get exactly the movepool the game's launch-day data
 * diff lists (docs/investigations/reg-m-d.md §10), read straight from that
 * file rather than from the table under test, minus the seven entries no
 * species can use in Champions. Megas and Tatsugiri's forms share their
 * base's list.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { applyMovepoolChangesIfNeeded } from '../utils/gameDataReadBoundary';
import { REG_MD_ADDED_SPECIES } from './regulationRosters';
import type { SpeciesLearnsetEntry } from '../types/pokemon';

const GD_PATH = resolve(__dirname, '../../../docs/investigations/reg-m-d-game-data-diff.txt');

const UNUSABLE_IN_CHAMPIONS = [
  'Poison Tail',
  'Astonish',
  'Camouflage',
  'Metal Claw',
  'Double Kick',
  'Tera Blast',
  'Splash',
];

/** GD entry name -> learnset slug, for every entry that isn't a Mega. */
const GD_NAME_TO_SLUG: Record<string, string> = {
  'Tatsugiri (Curly Form)': 'tatsugiri-curly',
  'Tatsugiri (Droopy Form)': 'tatsugiri-droopy',
  'Tatsugiri (Stretchy Form)': 'tatsugiri-stretchy',
};

/** Each NEW-section entry's move list, in file order (Megas included). */
function parseGdNewEntries(): Array<{ name: string; moves: string[] }> {
  const lines = readFileSync(GD_PATH, 'utf8').split(/\r?\n/);
  const start = lines.findIndex((l) => l.startsWith('NEW POKÉMON'));
  const end = lines.findIndex((l, i) => i > start + 1 && l.startsWith('#####'));
  const entries: Array<{ name: string; moves: string[] }> = [];
  for (const line of lines.slice(start + 2, end)) {
    const header = line.match(/^\d+ - (.+) \[\d+\]$/);
    if (header) entries.push({ name: header[1], moves: [] });
    else if (line.startsWith('- ')) entries[entries.length - 1].moves.push(line.slice(2).trim());
  }
  return entries;
}

const toSlug = (move: string) =>
  move.toLowerCase().replace(/[’'.]/g, '').trim().replace(/\s+/g, '-');

function expectedSlugs(moves: string[]): string[] {
  return moves
    .filter((m) => !UNUSABLE_IN_CHAMPIONS.includes(m))
    .map(toSlug)
    .sort();
}

function resolveMoves(species: string, hasChampionsMoveData: boolean): string[] {
  const learnset: SpeciesLearnsetEntry = {
    species,
    abilities: [],
    // A fetched list that's wrong both ways: a stray move to drop, and none
    // of the real ones.
    moves: ['hidden-power'],
    hasChampionsMoveData,
    cachedAt: 0,
    expiresAt: 0,
  };
  return [...applyMovepoolChangesIfNeeded(learnset, 'REG-MD').moves].sort();
}

const entries = parseGdNewEntries();
const baseEntries = entries.filter(
  (e) => !e.name.includes('(Mega ') && !e.name.includes('(Battle Bond)'),
);

describe('Reg M-D exact movepools', () => {
  it('covers each Reg M-D added species exactly once', () => {
    const slugs = baseEntries.map((e) => GD_NAME_TO_SLUG[e.name] ?? e.name.toLowerCase());
    expect(slugs.sort()).toEqual([...REG_MD_ADDED_SPECIES].sort());
    // 23 species: Tatsugiri's three forms are one species, three slugs.
    expect(new Set(baseEntries.map((e) => e.name.replace(/ \(.+ Form\)/, ''))).size).toBe(23);
  });

  it.each(baseEntries.map((e) => [e.name, e.moves] as const))(
    '%s resolves to its §10 list, tagged or not',
    (name, moves) => {
      const slug = GD_NAME_TO_SLUG[name] ?? name.toLowerCase();
      const expected = expectedSlugs(moves);
      expect(resolveMoves(slug, false)).toEqual(expected);
      expect(resolveMoves(slug, true)).toEqual(expected);
    },
  );

  it('gives each Mega the same list as its base form', () => {
    const megas = entries.filter((e) => e.name.includes('(Mega '));
    expect(megas.length).toBe(6);
    for (const mega of megas) {
      const base = baseEntries.find((e) => e.name.startsWith(mega.name.split(' (')[0]));
      expect(expectedSlugs(mega.moves), mega.name).toEqual(expectedSlugs(base!.moves));
    }
  });

  it('keeps signature moves the pre-M-D removal table lists, drops unusable ones', () => {
    expect(resolveMoves('heatran', false)).toContain('magma-storm');
    expect(resolveMoves('regigigas', false)).toContain('crush-grip');
    expect(resolveMoves('dondozo', false)).toContain('order-up');
    expect(resolveMoves('seviper', false)).not.toContain('poison-tail');
    expect(resolveMoves('kecleon', false)).not.toContain('astonish');
    expect(resolveMoves('grafaiai', true)).not.toContain('tera-blast');
  });
});
