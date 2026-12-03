/**
 * CalcFieldPanel.tsx - Battlefield Conditions
 * Sits between the two Pokémon panels. Weather/terrain/game type are
 * shared; each Pokémon gets its own symmetric side-conditions group (see
 * CalcSideConditions) since either can be attacking or defending depending
 * on which of the two directions is being viewed.
 */

import type {
  CalcFieldState,
  CalcSideConditions as CalcSideConditionsState,
} from '../../hooks/useDamageCalc';
import { WEATHER_OPTIONS, TERRAIN_OPTIONS } from '../../hooks/useDamageCalc';
import { getTypeTheme } from '../../config/pokemonTheme';
import { CALC_WEATHER_TYPE, CALC_TERRAIN_TYPE } from '../../config/calcFieldTheme';
import CalcSideConditions from './CalcSideConditions';

interface CalcFieldPanelProps {
  field: CalcFieldState;
  onChangeField: (
    updates: Partial<Pick<CalcFieldState, 'gameType' | 'weather' | 'terrain'>>,
  ) => void;
  onChangePokemon1Side: (updates: Partial<CalcSideConditionsState>) => void;
  onChangePokemon2Side: (updates: Partial<CalcSideConditionsState>) => void;
  pokemon1Ability: string;
  pokemon2Ability: string;
  pokemon1Speed: number | null;
  pokemon2Speed: number | null;
  /** Weather, terrain and both sides' conditions back to defaults; game type kept. */
  onReset: () => void;
}

/** "who moves first" at a glance - null when either side's species/stats aren't set up yet. */
function SpeedTierBanner({
  pokemon1Speed,
  pokemon2Speed,
}: {
  pokemon1Speed: number | null;
  pokemon2Speed: number | null;
}) {
  if (pokemon1Speed == null || pokemon2Speed == null) return null;

  const label =
    pokemon1Speed === pokemon2Speed
      ? `Speed tie (${pokemon1Speed})`
      : pokemon1Speed > pokemon2Speed
        ? `⚡ Pokémon 1 is faster (${pokemon1Speed} vs ${pokemon2Speed})`
        : `⚡ Pokémon 2 is faster (${pokemon2Speed} vs ${pokemon1Speed})`;

  return (
    <p className="text-center text-[11px] font-bold text-amber-300 bg-amber-500/10 border border-amber-600/40 rounded px-2 py-1">
      {label}
    </p>
  );
}

/** Always-visible toggle chips; clicking the active chip clears it back to none. */
function ChipGroup<T extends string>({
  label,
  options,
  typeByOption,
  value,
  onChange,
}: {
  label: string;
  options: T[];
  typeByOption: Record<string, string>;
  value: T | '';
  onChange: (next: T | '') => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] text-zinc-400 uppercase tracking-wide text-center">{label}</span>
      <div className="flex flex-wrap justify-center gap-1">
        {options.map((option) => {
          const theme = getTypeTheme(typeByOption[option] ?? '');
          const isActive = value === option;
          return (
            <button
              key={option}
              type="button"
              onClick={() => onChange(isActive ? '' : option)}
              className={`px-2 py-0.5 text-xs font-bold rounded transition-colors cursor-pointer ${
                isActive
                  ? `${theme.bg} ${theme.text}`
                  : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
              }`}
              // Hex `glow` rather than a Tailwind class: border color varies per chip.
              style={{ boxShadow: isActive ? undefined : `inset 0 0 0 1px ${theme.glow}` }}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function CalcFieldPanel({
  field,
  onChangeField,
  onChangePokemon1Side,
  onChangePokemon2Side,
  pokemon1Ability,
  pokemon2Ability,
  pokemon1Speed,
  pokemon2Speed,
  onReset,
}: CalcFieldPanelProps) {
  return (
    <div className="flex-1 min-w-[280px] bg-zinc-900/40 border border-zinc-800/80 rounded-xl p-3 flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-zinc-100 uppercase tracking-wide">Field</h3>
        <button
          type="button"
          onClick={onReset}
          title="Clear weather, terrain and both sides' conditions"
          className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide rounded bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-100 transition-colors cursor-pointer"
        >
          Reset
        </button>
      </div>

      <SpeedTierBanner pokemon1Speed={pokemon1Speed} pokemon2Speed={pokemon2Speed} />

      <div className="flex gap-2">
        {(['Singles', 'Doubles'] as const).map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => onChangeField({ gameType: type })}
            className={`flex-1 px-2 py-0.5 text-xs font-bold rounded transition-colors cursor-pointer ${
              field.gameType === type
                ? 'bg-accent-gold text-zinc-900'
                : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      <ChipGroup
        label="Weather"
        options={WEATHER_OPTIONS}
        typeByOption={CALC_WEATHER_TYPE}
        value={field.weather}
        onChange={(weather) => onChangeField({ weather })}
      />
      <ChipGroup
        label="Terrain"
        options={TERRAIN_OPTIONS}
        typeByOption={CALC_TERRAIN_TYPE}
        value={field.terrain}
        onChange={(terrain) => onChangeField({ terrain })}
      />

      <div className="flex gap-3 pt-1 border-t border-zinc-800">
        <CalcSideConditions
          title="Pokémon 1's Side"
          side={field.pokemon1Side}
          align="left"
          ownAbility={pokemon1Ability}
          onChange={onChangePokemon1Side}
        />
        <CalcSideConditions
          title="Pokémon 2's Side"
          side={field.pokemon2Side}
          align="right"
          ownAbility={pokemon2Ability}
          onChange={onChangePokemon2Side}
        />
      </div>
    </div>
  );
}
