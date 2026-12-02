/**
 * useGameData's public contract, kept apart from the hook body so the hook
 * file holds orchestration only. Re-exported from useGameData.ts, which is
 * where every consumer imports it from.
 */

import type {
  GameDataCache,
  MoveData,
  ItemData,
  AbilityData,
  SpeciesLearnsetEntry,
  ChampionsUsageEntry,
  SpeciesRosterEntry,
} from '../types/pokemon';
import type { RegulationId } from '../utils/pokemonRules';

export type Gender = 'M' | 'F' | 'N' | '';

export interface UseGameDataReturn {
  cache: GameDataCache | null;
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;

  // The item picker's pool: the items legal in `regulation`
  // (utils/pokemonRules.ts's validateItemLegality) enriched with cached
  // PokeAPI metadata. Same required-regulation rule as the getters below.
  getItems: (regulation: RegulationId) => ItemData[];

  // Every move/ability/learnset getter takes the regulation whose balance
  // patches to apply (config/championsRegulationPatches.ts). Required, not
  // defaulted, so a new caller has to decide: the calc passes its
  // regulationId, team surfaces their team's format, and surfaces with no
  // regulation of their own (Box, bulk sync) LATEST_REGULATION_ID.
  getMoveData: (moveName: string, regulation: RegulationId) => Promise<MoveData | null>;
  getCachedMove: (moveName: string, regulation: RegulationId) => MoveData | null;

  getItemData: (itemName: string) => Promise<ItemData | null>;
  getCachedItem: (itemName: string) => ItemData | null;

  getAbilityData: (abilityName: string, regulation: RegulationId) => Promise<AbilityData | null>;
  getCachedAbility: (abilityName: string, regulation: RegulationId) => AbilityData | null;

  // Species learnset operations (validates real legal movepool/abilities per species)
  getSpeciesLearnset: (
    species: string,
    gender: Gender | undefined,
    regulation: RegulationId,
  ) => Promise<SpeciesLearnsetEntry | null>;
  // Cache-only (never triggers a live fetch) - lets a caller seed a species'
  // real ability pool from this pipeline instead of @smogon/calc's own
  // bundled (and sometimes stale/incomplete) species data.
  getCachedSpeciesLearnset: (
    species: string,
    gender: Gender | undefined,
    regulation: RegulationId,
  ) => SpeciesLearnsetEntry | null;
  getEnrichedSpeciesOptions: (
    species: string,
    gender: Gender | undefined,
    regulation: RegulationId,
  ) => Promise<{ moves: MoveData[]; abilities: AbilityData[] }>;

  // Pokemon Champions ranked-usage suggestions (championsbattledata.com) -
  // null means the species has no Champions usage page, not an error
  getChampionsUsage: (species: string) => Promise<ChampionsUsageEntry | null>;
  getCachedChampionsUsage: (species: string) => ChampionsUsageEntry | null;

  clearCache: () => Promise<boolean>;

  // First-launch/delta sync tracking (see useInitialSync.ts) - which legal
  // species have already been fully synced (sprites/moves/abilities/
  // learnset/species stats), diffed against the current legal roster each
  // launch so species added by a future regulation update get synced too.
  getUnsyncedSpecies: (legalRoster: SpeciesRosterEntry[]) => SpeciesRosterEntry[];
  markSpeciesSynced: (names: string[]) => void;
}
