/**
 * useCalcPanelExport - Calc Panel "Copy Text" / "Save to Box" Actions
 * Save enriches on click so the name-prompt dialog always has a real
 * pokedexNumber/sprite to show; the dialog opens once `pendingSave` is set,
 * and the actual addSavedPokemonBatch write waits for the confirmed name.
 */

import { useState } from 'react';
import type { CalcPokemonState } from './useDamageCalc';
import type { UseSavedPokemonReturn } from './useSavedPokemon';
import type { UseDatabaseReturn } from './useDatabase';
import type { ImportedPokemonInfo } from '../types/pokemon';
import { calcStateToShowdownPokemon } from '../utils/calcExport';
import { enrichPokemonWithAPI } from '../services/pokeapi';
import { formatShowdownText } from '../services/parser';

const CONFIRMATION_MS = 2000;

export interface UseCalcPanelExportReturn {
  justCopied: boolean;
  isSaving: boolean;
  justSaved: boolean;
  /** Enriched Pokémon awaiting a confirmed name; non-null opens SaveToLibraryDialog. */
  pendingSave: ImportedPokemonInfo | null;
  copyText: () => Promise<void>;
  startSave: () => Promise<void>;
  confirmSave: (label: string) => Promise<boolean>;
  cancelSave: () => void;
}

export function useCalcPanelExport(
  state: CalcPokemonState,
  savedPokemonState: UseSavedPokemonReturn,
  databaseState: UseDatabaseReturn,
): UseCalcPanelExportReturn {
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [pendingSave, setPendingSave] = useState<ImportedPokemonInfo | null>(null);
  const [justCopied, setJustCopied] = useState(false);

  const copyText = async () => {
    if (!state.species) return;
    await navigator.clipboard.writeText(formatShowdownText([calcStateToShowdownPokemon(state)]));
    setJustCopied(true);
    window.setTimeout(() => setJustCopied(false), CONFIRMATION_MS);
  };

  const startSave = async () => {
    if (!state.species || isSaving) return;
    setIsSaving(true);
    try {
      const enriched = await enrichPokemonWithAPI(
        calcStateToShowdownPokemon(state),
        databaseState.getCachedEntry,
        databaseState.setCacheEntry,
      );
      setPendingSave(enriched);
    } catch (err) {
      console.error('Error saving Calc Pokemon as a set:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const confirmSave = async (label: string): Promise<boolean> => {
    if (!pendingSave) return false;
    const success = await savedPokemonState.addSavedPokemonBatch([pendingSave], [label]);
    if (success) {
      setPendingSave(null);
      setJustSaved(true);
      window.setTimeout(() => setJustSaved(false), CONFIRMATION_MS);
    }
    return success;
  };

  return {
    justCopied,
    isSaving,
    justSaved,
    pendingSave,
    copyText,
    startSave,
    confirmSave,
    cancelSave: () => setPendingSave(null),
  };
}
