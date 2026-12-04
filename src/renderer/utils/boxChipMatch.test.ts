import { describe, expect, it } from 'vitest';
import type { SavedPokemonEntry } from '../types/pokemon';
import type { TagChip } from '../types/tagChip';
import { matchesBoxChips } from './boxChipMatch';

function entry(species: string, item: string): SavedPokemonEntry {
  return {
    id: 'e1',
    label: 'test',
    pokemon: { showdownData: { species, item } },
  } as unknown as SavedPokemonEntry;
}

const fireType: TagChip = { category: 'type', value: 'fire' };
const dragonType: TagChip = { category: 'type', value: 'dragon' };
const droughtAbility: TagChip = { category: 'ability', value: 'drought' };
const blazeAbility: TagChip = { category: 'ability', value: 'blaze' };

describe('matchesBoxChips', () => {
  it('treats a still-pending chip as no constraint', () => {
    expect(matchesBoxChips(entry('Pikachu', 'Light Ball'), [fireType], [null])).toBe(true);
  });

  it('matches on the base species set', () => {
    expect(
      matchesBoxChips(entry('Charizard', 'Leftovers'), [fireType], [new Set(['charizard'])]),
    ).toBe(true);
  });

  it('rejects a non-Mega build whose species is missing from a resolved set', () => {
    expect(matchesBoxChips(entry('Charizard', 'Leftovers'), [dragonType], [new Set()])).toBe(false);
  });

  it("matches a Mega Stone holder's type chip against the Mega form's type", () => {
    // Mega Charizard X is Fire/Dragon; base Charizard isn't Dragon.
    expect(matchesBoxChips(entry('Charizard', 'Charizardite X'), [dragonType], [new Set()])).toBe(
      true,
    );
  });

  it("matches a Mega Stone holder's ability chip against the Mega form's ability", () => {
    expect(
      matchesBoxChips(entry('Charizard', 'Charizardite Y'), [droughtAbility], [new Set()]),
    ).toBe(true);
  });

  it('keeps the base species match for a Mega Stone holder (OR, not substitute)', () => {
    expect(
      matchesBoxChips(
        entry('Charizard', 'Charizardite Y'),
        [blazeAbility],
        [new Set(['charizard'])],
      ),
    ).toBe(true);
  });

  it('does not apply the Mega lens to move chips', () => {
    const moveChip: TagChip = { category: 'move', value: 'dragon-claw' };
    expect(matchesBoxChips(entry('Charizard', 'Charizardite X'), [moveChip], [new Set()])).toBe(
      false,
    );
  });

  it('requires every chip to match', () => {
    expect(
      matchesBoxChips(
        entry('Charizard', 'Charizardite X'),
        [dragonType, droughtAbility],
        [new Set(), new Set()],
      ),
    ).toBe(false);
  });
});
