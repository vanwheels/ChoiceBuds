import type { NatureName, StatsTable, TypeName } from '@smogon/calc/dist/data/interface';
import type { CalcPokemonState, NatureStatEffect } from '../../hooks/useDamageCalc';
import { STATUS_LABELS } from '../../hooks/useDamageCalc';
import type { FormeFamily } from '../../utils/calcFormes';
import type { SavedPokemonEntry, RegulationLabel } from '../../types/pokemon';
import type { ChampionsUsageEntry } from '../../types/gameData';
import type { UseSavedPokemonReturn } from '../../hooks/useSavedPokemon';
import type { UseGameDataReturn } from '../../hooks/useGameData';
import type { UseSpeciesRosterReturn } from '../../hooks/useSpeciesRoster';
import type { UseVgcPastesCacheReturn } from '../../hooks/useVgcPastesCache';
import type { UseCalcRealSetsLookupReturn } from '../../hooks/useCalcRealSetsLookup';
import { realSetBundleToCalcUpdates } from '../../utils/calcTeamImport';
import NaturePickerPanel from '../NaturePickerPanel';
import CalcDropdown from './CalcDropdown';
import CalcStatusPanel from './CalcStatusPanel';
import NatureEffectLabel from './NatureEffectLabel';
import CalcStatRows from './CalcStatRows';
import CalcCurrentHp from './CalcCurrentHp';
import CalcStatSpreadChips from './CalcStatSpreadChips';
import CalcRealSetsSection from './CalcRealSetsSection';
import FormeToggle from './FormeToggle';
import CalcSpeciesRow from './CalcSpeciesRow';
import CalcItemAbilityRow from './CalcItemAbilityRow';
import CalcTypeOverride from './CalcTypeOverride';

interface CalcPokemonPanelFieldsProps {
  state: CalcPokemonState;
  speciesOptions: string[];
  itemOptions: string[];
  abilityOptions: string[];
  legalAbilityOptions: string[];
  sortedNatureOptions: NatureName[];
  formes: FormeFamily;
  megaGroup: string[];
  speciesTypes: TypeName[] | null;
  baseStats: StatsTable | null;
  boostedStats: StatsTable | null;
  natureEffect: NatureStatEffect;
  usage: ChampionsUsageEntry | null;
  itemPercentByName: Record<string, number>;
  abilityPercentByName: Record<string, number>;
  naturePercentByName: Record<string, number>;
  savedSetPickerSpecies: string | null;
  savedPokemonState: UseSavedPokemonReturn;
  gameDataState: UseGameDataReturn;
  speciesRosterState: UseSpeciesRosterReturn;
  resolveSprite: (remoteUrl: string) => string;
  regulation: RegulationLabel;
  vgcPastesState: UseVgcPastesCacheReturn;
  realSets: UseCalcRealSetsLookupReturn;
  onChange: (updates: Partial<CalcPokemonState>) => void;
  onResetBoosts: () => void;
  onSpeciesSelect: (species: string) => void;
  onPickSavedSet: (entry: SavedPokemonEntry) => void;
  onCloseSavedSetPicker: () => void;
  onMegaToggle: (species: string) => void;
  onCycleGender: () => void;
}

// Pure JSX: all state and handlers live in CalcPokemonPanel.tsx and its hooks.
export default function CalcPokemonPanelFields({
  state,
  speciesOptions,
  itemOptions,
  abilityOptions,
  legalAbilityOptions,
  sortedNatureOptions,
  formes,
  megaGroup,
  speciesTypes,
  baseStats,
  boostedStats,
  natureEffect,
  usage,
  itemPercentByName,
  abilityPercentByName,
  naturePercentByName,
  savedSetPickerSpecies,
  savedPokemonState,
  gameDataState,
  speciesRosterState,
  resolveSprite,
  regulation,
  vgcPastesState,
  realSets,
  onChange,
  onResetBoosts,
  onSpeciesSelect,
  onPickSavedSet,
  onCloseSavedSetPicker,
  onMegaToggle,
  onCycleGender,
}: CalcPokemonPanelFieldsProps) {
  return (
    <>
      <CalcSpeciesRow
        state={state}
        speciesOptions={speciesOptions}
        megaGroup={megaGroup}
        savedSetPickerSpecies={savedSetPickerSpecies}
        savedPokemonState={savedPokemonState}
        speciesRosterState={speciesRosterState}
        resolveSprite={resolveSprite}
        onChange={onChange}
        onSpeciesSelect={onSpeciesSelect}
        onPickSavedSet={onPickSavedSet}
        onCloseSavedSetPicker={onCloseSavedSetPicker}
        onMegaToggle={onMegaToggle}
        onCycleGender={onCycleGender}
      />

      <CalcTypeOverride
        speciesTypes={speciesTypes}
        typeOverride={state.typeOverride}
        onChange={(typeOverride) => onChange({ typeOverride })}
      />

      {formes.statFormes.length > 1 && (
        <FormeToggle
          group={formes.statFormes}
          current={state.species}
          onSelect={(species) => onChange({ species })}
        />
      )}

      <CalcItemAbilityRow
        state={state}
        itemOptions={itemOptions}
        abilityOptions={abilityOptions}
        legalAbilityOptions={legalAbilityOptions}
        itemPercentByName={itemPercentByName}
        abilityPercentByName={abilityPercentByName}
        gameDataState={gameDataState}
        regulation={regulation}
        resolveSprite={resolveSprite}
        onChange={onChange}
      />

      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-1">
          <label className="text-[10px] text-zinc-400 uppercase tracking-wide flex gap-2">
            Nature
            <NatureEffectLabel nature={state.nature} />
          </label>
          <CalcDropdown label={state.nature}>
            {(close) => (
              <NaturePickerPanel
                maxHeight={216}
                options={sortedNatureOptions}
                percentByName={naturePercentByName}
                onSelect={(nature) => {
                  onChange({ nature: nature as NatureName });
                  close();
                }}
                onClose={close}
              />
            )}
          </CalcDropdown>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-[10px] text-zinc-400 uppercase tracking-wide">Status</label>
          <CalcDropdown label={state.status ? STATUS_LABELS[state.status] : 'Healthy'}>
            {(close) => (
              <CalcStatusPanel
                current={state.status}
                onSelect={(status) => {
                  onChange({ status });
                  close();
                }}
                onClose={close}
              />
            )}
          </CalcDropdown>
        </div>
      </div>

      <CalcStatRows
        baseStats={baseStats}
        boostedStats={boostedStats}
        sps={state.sps}
        boosts={state.boosts}
        natureEffect={natureEffect}
        onChangeSp={(key, value) => onChange({ sps: { ...state.sps, [key]: value } })}
        onChangeBoost={(key, value) => onChange({ boosts: { ...state.boosts, [key]: value } })}
        onResetBoosts={onResetBoosts}
      />

      <CalcCurrentHp
        curHp={state.curHp}
        maxHp={boostedStats?.hp ?? null}
        onChange={(curHp) => onChange({ curHp })}
      />

      {usage && (
        <CalcStatSpreadChips
          statSpreads={usage.statSpreads}
          currentSps={state.sps}
          onSelect={(sps) => onChange({ sps })}
        />
      )}

      {state.species && (
        <CalcRealSetsSection
          species={state.species}
          regulation={regulation}
          hasCatalogRows={vgcPastesState.getRows(regulation).length > 0}
          isCatalogRefreshing={vgcPastesState.isRefreshing}
          onRefreshCatalog={() => realSets.refreshCatalogAndRetry(state.species)}
          entry={realSets.entry}
          isLoading={realSets.isLoading}
          progress={realSets.progress}
          error={realSets.error}
          onPickBundle={(bundle) => onChange(realSetBundleToCalcUpdates(bundle))}
        />
      )}
    </>
  );
}
