/**
 * AddPokemonFromBoxStrip.tsx - AddPokemonStatTable.tsx's "From Box" chip row.
 *
 * Renders saved builds already filtered by hooks/useAddPokemonTableRows.ts;
 * renders nothing when there are none (including when the caller omitted
 * the From Box pair entirely).
 */

import type { SavedPokemonEntry } from '../types/pokemon';
import { getPixelSpriteUrl } from '../utils/spriteUrl';

interface AddPokemonFromBoxStripProps {
  entries: SavedPokemonEntry[];
  onSelect: (entry: SavedPokemonEntry) => void;
  resolveSprite: (remoteUrl: string) => string;
}

export default function AddPokemonFromBoxStrip({
  entries,
  onSelect,
  resolveSprite,
}: AddPokemonFromBoxStripProps) {
  if (entries.length === 0) return null;
  return (
    <div className="shrink-0">
      <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide">From Box</span>
      <div className="flex flex-wrap gap-2 mt-1 max-h-28 overflow-y-auto">
        {entries.map((entry) => (
          <button
            key={entry.id}
            onClick={() => onSelect(entry)}
            className="flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-zinc-900 border border-zinc-700 hover:border-accent-gold transition-colors cursor-pointer"
          >
            <img
              src={resolveSprite(
                getPixelSpriteUrl(
                  entry.pokemon.pokedexNumber,
                  entry.pokemon.showdownData.species,
                  entry.pokemon.showdownData.gender || 'M',
                  entry.pokemon.showdownData.shiny,
                ),
              )}
              alt={entry.pokemon.showdownData.species}
              loading="lazy"
              className="w-7 h-7 object-contain [image-rendering:pixelated] shrink-0"
            />
            <span className="text-xs text-white truncate max-w-[140px]">{entry.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
