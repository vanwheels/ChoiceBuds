/**
 * CalcTeamTray.tsx - "Load From Team" Picker for One Calc Pokemon Panel
 * Replaces the Platinum Kaizo calc fork's Team/Box concept (a drag-between-
 * boxes Pokemon storage UI that doesn't map to this app - see TODO.md) with
 * a dropdown of the user's saved Teams plus a row of up to 6 sprites for the
 * selected team. Click loads directly into this panel's own Pokemon slot;
 * drag lets it land on either panel (see CalcPokemonPanel.tsx's drop
 * handling) - rendered only on the Pokémon 1 panel during a Battle Log
 * session (Pokemon 2 is reserved for CalcOpponentTray there, see
 * CalcPokemonPanel.tsx), otherwise mirrored identically on both panels,
 * unlike Kaizo's opponent side which shows ROM-hack-specific AI flags/exp
 * instead.
 *
 * `preferredTeamId` (Regular Calc Battle Log Integration Leg 4) defaults the
 * dropdown to the Battle Log session's own selected team, so Pokemon 1 shows
 * that team's sprites immediately rather than an empty "Select a team..."
 * placeholder - synced via the "adjust state during render" pattern (see
 * hooks/useOpponentEntryLink.ts's link reset for the same shape) rather than an effect, so
 * a later manual re-selection isn't clobbered on every unrelated render, but
 * a genuinely new preferredTeamId (a different Battle Log session, or Calc
 * opened for the first time this session) still takes effect immediately.
 */

import { useState } from 'react';
import type { DragEvent } from 'react';
import type { Team, ImportedPokemonInfo } from '../../types/pokemon';
import { getPixelSpriteUrl } from '../../utils/spriteUrl';
import {
  CALC_TEAM_POKEMON_DRAG_TYPE,
  type CalcTeamPokemonDragPayload,
} from '../../utils/calcDragTypes';
import TeamPickerDropdown from '../TeamPickerDropdown';

interface CalcTeamTrayProps {
  teams: Team[];
  preferredTeamId?: string;
  /** The panel's own `state.species` (CalcPokemonPanel) - a tray sprite box
   * highlights when it matches, the same derived-from-state convention
   * FormeToggle.tsx already uses for its own highlight, rather than tracking
   * a separate "last clicked" selection that drag/manual-edit/Mega-toggle
   * loads wouldn't update. */
  currentSpecies: string;
  resolveSprite: (remoteUrl: string) => string;
  onLoadPokemon: (p: ImportedPokemonInfo) => void;
}

export default function CalcTeamTray({
  teams,
  preferredTeamId,
  currentSpecies,
  resolveSprite,
  onLoadPokemon,
}: CalcTeamTrayProps) {
  const [selectedTeamId, setSelectedTeamId] = useState(preferredTeamId ?? '');
  const [prevPreferredTeamId, setPrevPreferredTeamId] = useState(preferredTeamId);
  if (preferredTeamId !== prevPreferredTeamId) {
    setPrevPreferredTeamId(preferredTeamId);
    setSelectedTeamId(preferredTeamId ?? '');
  }
  const selectedTeam = teams.find((t) => t.id === selectedTeamId);

  if (teams.length === 0) return null;

  const handleDragStart = (teamId: string, pokemonIndex: number) => (e: DragEvent) => {
    const payload: CalcTeamPokemonDragPayload = { teamId, pokemonIndex };
    e.dataTransfer.setData(CALC_TEAM_POKEMON_DRAG_TYPE, JSON.stringify(payload));
  };

  return (
    <div className="flex flex-col gap-1.5 pb-2 border-b border-zinc-800">
      <label className="text-[10px] text-zinc-400 uppercase tracking-wide">Load from Team</label>
      <TeamPickerDropdown
        teams={teams}
        selectedTeamId={selectedTeamId}
        onSelect={setSelectedTeamId}
        resolveSprite={resolveSprite}
      />
      {selectedTeam && (
        <div className="flex gap-1.5 flex-wrap">
          {selectedTeam.pokemon.map((p, i) => (
            <button
              key={i}
              type="button"
              draggable
              onDragStart={handleDragStart(selectedTeam.id, i)}
              onClick={() => onLoadPokemon(p)}
              title={`${p.showdownData.nickname || p.showdownData.species} - click or drag onto a panel to load`}
              className={`w-9 h-9 shrink-0 rounded bg-zinc-800 flex items-center justify-center cursor-grab transition-colors ${
                p.showdownData.species === currentSpecies
                  ? 'border-2 border-accent-gold ring-1 ring-accent-gold'
                  : 'border border-zinc-600 hover:border-accent-gold'
              }`}
            >
              <img
                src={resolveSprite(
                  getPixelSpriteUrl(
                    p.pokedexNumber,
                    p.showdownData.species,
                    p.showdownData.gender || 'M',
                    p.showdownData.shiny,
                  ),
                )}
                alt={p.showdownData.species}
                className="w-7 h-7 object-contain [image-rendering:pixelated]"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
