/**
 * useBoxPasteActions.ts - BoxPage.tsx's grid-level right-click paste menu
 * (Box Tab Leg 5).
 *
 * A right-click anywhere in the grid container opens a two-item menu, same
 * click-coordinates `ContextMenu` and grid-level-paste pattern TeamCard.tsx's
 * roster grid established (BoxCard.tsx's own per-entry context menu stops
 * propagation so a right-click on an actual card never also opens this one).
 * Both items commit immediately with no confirmation dialog, and
 * unparseable/empty clipboard content is a silent no-op (matches the Paste
 * Pokémon/Paste Team convention elsewhere; there's no toast system to surface
 * an error).
 */

import { useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import type { ImportedPokemonInfo } from '../types/pokemon';
import type { UseSavedPokemonReturn } from './useSavedPokemon';
import type { UseDatabaseReturn } from './useDatabase';
import { readPokemonFromClipboard } from '../utils/clipboardPayload';
import { parseShowdownText } from '../services/parser';
import { enrichPokemonWithAPI } from '../services/pokeapi';

export interface UseBoxPasteActionsReturn {
  /** Viewport coordinates of the open paste menu, or null when closed. */
  pasteContextMenuPos: { x: number; y: number } | null;
  openPasteMenu: (e: ReactMouseEvent<HTMLDivElement>) => void;
  closePasteMenu: () => void;
  pastePokemon: () => Promise<void>;
  pasteShowdownText: () => Promise<void>;
}

/** Paste-menu position plus its open handler and the two paste actions. */
export function useBoxPasteActions(
  savedPokemonState: UseSavedPokemonReturn,
  databaseState: UseDatabaseReturn,
): UseBoxPasteActionsReturn {
  const [pasteContextMenuPos, setPasteContextMenuPos] = useState<{ x: number; y: number } | null>(
    null,
  );

  const openPasteMenu = (e: ReactMouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    setPasteContextMenuPos({ x: e.clientX, y: e.clientY });
  };

  // "Paste Pokémon" - port of TeamCard.tsx::handlePasteNewPokemon, minus its
  // 6-slot room gate (Box has no roster-size constraint).
  const pastePokemon = async () => {
    const pasted = await readPokemonFromClipboard();
    if (!pasted) return;
    await savedPokemonState.addSavedPokemonBatch([{ ...pasted, id: crypto.randomUUID() }]);
  };

  // "Paste Showdown Text" - same parse -> enrich pipeline ImportTeamModal.tsx's
  // import path uses, minus its saved-build review step; one Box entry per
  // successfully-parsed block.
  const pasteShowdownText = async () => {
    let text: string;
    try {
      text = await navigator.clipboard.readText();
    } catch {
      return;
    }
    if (!text.trim()) return;

    const parseResult = parseShowdownText(text);
    if (!parseResult.success || parseResult.pokemon.length === 0) return;

    const enriched: ImportedPokemonInfo[] = [];
    for (const pokemon of parseResult.pokemon) {
      enriched.push(
        await enrichPokemonWithAPI(
          pokemon,
          databaseState.getCachedEntry,
          databaseState.setCacheEntry,
        ),
      );
    }
    await savedPokemonState.addSavedPokemonBatch(enriched);
  };

  return {
    pasteContextMenuPos,
    openPasteMenu,
    closePasteMenu: () => setPasteContextMenuPos(null),
    pastePokemon,
    pasteShowdownText,
  };
}
