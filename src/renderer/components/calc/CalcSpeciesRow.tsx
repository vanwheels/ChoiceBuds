/**
 * CalcSpeciesRow - A Calc panel's top row: species sprite preview, species
 * autocomplete (with the saved-set picker under it), the Mega toggle, and
 * the gender icon toggle (matching PokemonCard.tsx in the Teams tab).
 */

import type { CalcPokemonState } from '../../hooks/useDamageCalc';
import type { SavedPokemonEntry } from '../../types/pokemon';
import type { UseSavedPokemonReturn } from '../../hooks/useSavedPokemon';
import type { UseSpeciesRosterReturn } from '../../hooks/useSpeciesRoster';
import { resolveCalcPokemonSpriteUrl } from '../../utils/calcSpriteResolve';
import CalcAutocomplete from './CalcAutocomplete';
import SavedSetPicker from '../SavedSetPicker';
import FormeToggle from './FormeToggle';

interface CalcSpeciesRowProps {
  state: CalcPokemonState;
  speciesOptions: string[];
  /** Base forme plus its Megas; empty hides the Mega toggle. */
  megaGroup: string[];
  savedSetPickerSpecies: string | null;
  savedPokemonState: UseSavedPokemonReturn;
  speciesRosterState: UseSpeciesRosterReturn;
  resolveSprite: (remoteUrl: string) => string;
  onChange: (updates: Partial<CalcPokemonState>) => void;
  onSpeciesSelect: (species: string) => void;
  onPickSavedSet: (entry: SavedPokemonEntry) => void;
  onCloseSavedSetPicker: () => void;
  onMegaToggle: (species: string) => void;
  onCycleGender: () => void;
}

export default function CalcSpeciesRow({
  state,
  speciesOptions,
  megaGroup,
  savedSetPickerSpecies,
  savedPokemonState,
  speciesRosterState,
  resolveSprite,
  onChange,
  onSpeciesSelect,
  onPickSavedSet,
  onCloseSavedSetPicker,
  onMegaToggle,
  onCycleGender,
}: CalcSpeciesRowProps) {
  // Calc's species text carries no national dex id the way a saved Team/Box
  // entry's pokedexNumber does, so this resolves one on the fly against the
  // shared roster (see utils/calcSpriteResolve.ts for why a plain roster
  // lookup alone isn't enough).
  const speciesSpriteUrl = resolveCalcPokemonSpriteUrl(
    state.species,
    state.gender,
    speciesRosterState.roster,
  );

  return (
    <div className="flex gap-2 items-end">
      <div
        className="w-9 h-9 shrink-0 bg-zinc-800 rounded-lg border border-zinc-600 flex items-center justify-center overflow-hidden"
        title={state.species || undefined}
      >
        {speciesSpriteUrl ? (
          <img
            src={resolveSprite(speciesSpriteUrl)}
            alt={state.species}
            loading="lazy"
            className="w-7 h-7 object-contain [image-rendering:pixelated]"
          />
        ) : (
          <span className="text-[9px] text-zinc-500">—</span>
        )}
      </div>
      <div className="flex-1 relative min-w-0">
        <CalcAutocomplete
          label="Species (Forme)"
          value={state.species}
          options={speciesOptions}
          placeholder="Search species..."
          onChange={(species) => onChange({ species })}
          onSelect={onSpeciesSelect}
          renderOptionIcon={(option) => {
            const url = resolveCalcPokemonSpriteUrl(option, '', speciesRosterState.roster);
            return url ? (
              <img
                src={resolveSprite(url)}
                alt=""
                loading="lazy"
                className="w-7 h-7 object-contain [image-rendering:pixelated]"
              />
            ) : null;
          }}
        />
        {savedSetPickerSpecies && (
          <SavedSetPicker
            species={savedSetPickerSpecies}
            sets={savedPokemonState.getSavedSetsForSpecies(savedSetPickerSpecies)}
            resolveSprite={resolveSprite}
            onPick={onPickSavedSet}
            onBlank={onCloseSavedSetPicker}
            onClose={onCloseSavedSetPicker}
          />
        )}
      </div>
      {megaGroup.length > 0 && (
        <FormeToggle group={megaGroup} current={state.species} onSelect={onMegaToggle} />
      )}
      <div
        className="w-9 h-9 shrink-0 bg-zinc-800 rounded-lg border border-zinc-600 flex items-center justify-center overflow-hidden cursor-pointer hover:border-accent-gold transition-colors"
        onClick={onCycleGender}
        title="Click to toggle gender"
      >
        {state.gender === 'M' && <span className="text-lg font-bold text-blue-400">♂</span>}
        {state.gender === 'F' && <span className="text-lg font-bold text-pink-400">♀</span>}
        {state.gender === '' && <span className="text-lg font-bold text-zinc-400">⌀</span>}
      </div>
    </div>
  );
}
