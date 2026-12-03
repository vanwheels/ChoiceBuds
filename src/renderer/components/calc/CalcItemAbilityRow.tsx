/**
 * CalcItemAbilityRow - A Calc panel's Item (with sprite box) and Ability
 * pickers, each badged with its ladder usage % (useCalcPanelUsage).
 */

import type { CalcPokemonState } from '../../hooks/useDamageCalc';
import type { RegulationLabel } from '../../types/pokemon';
import type { UseGameDataReturn } from '../../hooks/useGameData';
import { toRegulationId } from '../../utils/pokemonRules';
import { getItemFallbackSpriteUrl, getItemSpriteUrl } from '../../utils/itemSprite';
import TooltipContent from '../TooltipContent';
import CalcAutocomplete from './CalcAutocomplete';

interface CalcItemAbilityRowProps {
  state: CalcPokemonState;
  itemOptions: string[];
  abilityOptions: string[];
  /** Species-legal abilities, listed first in the Ability picker. */
  legalAbilityOptions: string[];
  itemPercentByName: Record<string, number>;
  abilityPercentByName: Record<string, number>;
  gameDataState: UseGameDataReturn;
  regulation: RegulationLabel;
  resolveSprite: (remoteUrl: string) => string;
  onChange: (updates: Partial<CalcPokemonState>) => void;
}

export default function CalcItemAbilityRow({
  state,
  itemOptions,
  abilityOptions,
  legalAbilityOptions,
  itemPercentByName,
  abilityPercentByName,
  gameDataState,
  regulation,
  resolveSprite,
  onChange,
}: CalcItemAbilityRowProps) {
  // Synchronous cache-only read: useGameData's background loader warms the
  // item cache for every config/vgcData.ts item, so this is cold only for
  // the brief window before that first background fetch completes.
  const itemData = state.item ? gameDataState.getCachedItem(state.item) : null;
  const itemFallbackSpriteUrl = state.item ? getItemFallbackSpriteUrl(state.item) : null;

  return (
    <div className="grid grid-cols-2 gap-2">
      <div className="flex gap-2 items-end">
        <div className="w-9 h-9 shrink-0 bg-zinc-800 rounded-lg border border-zinc-600 flex items-center justify-center overflow-hidden">
          {itemData?.spriteUrl ? (
            <img
              src={resolveSprite(itemData.spriteUrl)}
              alt={state.item}
              loading="lazy"
              className="w-6 h-6 object-contain [image-rendering:pixelated]"
            />
          ) : itemFallbackSpriteUrl ? (
            // Fairy Feather and the Champions-new Mega Stones have no
            // PokeAPI sprite - fall back to Serebii's itemdex sprite (see
            // CLAUDE.md exception), same as ItemSpriteBox.tsx.
            <img
              src={resolveSprite(itemFallbackSpriteUrl)}
              alt={state.item}
              loading="lazy"
              className="w-6 h-6 object-contain"
            />
          ) : state.item ? (
            <span className="text-sm leading-none" role="img" aria-label="Unknown item">
              🎒
            </span>
          ) : (
            <span className="text-[9px] text-zinc-500">—</span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <CalcAutocomplete
            label="Item"
            value={state.item}
            options={itemOptions}
            maxResults={Infinity}
            placeholder="None"
            onChange={(item) => onChange({ item })}
            usagePercentByName={itemPercentByName}
            renderTooltip={(name) => (
              <TooltipContent
                hoveredKey="item"
                selectedItem={name}
                itemData={gameDataState.getCachedItem(name)}
                selectedAbility=""
                abilityData={null}
                selectedMoves={[]}
                moveDataSlots={[]}
                moveBoosts={[]}
              />
            )}
            renderOptionIcon={(option) => {
              const url = getItemSpriteUrl(option, gameDataState.getCachedItem(option)?.spriteUrl);
              return url ? (
                <img
                  src={resolveSprite(url)}
                  alt=""
                  loading="lazy"
                  className="w-6 h-6 object-contain [image-rendering:pixelated]"
                />
              ) : null;
            }}
          />
        </div>
      </div>
      <CalcAutocomplete
        label="Ability"
        value={state.ability}
        options={abilityOptions}
        placeholder="None"
        onChange={(ability) => onChange({ ability })}
        usagePercentByName={abilityPercentByName}
        priorityOptions={legalAbilityOptions}
        renderTooltip={(name) => (
          <TooltipContent
            hoveredKey="ability"
            selectedItem=""
            itemData={null}
            selectedAbility={name}
            abilityData={gameDataState.getCachedAbility(name, toRegulationId(regulation))}
            selectedMoves={[]}
            moveDataSlots={[]}
            moveBoosts={[]}
          />
        )}
      />
    </div>
  );
}
