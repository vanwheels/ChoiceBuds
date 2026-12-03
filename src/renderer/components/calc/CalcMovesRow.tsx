/**
 * CalcMovesRow.tsx - Calc's top row: each side's sprite and move grid
 *
 * Presentational; reads both sides' moves and results from CalcPage's
 * useDamageCalc instance. Usage percentages come in separately because they
 * are computed inside each side's CalcPokemonPanel, a sibling of this row.
 */

import type { UseDamageCalcReturn } from '../../hooks/useDamageCalc';
import type { UseGameDataReturn } from '../../hooks/useGameData';
import type { SpeciesRosterEntry } from '../../types/pokemon';
import CalcMoveGrid from './CalcMoveGrid';
import CalcSideSprite from './CalcSideSprite';

interface CalcMovesRowProps {
  calcState: UseDamageCalcReturn;
  gameDataState: UseGameDataReturn;
  roster: SpeciesRosterEntry[];
  resolveSprite: (remoteUrl: string) => string;
  pokemon1MovePercentByName: Record<string, number>;
  pokemon2MovePercentByName: Record<string, number>;
}

export default function CalcMovesRow({
  calcState,
  gameDataState,
  roster,
  resolveSprite,
  pokemon1MovePercentByName,
  pokemon2MovePercentByName,
}: CalcMovesRowProps) {
  const {
    regulationId,
    pokemon1,
    pokemon2,
    setPokemon1Move,
    setPokemon2Move,
    moveOptions,
    pokemon1MoveOptions,
    pokemon2MoveOptions,
    getMoveType,
    p1Results,
    p2Results,
    setSelectedResult,
    effectiveSelectedResult,
  } = calcState;
  const getMoveData = (name: string) => gameDataState.getCachedMove(name, regulationId);

  return (
    <div className="relative flex flex-wrap justify-center gap-3">
      <CalcSideSprite
        species={pokemon1.species}
        gender={pokemon1.gender}
        side="left"
        roster={roster}
        resolveSprite={resolveSprite}
      />
      <CalcSideSprite
        species={pokemon2.species}
        gender={pokemon2.gender}
        side="right"
        roster={roster}
        resolveSprite={resolveSprite}
      />
      <CalcMoveGrid
        getMoveType={getMoveType}
        ability={pokemon1.ability}
        title="Pokémon 1's Moves"
        moves={pokemon1.moves}
        results={p1Results}
        moveOptions={moveOptions}
        legalMoveOptions={pokemon1MoveOptions}
        getMoveData={getMoveData}
        selectedIndex={
          effectiveSelectedResult?.side === 'p1' ? effectiveSelectedResult.index : null
        }
        onChangeMove={setPokemon1Move}
        onSelect={(index) => setSelectedResult({ side: 'p1', index })}
        usagePercentByName={pokemon1MovePercentByName}
      />
      <CalcMoveGrid
        getMoveType={getMoveType}
        ability={pokemon2.ability}
        title="Pokémon 2's Moves"
        moves={pokemon2.moves}
        results={p2Results}
        moveOptions={moveOptions}
        legalMoveOptions={pokemon2MoveOptions}
        getMoveData={getMoveData}
        selectedIndex={
          effectiveSelectedResult?.side === 'p2' ? effectiveSelectedResult.index : null
        }
        onChangeMove={setPokemon2Move}
        onSelect={(index) => setSelectedResult({ side: 'p2', index })}
        usagePercentByName={pokemon2MovePercentByName}
      />
    </div>
  );
}
