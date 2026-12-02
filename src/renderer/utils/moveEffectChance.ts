/**
 * Fills PokeAPI's `effect_chance` back into move descriptions.
 *
 * PokeAPI's English short_effect text no longer carries the percentage
 * (Rock Slide: "Has a chance to make the target flinch."); the number lives
 * only in the move's top-level `effect_chance`. An audit of PokeAPI's
 * move_effect_prose.csv (2026-12-02) found every affected text says "a chance
 * to", and each move has a single effect_chance covering all of its chance
 * clauses (Thunder/Ice/Fire Fang's two 10% rolls), so one substitution covers
 * the whole category. "a higher chance to" (Chatter) and "an increased chance
 * for a critical hit" are deliberately left alone: neither is that roll.
 */

import type { MoveData } from '../types/pokemon';

const CHANCE_PHRASE = /\ba chance to\b/g;

/** True when `description` still has a chance clause with no number in it. */
function hasBareChancePhrase(description: string): boolean {
  return new RegExp(CHANCE_PHRASE.source).test(description);
}

/**
 * Rewrite each "a chance to" in the move's description as "a N% chance to",
 * using its stored effectChance. A move with no known chance (null, or
 * undefined on a cache entry from before the field existed) is returned
 * unchanged.
 */
export function applyEffectChance(move: MoveData): MoveData {
  if (typeof move.effectChance !== 'number') return move;
  if (!hasBareChancePhrase(move.description)) return move;
  return {
    ...move,
    description: move.description.replace(CHANCE_PHRASE, `a ${move.effectChance}% chance to`),
  };
}

/**
 * True for a move whose description still needs a chance number that a
 * re-fetch could supply: an entry cached before effectChance was stored.
 * A null effectChance means PokeAPI itself has none, so re-fetching won't help.
 */
export function isMissingEffectChance(move: MoveData): boolean {
  return move.effectChance === undefined && hasBareChancePhrase(move.description);
}
