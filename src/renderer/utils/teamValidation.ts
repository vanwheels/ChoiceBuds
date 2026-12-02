/**
 * Team Validation - Pure Rule Checks for the "Validate Team" Button
 * Every check reads directly off `Team.pokemon`, which is now kept in sync
 * with in-progress edits (item/ability/move/EV/nickname all persist
 * immediately - see PokemonCard.tsx's updateShowdownData), so this always
 * validates what's actually on screen, not stale imported data.
 */

import type { ImportedPokemonInfo, Team } from '../types/pokemon';
import {
  validateSpeciesLegality,
  validateItemLegality,
  getRegulationLabel,
  type RegulationId,
} from './pokemonRules';
import { normalizeSlug } from './pokemonRules';

const MAX_NICKNAME_LENGTH = 12;
const REQUIRED_TEAM_SIZE = 6;

export interface TeamValidationResult {
  valid: boolean;
  issues: string[];
}

function label(nickname: string | undefined, species: string): string {
  return nickname ? `${nickname} (${species})` : species;
}

// PokeAPI gives every non-default form its own resource id from 10001 up,
// so pokedexNumber alone isn't a dex number for Rotom-Wash or Greninja-Bond.
const FIRST_FORM_RESOURCE_ID = 10000;

/**
 * The Species Clause goes by National Dex number, so Rotom-Wash and
 * Rotom-Heat (or Greninja and Greninja-Bond) count as the same species.
 * An entry saved before nationalDexNumber existed, whose pokedexNumber is a
 * form resource id, falls back to its species text until
 * usePokedexNumberSelfHeal.ts backfills the real number.
 */
function speciesClauseKey(pokemon: ImportedPokemonInfo): string {
  const dex = pokemon.nationalDexNumber ?? pokemon.pokedexNumber;
  if (dex < FIRST_FORM_RESOURCE_ID) return `dex:${dex}`;
  return `species:${normalizeSlug(pokemon.showdownData.species)}`;
}

export function validateTeam(team: Team, rulesetId: RegulationId): TeamValidationResult {
  const issues: string[] = [];
  const regLabel = getRegulationLabel(rulesetId);

  if (team.pokemon.length < REQUIRED_TEAM_SIZE) {
    issues.push(`Team has only ${team.pokemon.length} Pokémon (${REQUIRED_TEAM_SIZE} required)`);
  }

  team.pokemon.forEach(({ showdownData }) => {
    const who = label(showdownData.nickname, showdownData.species);

    if (showdownData.nickname && showdownData.nickname.length > MAX_NICKNAME_LENGTH) {
      issues.push(`${who}: nickname is longer than ${MAX_NICKNAME_LENGTH} characters`);
    }

    const setMoves = showdownData.moves.filter(Boolean);
    const uniqueMoves = new Set(setMoves.map((m) => m.toLowerCase()));
    if (uniqueMoves.size !== setMoves.length) {
      issues.push(`${who}: has the same move in more than one slot`);
    }

    if (!validateSpeciesLegality(showdownData.species, rulesetId)) {
      issues.push(`${who}: not legal in ${regLabel}`);
    }

    if (showdownData.item && !validateItemLegality(showdownData.item, rulesetId)) {
      issues.push(`${who}: ${showdownData.item} is not legal in ${regLabel}`);
    }
  });

  const speciesSeen = new Map<string, string[]>();
  team.pokemon.forEach((pokemon) => {
    const { showdownData } = pokemon;
    const key = speciesClauseKey(pokemon);
    const who = label(showdownData.nickname, showdownData.species);
    speciesSeen.set(key, [...(speciesSeen.get(key) ?? []), who]);
  });
  for (const [, whos] of speciesSeen) {
    if (whos.length > 1) {
      issues.push(`Duplicate Pokémon: ${whos.join(', ')} are the same species`);
    }
  }

  const itemsSeen = new Map<string, string[]>();
  team.pokemon.forEach(({ showdownData }) => {
    if (!showdownData.item) return;
    const key = normalizeSlug(showdownData.item);
    const who = label(showdownData.nickname, showdownData.species);
    itemsSeen.set(key, [...(itemsSeen.get(key) ?? []), who]);
  });
  for (const [, whos] of itemsSeen) {
    if (whos.length > 1) {
      issues.push(`Item Clause: ${whos.join(', ')} are holding the same item`);
    }
  }

  return { valid: issues.length === 0, issues };
}
