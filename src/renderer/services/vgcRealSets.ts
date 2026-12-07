/**
 * Per-species real-set extraction pipeline (VGCPastes Per-Species Real-Set
 * Extraction, see TODO.md and docs/investigations/
 * vgcpastes-realset-extraction-scope.md for the scoping session). Given a
 * regulation's already-cached VgcPasteTeamRow[] (useVgcPastesCache.ts - no
 * new fetch needed to get the row list itself) and a target species, filters
 * to the rows that mention it, fetches+parses only those pastes, and dedupes
 * the resulting move/item/ability/nature/EV bundles into an occurrence count.
 *
 * Species matching keys through `toRealSetsSpeciesKey()` (below), which is
 * `normalizeUsageCacheKey()` (services/championsBattleData.ts) plus a few
 * PokeAPI-to-Showdown spelling aliases, against the sheet's own
 * Showdown-format species text (VgcPasteTeamRow.species). The sheet match is
 * exact except where `sheetTokenFeeds` documents a deliberate loosening.
 *
 * The fetch loop is deliberately sequential (a plain `for...of` with
 * `await`, never `Promise.all`) - CLAUDE.md's eighth exception requires
 * politeness for any bulk sheet-driven pokepaste fetching, and a regulation
 * tab can hold 200+ rows.
 *
 * Real Set Sampling Progressive Loading (Web Bug Sweep Leg 12, see TODO.md):
 * a species with many matching rows can take a real wall-clock while to
 * sample politely one paste at a time. `extractRealSetsForSpecies`'s
 * optional `onProgress` is called after every row (matched, skipped, or
 * failed) with the merged-so-far bundles, so a caller
 * (useVgcRealSetsCache.ts) can render results as they accumulate instead of
 * only after the whole loop finishes.
 */

import { parseShowdownText } from './parser';
import { fetchPokepaste, extractPokepasteId } from './pokepaste';
import { normalizeUsageCacheKey } from './championsBattleData';
import { getMegaApiSlug } from '../config/megaEvolution';
import type {
  ShowdownPokemon,
  VgcPasteTeamRow,
  VgcRealSetBundle,
  VgcRealSetsEntry,
} from '../types/pokemon';

// PokeAPI-shaped spellings of names Showdown writes differently, so a lookup
// arriving with either spelling shares one key and one cache entry.
const SPECIES_KEY_ALIASES: Record<string, string> = {
  'tatsugiri-curly': 'tatsugiri',
  'greninja-battle-bond': 'greninja-bond',
};

/** Real-sets key for a species/Mega name: the usage-cache key with PokeAPI spellings folded onto Showdown's. */
export function toRealSetsSpeciesKey(species: string): string {
  const key = normalizeUsageCacheKey(species);
  return SPECIES_KEY_ALIASES[key] ?? key;
}

function isTatsugiriKey(key: string): boolean {
  return key === 'tatsugiri' || key.startsWith('tatsugiri-');
}

/**
 * Whether a sheet species token can hold `targetKey`'s set. The sheet column
 * is a pre-filter only: extractRealSetsForSpecies checks each fetched paste,
 * so a loose match costs one extra fetch, never a wrong set. Loose on purpose
 * (decided by Vanny, docs/investigations/reg-m-d-sample-teams.md):
 * - Tatsugiri family-wide: the sheet writes bare "Tatsugiri" and form-less
 *   "Tatsugiri-Mega", and a non-Mega token can still hold Tatsugirinite.
 * - plain "Greninja" may be Battle Bond; the sheet never writes Greninja-Bond.
 * Everything else stays exact, so a base lookup skips its Mega's rows.
 */
function sheetTokenFeeds(tokenKey: string, targetKey: string): boolean {
  if (tokenKey === targetKey) return true;
  if (isTatsugiriKey(tokenKey) && isTatsugiriKey(targetKey)) return true;
  return tokenKey === 'greninja' && targetKey === 'greninja-bond';
}

/**
 * The key a parsed paste member's set counts under. Mega comes from the held
 * stone because parseShowdownText strips a Mega suffix back to base, and a
 * plain-named Greninja with Battle Bond is Greninja-Bond (decided by Vanny).
 */
function pasteMemberKey(pokemon: ShowdownPokemon): string {
  const megaSlug = getMegaApiSlug(pokemon.item, pokemon.species);
  if (megaSlug) return toRealSetsSpeciesKey(megaSlug);
  const key = toRealSetsSpeciesKey(pokemon.species);
  if (key === 'greninja' && pokemon.ability?.trim().toLowerCase() === 'battle bond') {
    return 'greninja-bond';
  }
  return key;
}

/** True when one of a row's own sheet species tokens could hold `targetSpecies`'s set - see sheetTokenFeeds. */
export function matchesSpecies(rowSpecies: string[], targetSpecies: string): boolean {
  const targetKey = toRealSetsSpeciesKey(targetSpecies);
  return rowSpecies.some((species) => sheetTokenFeeds(toRealSetsSpeciesKey(species), targetKey));
}

/** Narrows a regulation's cached rows to only the ones that mention `targetSpecies`. */
export function filterRowsBySpecies(
  rows: VgcPasteTeamRow[],
  targetSpecies: string,
): VgcPasteTeamRow[] {
  return rows.filter((row) => matchesSpecies(row.species, targetSpecies));
}

/** Builds a single-occurrence bundle from one parsed Pokemon - see mergeRealSetBundles for how duplicates collapse. */
export function toRealSetBundle(pokemon: ShowdownPokemon): VgcRealSetBundle {
  return {
    item: pokemon.item,
    ability: pokemon.ability,
    nature: pokemon.nature,
    moves: [...pokemon.moves].sort(),
    evs: pokemon.evs,
    occurrences: 1,
  };
}

/** Case-insensitive equality key for dedupe - moves are already sorted by toRealSetBundle. */
function bundleDedupeKey(bundle: VgcRealSetBundle): string {
  return JSON.stringify({
    item: bundle.item?.toLowerCase() ?? null,
    ability: bundle.ability?.toLowerCase() ?? null,
    nature: bundle.nature?.toLowerCase() ?? null,
    moves: bundle.moves.map((move) => move.toLowerCase()),
    evs: bundle.evs,
  });
}

/**
 * Collapses a list of one-occurrence bundles (one per sampled paste) into
 * distinct bundles with a summed occurrence count, most-seen first.
 */
export function mergeRealSetBundles(bundles: VgcRealSetBundle[]): VgcRealSetBundle[] {
  const merged = new Map<string, VgcRealSetBundle>();
  for (const bundle of bundles) {
    const key = bundleDedupeKey(bundle);
    const existing = merged.get(key);
    if (existing) {
      existing.occurrences += bundle.occurrences;
    } else {
      merged.set(key, { ...bundle });
    }
  }
  return [...merged.values()].sort((a, b) => b.occurrences - a.occurrences);
}

/** Merged-so-far snapshot passed to `onProgress` after each row is processed - see this file's header comment. */
export interface VgcRealSetsExtractionProgress {
  processedRows: number;
  totalRows: number;
  sampledTeamCount: number;
  bundles: VgcRealSetBundle[];
}

/**
 * Fetches+parses only `matchingRows` (already filtered by filterRowsBySpecies)
 * and returns the deduped result. A row whose pokepasteUrl doesn't parse as a
 * pokepast.es link, whose fetch fails, or whose paste's Showdown text doesn't
 * actually contain `species` (a sheet species-text mismatch) is skipped
 * rather than failing the whole extraction - one bad source row shouldn't
 * block every other sampled team.
 */
export async function extractRealSetsForSpecies(
  species: string,
  matchingRows: VgcPasteTeamRow[],
  onProgress?: (progress: VgcRealSetsExtractionProgress) => void,
): Promise<VgcRealSetsEntry> {
  const targetKey = toRealSetsSpeciesKey(species);
  const rawBundles: VgcRealSetBundle[] = [];
  let sampledTeamCount = 0;
  let processedRows = 0;

  for (const row of matchingRows) {
    const pasteId = extractPokepasteId(row.pokepasteUrl);
    if (!pasteId) {
      processedRows++;
      onProgress?.({
        processedRows,
        totalRows: matchingRows.length,
        sampledTeamCount,
        bundles: mergeRealSetBundles(rawBundles),
      });
      continue;
    }

    try {
      const paste = await fetchPokepaste(pasteId);
      // parseShowdownText normalizes a Mega-Evolved member's species back to
      // its base form the same way Team Builder import does (see
      // normalizeMegaSpeciesOnImport) - reconstruct the Mega-suffixed slug
      // from the held item before comparing, or a Mega `targetKey` (matched
      // against the sheet's own un-parsed, still-Mega-suffixed species list
      // in filterRowsBySpecies above) would never match anything parsed out
      // of the fetched paste text itself.
      const { pokemon } = parseShowdownText(paste.paste);
      const match = pokemon.find((p) => pasteMemberKey(p) === targetKey);
      if (match) {
        sampledTeamCount++;
        rawBundles.push(toRealSetBundle(match));
      }
    } catch (err) {
      console.error(
        `Real-set extraction: failed to fetch/parse pokepaste for row "${row.id}":`,
        err,
      );
    }

    processedRows++;
    onProgress?.({
      processedRows,
      totalRows: matchingRows.length,
      sampledTeamCount,
      bundles: mergeRealSetBundles(rawBundles),
    });
  }

  return {
    species: targetKey,
    sampledTeamCount,
    bundles: mergeRealSetBundles(rawBundles),
    fetchedAt: Date.now(),
  };
}
