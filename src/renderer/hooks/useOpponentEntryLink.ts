/**
 * useOpponentEntryLink.ts - Calc's Pokemon 2 -> Battle Log opponent write-back
 *
 * Owns which opponent-roster entry (if any) the Pokemon 2 panel's "Load from
 * Opponent" tray last loaded, and reports Pokemon 2's moves/ability/item
 * edits back into that entry while a Battle Log session is open (Regular Calc
 * Battle Log Integration Legs 2-4).
 */

import { useEffect, useRef, useState } from 'react';
import type { OpponentPokemonEntry } from '../types/pokemon';

interface LinkBaseline {
  entryId: string;
  moves: string[];
  ability: string;
  item: string;
}

/** Return shape of {@link useOpponentEntryLink}. */
export interface UseOpponentEntryLinkReturn {
  /** The linked opponent entry's id, or null when Pokemon 2 isn't linked. */
  linkedEntryId: string | null;
  /** Links (an id) or unlinks (null). Unlink whenever Pokemon 2 is replaced from another source (e.g. a Box set), or that set would be written into the opponent's entry. */
  setLinkedEntryId: (entryId: string | null) => void;
}

/**
 * Tracks Pokemon 2's link to a Battle Log opponent entry and writes its
 * changed moves/ability/item back through `onUpdateOpponentEntry`.
 *
 * @param onUpdateOpponentEntry The open session's updater; undefined outside a
 *   Battle Log session. Its identity marks the session boundary: when it
 *   changes, the link is cleared.
 * @param moves Pokemon 2's current move slots.
 * @param ability Pokemon 2's current ability.
 * @param item Pokemon 2's current item.
 */
export function useOpponentEntryLink(
  onUpdateOpponentEntry:
    ((entryId: string, updates: Partial<OpponentPokemonEntry>) => void) | undefined,
  moves: readonly { name: string }[],
  ability: string,
  item: string,
): UseOpponentEntryLinkReturn {
  // Reset via React's "adjust state during render" pattern rather than a
  // reset useEffect (see docs/investigations/set-state-in-effect-lint-fix.md).
  // A link must never survive into an unrelated session (one starting,
  // ending, or being replaced).
  const [linkedEntryId, setLinkedEntryId] = useState<string | null>(null);
  const [prevOnUpdateOpponentEntry, setPrevOnUpdateOpponentEntry] = useState(
    () => onUpdateOpponentEntry,
  );
  if (onUpdateOpponentEntry !== prevOnUpdateOpponentEntry) {
    setPrevOnUpdateOpponentEntry(() => onUpdateOpponentEntry);
    setLinkedEntryId(null);
  }

  // The baseline holds per-field values as of the link's start (or its last
  // report), and only what moved off it is reported - never a full snapshot.
  // That matters for moves: RecordMatchForm.handleCalcUpdate unions a
  // reported `moves` list into the entry's existing tags rather than
  // overwriting it, so a stale, untouched slot riding along on another
  // slot's edit would be permanently baked into the entry (ability/item are
  // plain overwrites and would self-correct). Moves are diffed per slot
  // index, not as one joined string, so editing slot 0 can't resurface slot
  // 1's stale name. Establishing a new link's baseline reports nothing.
  const baselineRef = useRef<LinkBaseline | null>(null);
  useEffect(() => {
    if (!onUpdateOpponentEntry || !linkedEntryId) {
      baselineRef.current = null;
      return;
    }
    const current: LinkBaseline = {
      entryId: linkedEntryId,
      moves: moves.map((m) => m.name),
      ability,
      item,
    };
    const baseline = baselineRef.current;
    if (!baseline || baseline.entryId !== linkedEntryId) {
      baselineRef.current = current;
      return;
    }

    const updates: Partial<OpponentPokemonEntry> = {};
    const changedMoves = current.moves.filter((name, i) => name && name !== baseline.moves[i]);
    if (changedMoves.length > 0) updates.moves = changedMoves;
    if (ability !== baseline.ability && ability) updates.ability = ability;
    if (item !== baseline.item && item) updates.item = item;

    if (Object.keys(updates).length > 0) {
      onUpdateOpponentEntry(linkedEntryId, updates);
      baselineRef.current = current;
    }
  }, [onUpdateOpponentEntry, linkedEntryId, moves, ability, item]);

  return { linkedEntryId, setLinkedEntryId };
}
