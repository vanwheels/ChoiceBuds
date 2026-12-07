/**
 * useAddPokemonTableRows.ts - AddPokemonStatTable.tsx's search/chip/sort
 * state, and its `roster` -> sorted rows (+ "From Box" matches) build.
 *
 * A still-pending chip imposes no filter constraint yet rather than
 * excluding everything, so results narrow progressively as each chip
 * resolves instead of the table flashing empty/"Loading…" and popping back.
 * TagChipInput's typed query is a plain name substring filter ANDed with
 * the chips.
 *
 * Base stats/types/abilities are joined from the PokeAPI cache at render
 * time (`getCachedEntry`, keyed like useInitialSync.ts's bulk sync writes
 * it), not stored on SpeciesRosterEntry - the legal roster is cached by
 * first launch, so this is a join, not a fetch. A species with no cache hit
 * still shows, with dashes, instead of being dropped.
 *
 * Mega forms (config/megaEvolution.ts's MEGA_FORMS) get their own rows,
 * gated to species in `roster` (already regulation- and on-team-filtered by
 * the caller), so a Mega row never outlives its base species' legality.
 * Stats/types come from @smogon/calc's dex (no PokeAPI resource exists for
 * most Megas), the ability from config/megaAbilities.ts (Mega Evolving
 * replaces it outright). Selecting one adds the *base* species with the
 * stone pre-equipped (`onSelect`'s `itemOverride`, threaded through
 * useRosterActions.ts's `buildSlot`/`addSlot`). Type/ability chips match a
 * Mega row against the Mega's own type/ability; move chips use the base
 * species (same learnset). See docs/investigations/mega-form-rows-scoping.md.
 */

import { useMemo, useState } from 'react';
import { Generations, toID } from '@smogon/calc';
import type {
  PokeAPICacheEntry,
  PokemonStats,
  SavedPokemonEntry,
  SpeciesRosterEntry,
} from '../types/pokemon';
import type { RegulationId } from '../utils/pokemonRules';
import type { TagChip } from '../types/tagChip';
import { validateSpeciesLegality } from '../utils/pokemonRules';
import { normalizeSpeciesForAPI } from '../services/pokeapi';
import { normalizeNameForAPI } from '../services/pokeapiService';
import {
  assembleStatTableRows,
  computeBST,
  nextStatTableSort,
  sortStatTableRows,
} from '../utils/statTable';
import type { StatTableSort, StatTableSortKey } from '../utils/statTable';
import { usePokemonTypeFilter } from './usePokemonTypeFilter';
import { usePokemonMoveFilter } from './usePokemonMoveFilter';
import { usePokemonAbilityFilter } from './usePokemonAbilityFilter';
import { useMoveNameList } from './useMoveNameList';
import { useAbilityNameList } from './useAbilityNameList';
import { MEGA_FORMS, formatMegaLabel } from '../config/megaEvolution';
import { getMegaAbility } from '../config/megaAbilities';
import { getCachedMegaSprite, useMegaSpritePrefetch } from './useMegaSprite';
import { toTitleCase, toReadableName } from '../utils/displayName';

// Same Gen 9 dex SpeedTiersPage.tsx reads Mega base stats/types from - see
// this file's header comment.
const GEN_NUM = 9;

/**
 * A generic row shape shared by both a plain roster species and a synthetic
 * Mega-form row - the table only needs a label/sprite/stats/click-handler to
 * render and sort, not the underlying species data itself (which differs:
 * `SpeciesRosterEntry` for a plain row, MEGA_FORMS's base species + stone
 * item name for a Mega row - see this file's header).
 */
export interface StatTableRow {
  key: string;
  displayName: string;
  spriteUrl: string;
  types: string[];
  abilities: string[];
  hp: number | null;
  attack: number | null;
  defense: number | null;
  specialAttack: number | null;
  specialDefense: number | null;
  speed: number | null;
  bst: number | null;
  onClick: () => void;
}

// Dashes (null) for every column when stats are missing - see file header.
function statColumns(stats: PokemonStats | null): Pick<StatTableRow, StatTableSortKey> {
  return {
    hp: stats?.hp ?? null,
    attack: stats?.attack ?? null,
    defense: stats?.defense ?? null,
    specialAttack: stats?.specialAttack ?? null,
    specialDefense: stats?.specialDefense ?? null,
    speed: stats?.speed ?? null,
    bst: stats ? computeBST(stats) : null,
  };
}

/** Inputs: AddPokemonStatTable.tsx's own props, minus its rendering-only ones. */
export interface UseAddPokemonTableRowsArgs {
  roster: SpeciesRosterEntry[];
  rulesetId: RegulationId;
  getCachedEntry: (species: string) => PokeAPICacheEntry | null;
  onSelect: (species: SpeciesRosterEntry, itemOverride?: string) => void;
  savedPokemon?: SavedPokemonEntry[];
  onSelectSaved?: (entry: SavedPokemonEntry) => void;
}

export interface UseAddPokemonTableRowsResult {
  chips: TagChip[];
  setChips: (chips: TagChip[]) => void;
  setSearch: (query: string) => void;
  /** Chip option candidates, normalized back to slug form. */
  moveOptions: string[];
  abilityOptions: string[];
  sort: StatTableSort | null;
  handleSortClick: (key: StatTableSortKey) => void;
  /** Species rows with each Mega row spliced in below its base, then sorted. */
  sortedRows: StatTableRow[];
  /** Matching "From Box" entries; empty when the caller omits the Box pair. */
  filteredSaved: SavedPokemonEntry[];
}

/** See this file's header comment. */
export function useAddPokemonTableRows({
  roster,
  rulesetId,
  getCachedEntry,
  onSelect,
  savedPokemon,
  onSelectSaved,
}: UseAddPokemonTableRowsArgs): UseAddPokemonTableRowsResult {
  const [search, setSearch] = useState('');
  const [chips, setChips] = useState<TagChip[]>([]);
  const [sort, setSort] = useState<StatTableSort | null>(null);
  const gen = Generations.get(GEN_NUM);
  // Warms useMegaSprite.ts's module-level id/URL cache for every
  // Champions-legal Mega form, same call SpeedTiersPage.tsx/TeamCard.tsx make
  // - safe to call again here even when a caller already has (e.g.
  // TeamCard.tsx's own useMegaSpritePrefetch call), since it shares one
  // cache and no-ops once warm. Triggers a re-render (the row building below
  // has no memoization to route the version counter through) once real
  // sprite URLs land, so a Mega row's fallback-to-base sprite gets replaced
  // live rather than staying pinned to whatever was cached at first render.
  useMegaSpritePrefetch();

  // Chip option candidates - see SpeciesPickerCard.tsx's identical comment
  // for why move/ability names need re-normalizing back to their slug form.
  const moveNameList = useMoveNameList();
  const abilityNameList = useAbilityNameList();
  const moveOptions = useMemo(() => moveNameList.map(normalizeNameForAPI), [moveNameList]);
  const abilityOptions = useMemo(() => abilityNameList.map(normalizeNameForAPI), [abilityNameList]);

  const typeChipValues = chips.filter((c) => c.category === 'type').map((c) => c.value);
  const moveChipValues = chips.filter((c) => c.category === 'move').map((c) => c.value);
  const abilityChipValues = chips.filter((c) => c.category === 'ability').map((c) => c.value);

  const typeMembers = usePokemonTypeFilter(typeChipValues);
  const moveMembers = usePokemonMoveFilter(moveChipValues);
  const abilityMembers = usePokemonAbilityFilter(abilityChipValues);

  // Resolves one chip to its matching species set, or null while its
  // category's hook is still fetching.
  function resolvedSetForChip(chip: TagChip): Set<string> | null {
    if (chip.category === 'type') return typeMembers.get(chip.value) ?? null;
    if (chip.category === 'move') return moveMembers.get(chip.value) ?? null;
    return abilityMembers.get(chip.value) ?? null;
  }

  const chipSets = chips.map(resolvedSetForChip);

  // Shared by both the plain-roster and "From Box" halves below. `set ===
  // null` is a still-pending chip, which must not exclude anything - an
  // all-or-nothing wait read as a flicker in testing (see file header).
  const matchesChips = (speciesName: string): boolean =>
    chipSets.every((set) => set === null || set.has(speciesName.toLowerCase()));

  const matchesSearchText = (name: string): boolean =>
    search.trim().length === 0 || name.toLowerCase().includes(search.toLowerCase());

  // Mega-row equivalent of matchesChips - type/ability chips check the Mega
  // slug's own type/ability, since those can differ from the base form (e.g.
  // Mega Gyarados retypes to Water/Dark). See file header for move chips.
  const matchesMegaChips = (
    calcSpecies: ReturnType<typeof gen.species.get>,
    megaAbility: string | undefined,
    baseSpeciesName: string,
  ): boolean =>
    chips.every((chip, i) => {
      if (chip.category === 'type') {
        if (!calcSpecies) return false;
        return calcSpecies.types.some((t) => t.toLowerCase() === chip.value);
      }
      if (chip.category === 'ability' && megaAbility) {
        return normalizeNameForAPI(megaAbility) === chip.value;
      }
      // Ability chip with no confirmed Mega-ability override, or a move
      // chip - both fall back to the base species' own chip-set membership.
      const set = chipSets[i];
      return set === null || set.has(baseSpeciesName.toLowerCase());
    });

  const legalRoster = roster.filter((pkmn) => validateSpeciesLegality(pkmn.name, rulesetId));
  const filteredRoster = legalRoster
    .filter((pkmn) => matchesSearchText(pkmn.name))
    .filter((pkmn) => chips.length === 0 || matchesChips(pkmn.name));

  const speciesRows: StatTableRow[] = filteredRoster.map((species) => {
    const cacheEntry = getCachedEntry(normalizeSpeciesForAPI(species.name));
    const stats = cacheEntry?.baseStats ?? null;
    return {
      key: `species:${species.name}`,
      displayName: species.name,
      spriteUrl: species.spriteUrl,
      types: cacheEntry?.types ?? [],
      abilities: cacheEntry?.abilities.map(toReadableName) ?? [],
      ...statColumns(stats),
      onClick: () => onSelect(species),
    };
  });

  // Grouped by base species name (not a flat list) so each Mega row can be
  // spliced in directly below its own base species, rather than all Mega
  // rows trailing the full species list.
  const megaRowsBySpecies = new Map<string, StatTableRow[]>();
  MEGA_FORMS.forEach(({ item, ...entry }) => {
    const baseSpecies = legalRoster.find(
      (pkmn) => pkmn.name.toLowerCase() === entry.species.toLowerCase(),
    );
    if (!baseSpecies) return;

    const slug = `${entry.species}-${entry.suffix}`;
    const calcSpecies = gen.species.get(toID(slug));
    const stats: PokemonStats | null = calcSpecies
      ? {
          hp: calcSpecies.baseStats.hp,
          attack: calcSpecies.baseStats.atk,
          defense: calcSpecies.baseStats.def,
          specialAttack: calcSpecies.baseStats.spa,
          specialDefense: calcSpecies.baseStats.spd,
          speed: calcSpecies.baseStats.spe,
        }
      : null;
    const displayName = formatMegaLabel(baseSpecies.name, entry.suffix);
    const megaAbility = getMegaAbility(slug);

    if (!matchesSearchText(displayName)) return;
    if (!matchesMegaChips(calcSpecies, megaAbility, baseSpecies.name)) return;

    const megaRow: StatTableRow = {
      key: `mega:${item}:${entry.species}`,
      displayName,
      spriteUrl: getCachedMegaSprite(slug)?.spriteUrl ?? baseSpecies.spriteUrl,
      types: calcSpecies ? [...calcSpecies.types] : [],
      abilities: megaAbility ? [megaAbility] : [],
      ...statColumns(stats),
      onClick: () => onSelect(baseSpecies, toTitleCase(item)),
    };
    const existing = megaRowsBySpecies.get(baseSpecies.name);
    if (existing) {
      existing.push(megaRow);
    } else {
      megaRowsBySpecies.set(baseSpecies.name, [megaRow]);
    }
  });

  const speciesRowByName = new Map(filteredRoster.map((s, i) => [s.name, speciesRows[i]]));
  const rows: StatTableRow[] = assembleStatTableRows(
    legalRoster.map((s) => s.name),
    speciesRowByName,
    megaRowsBySpecies,
  );
  const sortedRows = sort ? sortStatTableRows(rows, sort, (row) => row[sort.key]) : rows;

  const handleSortClick = (key: StatTableSortKey) =>
    setSort((prev) => nextStatTableSort(prev, key));

  const showBoxResults = savedPokemon !== undefined && onSelectSaved !== undefined;
  const filteredSaved = showBoxResults
    ? savedPokemon
        .filter((entry) => validateSpeciesLegality(entry.pokemon.showdownData.species, rulesetId))
        .filter(
          (entry) =>
            entry.label.toLowerCase().includes(search.toLowerCase()) ||
            matchesSearchText(entry.pokemon.showdownData.species),
        )
        .filter((entry) => chips.length === 0 || matchesChips(entry.pokemon.showdownData.species))
    : [];

  return {
    chips,
    setChips,
    setSearch,
    moveOptions,
    abilityOptions,
    sort,
    handleSortClick,
    sortedRows,
    filteredSaved,
  };
}
