/**
 * EditOverlays.tsx - Orchestrates ItemSpriteBox, AbilityCapsule, and MoveBubbleGrid.
 * Owns the shared selection/tooltip/picker state; each child is presentational only.
 *
 * Hover state is lifted to a single `hoveredKey` + `hoveredRect` (the trigger's
 * own getBoundingClientRect(), captured once on hover-enter) + `hoveredCardRect`
 * (the same trigger's closest `[data-pokemon-card]` ancestor, for Tooltip's
 * card-width lock - see measureDropdownHeight.ts for the same lookup pattern);
 * one shared <Tooltip> renders `position: fixed` next to whatever was actually
 * hovered. Each child also wires up a touch long-press (useLongPress.ts) as
 * mouse hover's touch analog - holding calls the same hoverEnter/hoverLeave
 * this component passes down, and preventDefaults the trailing tap so it
 * doesn't also open the picker (Touch-Accessible Hover Content Leg 1, see
 * TODO.md).
 *
 * The active item/ability/move picker panel works the same way: `activeMenu`
 * pairs with `activeMenuAnchorRect`/`activeMenuCardRect` (captured once on
 * open, same rect lookups as the tooltip) plus the existing
 * `activeMenuMaxHeight`, and renders via FloatingCardPanel - floating over
 * this component's existing item/ability/move content instead of replacing
 * it in place (Card Popup Consistency Leg 2 - see TODO.md). Opening a picker
 * clears any open tooltip so the two floats never stack.
 */

import { useState, useEffect, useMemo } from 'react';
import type { MouseEvent } from 'react';
import type {
  ImportedPokemonInfo,
  ItemData,
  MoveData,
  AbilityData,
  ShowdownPokemon,
  ChampionsUsageRankedEntry,
} from '../types/pokemon';
import type { UseGameDataReturn } from '../hooks/useGameData';
import type { RegulationId } from '../utils/pokemonRules';
import { normalizeSlug } from '../utils/pokemonRules';
import { toReadableName } from '../utils/displayName';
import { measureDropdownMaxHeight } from '../utils/measureDropdownHeight';
import { getAbilityMoveBoostMultiplier } from '../config/abilityMoveBoosts';
import MoveBubbleGrid, { type HoverKey } from './MoveBubbleGrid';
import ItemSpriteBox from './ItemSpriteBox';
import ItemPickerPanel from './ItemPickerPanel';
import AbilityCapsule from './AbilityCapsule';
import AbilityPickerPanel from './AbilityPickerPanel';
import MovePickerPanel from './MovePickerPanel';
import MegaFormToggleBadge from './MegaFormToggleBadge';
import Tooltip from './Tooltip';
import TooltipContent from './TooltipContent';
import FloatingCardPanel from './FloatingCardPanel';

interface EditOverlaysProps {
  pokemon: ImportedPokemonInfo;
  gameDataState: UseGameDataReturn;
  rulesetId: RegulationId;
  // Which regulation's balance patches (config/championsRegulationPatches.ts)
  // move/ability text follows. Separate from rulesetId (picker legality):
  // the Box judges legality against the default regulation but shows the
  // latest balance, per docs/investigations/reg-m-d.md §7.
  balanceRegulation: RegulationId;
  resolveSprite: (remoteUrl: string) => string;
  onUpdatePokemon: (updates: Partial<ShowdownPokemon>) => void;
  // Mega Team Card Flip (see TODO.md) - undefined when this slot isn't
  // holding its own Mega Stone, so no badge renders at all. The badge only
  // flips EditablePokemonCore.tsx's *display*: the ability capsule below
  // still edits the real stored showdownData.ability either way, the same
  // click target it always was - `megaAbilityOverride` (already resolved by
  // EditablePokemonCore, which owns every other piece of Mega display state)
  // just overrides what name/effect text that capsule and its tooltip show
  // while active.
  megaToggle?: { isActive: boolean; onToggle: () => void };
  megaAbilityOverride?: { name: string; data: AbilityData | null };
}

export default function EditOverlays({
  pokemon,
  gameDataState,
  rulesetId,
  balanceRegulation,
  resolveSprite,
  onUpdatePokemon,
  megaToggle,
  megaAbilityOverride,
}: EditOverlaysProps) {
  const {
    getItems,
    getItemData,
    getAbilityData,
    getMoveData,
    getEnrichedSpeciesOptions,
    getChampionsUsage,
  } = gameDataState;
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [activeMenuMaxHeight, setActiveMenuMaxHeight] = useState(400);
  const [activeMenuAnchorRect, setActiveMenuAnchorRect] = useState<DOMRect | null>(null);
  const [activeMenuCardRect, setActiveMenuCardRect] = useState<DOMRect | null>(null);
  const [hoveredKey, setHoveredKey] = useState<HoverKey>(null);
  const [hoveredRect, setHoveredRect] = useState<DOMRect | null>(null);
  const [hoveredCardRect, setHoveredCardRect] = useState<DOMRect | null>(null);
  const [selectedItem, setSelectedItem] = useState<string>(pokemon.showdownData.item || '');
  const [selectedAbility, setSelectedAbility] = useState<string>(
    pokemon.showdownData.ability || '',
  );
  const [selectedMoves, setSelectedMoves] = useState<string[]>([
    pokemon.showdownData.moves[0] || '',
    pokemon.showdownData.moves[1] || '',
    pokemon.showdownData.moves[2] || '',
    pokemon.showdownData.moves[3] || '',
  ]);

  // Resyncs item/ability/moves off the pokemon prop itself (not just on mount)
  // - "adjust state during render" pattern, same shape as TeamCard.tsx's
  // rosterIdsKey. This component's own click handlers already setSelectedX
  // optimistically before onUpdatePokemon resolves, so by the time the prop
  // actually changes to match, these checks are no-ops; what they're really
  // for is an *externally*-applied update (Real Set import, Roster Swap,
  // Saved Set load, Paste Pokémon, Speed Tiers override save) that bypasses
  // these handlers entirely and swaps `pokemon` straight from outside - see
  // Web Bug Sweep Leg 4, TODO.md.
  const propItem = pokemon.showdownData.item || '';
  const propAbility = pokemon.showdownData.ability || '';
  const propMovesKey = [0, 1, 2, 3].map((i) => pokemon.showdownData.moves[i] || '').join('|');
  const [prevPropItem, setPrevPropItem] = useState(propItem);
  const [prevPropAbility, setPrevPropAbility] = useState(propAbility);
  const [prevPropMovesKey, setPrevPropMovesKey] = useState(propMovesKey);
  if (propItem !== prevPropItem) {
    setPrevPropItem(propItem);
    setSelectedItem(propItem);
  }
  if (propAbility !== prevPropAbility) {
    setPrevPropAbility(propAbility);
    setSelectedAbility(propAbility);
  }
  if (propMovesKey !== prevPropMovesKey) {
    setPrevPropMovesKey(propMovesKey);
    setSelectedMoves([0, 1, 2, 3].map((i) => pokemon.showdownData.moves[i] || ''));
  }
  const [legalMoves, setLegalMoves] = useState<MoveData[]>([]);
  const [legalAbilities, setLegalAbilities] = useState<AbilityData[]>([]);
  const [moveUsage, setMoveUsage] = useState<ChampionsUsageRankedEntry[]>([]);
  const [abilityUsage, setAbilityUsage] = useState<ChampionsUsageRankedEntry[]>([]);
  const [itemUsage, setItemUsage] = useState<ChampionsUsageRankedEntry[]>([]);
  const [itemData, setItemData] = useState<ItemData | null>(null);
  const [itemSpriteFailed, setItemSpriteFailed] = useState(false);
  const [itemFallbackSpriteFailed, setItemFallbackSpriteFailed] = useState(false);
  const [abilityData, setAbilityData] = useState<AbilityData | null>(null);
  const [moveDataSlots, setMoveDataSlots] = useState<Array<MoveData | null>>([
    null,
    null,
    null,
    null,
  ]);

  // Caps the panel at whatever room is left between the trigger and the
  // bottom of this PokemonCard, not a fixed height - see
  // measureDropdownHeight.ts. anchorRect/cardRect are captured the same way
  // as the tooltip's hoverEnter below, for FloatingCardPanel's card-width lock.
  const toggleMenu = (menuName: string, e: MouseEvent<HTMLElement>) => {
    if (activeMenu === menuName) {
      setActiveMenu(null);
      return;
    }
    setActiveMenuMaxHeight(measureDropdownMaxHeight(e.currentTarget));
    setActiveMenuAnchorRect(e.currentTarget.getBoundingClientRect());
    setActiveMenuCardRect(
      e.currentTarget.closest<HTMLElement>('[data-pokemon-card]')?.getBoundingClientRect() ?? null,
    );
    setActiveMenu(menuName);
    setHoveredKey(null); // don't let the tooltip float over the same content as the picker
  };
  const closeMenu = () => setActiveMenu(null);

  const hoverEnter = (key: HoverKey, triggerEl: HTMLElement) => {
    setHoveredKey(key);
    setHoveredRect(triggerEl.getBoundingClientRect());
    setHoveredCardRect(
      triggerEl.closest<HTMLElement>('[data-pokemon-card]')?.getBoundingClientRect() ?? null,
    );
  };
  const hoverLeave = (key: HoverKey) => setHoveredKey((prev) => (prev === key ? null : prev));

  const handleItemClick = (item: ItemData) => {
    // Store the readable form ("Fairy Feather"), not the raw API slug
    // ("fairy-feather") - keeps display text/tooltips readable and keeps
    // exact-match checks (e.g. the Fairy Feather sprite fallback) working
    // regardless of whether the item came from pasted Showdown text or a
    // picker selection. normalizeNameForAPI still re-derives the correct
    // slug from this when re-fetching, so nothing downstream breaks.
    setSelectedItem(toReadableName(item.name));
    setItemData(item);
    onUpdatePokemon({ item: toReadableName(item.name) });
    closeMenu();
  };

  const handleAbilityClick = (ability: AbilityData) => {
    setSelectedAbility(toReadableName(ability.name));
    setAbilityData(ability);
    onUpdatePokemon({ ability: toReadableName(ability.name) });
    closeMenu();
  };

  const handleMoveClick = (index: number, move: MoveData) => {
    setSelectedMoves((prev) => {
      const next = [...prev];
      next[index] = toReadableName(move.name);
      onUpdatePokemon({ moves: next });
      return next;
    });
    setMoveDataSlots((prev) => {
      const next = [...prev];
      next[index] = move;
      return next;
    });
    closeMenu();
  };

  // newOrder[i] is the original slot index now shown at position i (see
  // MoveBubbleGrid.tsx's onReorderMoves doc) - re-indexing both arrays by it
  // is what lets MoveBubbleGrid reset its own local drag order back to
  // identity once this commits.
  const handleMoveReorder = (newOrder: number[]) => {
    setSelectedMoves((prev) => {
      const next = newOrder.map((i) => prev[i]);
      onUpdatePokemon({ moves: next });
      return next;
    });
    setMoveDataSlots((prev) => newOrder.map((i) => prev[i]));
  };

  // Real legal movepool + ability pool for this species (never a per-Pokemon fallback)
  useEffect(() => {
    let cancelled = false;
    getEnrichedSpeciesOptions(
      pokemon.showdownData.species,
      pokemon.showdownData.gender,
      balanceRegulation,
    )
      .then(({ moves, abilities }) => {
        if (cancelled) return;
        setLegalMoves(moves);
        setLegalAbilities(abilities);
      })
      .catch(() => {
        if (!cancelled)
          console.warn(`No learnset data available for species: ${pokemon.showdownData.species}`);
      });
    return () => {
      cancelled = true;
    };
  }, [
    pokemon.showdownData.species,
    pokemon.showdownData.gender,
    balanceRegulation,
    getEnrichedSpeciesOptions,
  ]);

  // Champions ranked-ladder usage (same source/cache as the Calc page's
  // auto-fill and the Battle Logger's "Likely Set" popover) - drives the
  // Item/Ability/Move picker panels' most-used-first ordering and percentage
  // display below. A species with no usage data yet (never fetched, or the
  // API has nothing for it) just leaves all three pickers in their existing
  // legality-derived order with no percentages shown - never blocks the
  // item/move/ability lists themselves.
  useEffect(() => {
    let cancelled = false;
    getChampionsUsage(pokemon.showdownData.species)
      .then((usage) => {
        if (cancelled) return;
        setMoveUsage(usage?.moves ?? []);
        setAbilityUsage(usage?.abilities ?? []);
        setItemUsage(usage?.items ?? []);
      })
      .catch(() => {
        if (!cancelled) {
          setMoveUsage([]);
          setAbilityUsage([]);
          setItemUsage([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [pokemon.showdownData.species, getChampionsUsage]);

  // Keyed by the same lowercase-hyphenated slug MoveData/AbilityData.name
  // already uses - normalizeSlug is the exact inverse of toReadableName, so
  // this lines up with the API's Title Case usage names without a live
  // round-trip check.
  const movePercentByName = useMemo(
    () => Object.fromEntries(moveUsage.map((m) => [normalizeSlug(m.name), m.percentage])),
    [moveUsage],
  );
  const abilityPercentByName = useMemo(
    () => Object.fromEntries(abilityUsage.map((a) => [normalizeSlug(a.name), a.percentage])),
    [abilityUsage],
  );
  const itemPercentByName = useMemo(
    () => Object.fromEntries(itemUsage.map((i) => [normalizeSlug(i.name), i.percentage])),
    [itemUsage],
  );

  // Most-used-first; anything with no usage entry (percentage undefined)
  // sorts after every ranked entry, keeping its original relative order
  // (Array.sort is stable) rather than being shuffled to a random spot.
  const sortedLegalMoves = useMemo(
    () =>
      [...legalMoves].sort(
        (a, b) => (movePercentByName[b.name] ?? -1) - (movePercentByName[a.name] ?? -1),
      ),
    [legalMoves, movePercentByName],
  );
  const sortedLegalAbilities = useMemo(
    () =>
      [...legalAbilities].sort(
        (a, b) => (abilityPercentByName[b.name] ?? -1) - (abilityPercentByName[a.name] ?? -1),
      ),
    [legalAbilities, abilityPercentByName],
  );
  // Items aren't species-legality-filtered like moves/abilities (any item can
  // be held), only regulation-filtered. Keyed on balanceRegulation, not
  // rulesetId: the Box has no regulation of its own and gets the latest
  // pool, per docs/investigations/reg-m-d.md §7.
  const sortedItems = useMemo(
    () =>
      getItems(balanceRegulation).sort(
        (a, b) => (itemPercentByName[b.name] ?? -1) - (itemPercentByName[a.name] ?? -1),
      ),
    [getItems, balanceRegulation, itemPercentByName],
  );

  // Resets sprite-failed flags and clears stale item data the moment
  // selectedItem changes - set during render rather than in an effect, see
  // https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes
  const [resolvedForItem, setResolvedForItem] = useState(selectedItem);
  if (selectedItem !== resolvedForItem) {
    setResolvedForItem(selectedItem);
    setItemSpriteFailed(false);
    setItemFallbackSpriteFailed(false);
    if (!selectedItem) setItemData(null);
  }

  // Resolve full metadata (sprite/description) for whatever item is currently equipped
  useEffect(() => {
    if (!selectedItem) return;
    let cancelled = false;
    getItemData(selectedItem).then((data) => {
      if (!cancelled) setItemData(data);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedItem, getItemData]);

  // Clears stale ability data the moment selectedAbility changes - same render-time pattern as above
  const [resolvedForAbility, setResolvedForAbility] = useState(selectedAbility);
  if (selectedAbility !== resolvedForAbility) {
    setResolvedForAbility(selectedAbility);
    if (!selectedAbility) setAbilityData(null);
  }

  // Resolve full metadata (effect description) for whatever ability is currently equipped
  useEffect(() => {
    if (!selectedAbility) return;
    let cancelled = false;
    getAbilityData(selectedAbility, balanceRegulation).then((data) => {
      if (!cancelled) setAbilityData(data);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedAbility, balanceRegulation, getAbilityData]);

  const displayedAbilityName = megaAbilityOverride?.name || selectedAbility;
  const displayedAbilityData = megaAbilityOverride ? megaAbilityOverride.data : abilityData;

  // Per-move "does the equipped ability boost this equipped move" check
  // (Ability-Affects-Move Indicator, see TODO.md) - uses displayedAbilityName
  // so the indicator follows the Mega's forced ability while the flip is
  // active, same as the ability capsule/tooltip above.
  const moveBoosts = useMemo(
    () =>
      moveDataSlots.map((move) =>
        move ? getAbilityMoveBoostMultiplier(displayedAbilityName, move) : null,
      ),
    [moveDataSlots, displayedAbilityName],
  );

  // Resolve full metadata (type/category/power/pp/accuracy/description) for the 4 equipped moves
  useEffect(() => {
    let cancelled = false;
    Promise.all(
      selectedMoves.map((name) =>
        name ? getMoveData(name, balanceRegulation) : Promise.resolve(null),
      ),
    ).then((results) => {
      if (!cancelled) setMoveDataSlots(results);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedMoves, balanceRegulation, getMoveData]);

  // Parsed once for the floating move picker below rather than re-parsing
  // activeMenu's "move{index}" suffix in both moveIndex and onSelect.
  const activeMoveIndex = activeMenu?.startsWith('move') ? Number(activeMenu.slice(4)) : null;

  return (
    <div className="flex flex-col items-center gap-2.5">
      {/* Item Sprite Box - MegaFormToggleBadge sits in its top-right corner
          (Mega Team Card Flip, see TODO.md) only while this slot holds its
          own Mega Stone. */}
      <div className="relative">
        <ItemSpriteBox
          selectedItem={selectedItem}
          itemData={itemData}
          spriteFailed={itemSpriteFailed}
          fallbackSpriteFailed={itemFallbackSpriteFailed}
          resolveSprite={resolveSprite}
          onSpriteError={() => setItemSpriteFailed(true)}
          onFallbackSpriteError={() => setItemFallbackSpriteFailed(true)}
          onHoverEnter={(el) => hoverEnter('item', el)}
          onHoverLeave={() => hoverLeave('item')}
          onToggleMenu={(e) => toggleMenu('item', e)}
        />
        {megaToggle && (
          <MegaFormToggleBadge
            isActive={megaToggle.isActive}
            onToggle={megaToggle.onToggle}
            resolveSprite={resolveSprite}
          />
        )}
      </div>

      {/* Ability Capsule - shows the Mega's forced ability while the flip is
          active (megaAbilityOverride), but still edits the real stored
          ability on click either way. */}
      <AbilityCapsule
        selectedAbility={displayedAbilityName}
        onHoverEnter={(el) => hoverEnter('ability', el)}
        onHoverLeave={() => hoverLeave('ability')}
        onToggleMenu={(e) => toggleMenu('ability', e)}
      />

      {/* Move Bubbles - strict 2x2 grid, identical widths, wraps long names */}
      <MoveBubbleGrid
        moveDataSlots={moveDataSlots}
        selectedMoves={selectedMoves}
        moveBoosts={moveBoosts}
        ability={displayedAbilityName}
        onToggleMenu={toggleMenu}
        onHoverEnter={hoverEnter}
        onHoverLeave={hoverLeave}
        onReorderMoves={handleMoveReorder}
      />

      {/* Active item/ability/move picker, floated over this region rather than replacing it - see FloatingCardPanel.tsx */}
      {activeMenu === 'item' && activeMenuAnchorRect && (
        <FloatingCardPanel anchorRect={activeMenuAnchorRect} cardRect={activeMenuCardRect}>
          <ItemPickerPanel
            items={sortedItems}
            usagePercentByName={itemPercentByName}
            maxHeight={activeMenuMaxHeight}
            resolveSprite={resolveSprite}
            onSelect={handleItemClick}
            onClose={closeMenu}
          />
        </FloatingCardPanel>
      )}
      {activeMenu === 'ability' && activeMenuAnchorRect && (
        <FloatingCardPanel anchorRect={activeMenuAnchorRect} cardRect={activeMenuCardRect}>
          <AbilityPickerPanel
            abilities={sortedLegalAbilities}
            usagePercentByName={abilityPercentByName}
            maxHeight={activeMenuMaxHeight}
            onSelect={handleAbilityClick}
            onClose={closeMenu}
          />
        </FloatingCardPanel>
      )}
      {activeMoveIndex !== null && activeMenuAnchorRect && (
        <FloatingCardPanel anchorRect={activeMenuAnchorRect} cardRect={activeMenuCardRect}>
          <MovePickerPanel
            moveIndex={activeMoveIndex}
            moves={sortedLegalMoves}
            usagePercentByName={movePercentByName}
            rulesetId={rulesetId}
            maxHeight={activeMenuMaxHeight}
            onSelect={(move) => handleMoveClick(activeMoveIndex, move)}
            onClose={closeMenu}
          />
        </FloatingCardPanel>
      )}

      {/* Single shared tooltip, fixed-positioned next to whatever was actually hovered */}
      {hoveredKey && hoveredRect && (
        <Tooltip
          content={
            <TooltipContent
              hoveredKey={hoveredKey}
              selectedItem={selectedItem}
              itemData={itemData}
              selectedAbility={displayedAbilityName}
              abilityData={displayedAbilityData}
              selectedMoves={selectedMoves}
              moveDataSlots={moveDataSlots}
              moveBoosts={moveBoosts}
            />
          }
          anchorRect={hoveredRect}
          cardRect={hoveredCardRect}
        />
      )}
    </div>
  );
}
