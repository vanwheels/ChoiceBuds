/**
 * useInitialSync Hook - First-Launch / Regulation-Delta Bulk Data Sync
 * Drives the LoadingScreen: whenever the legal species roster contains
 * species not yet in GameDataCache.lastSyncedSpeciesNames (see
 * useGameDataPersistence.ts) - which on a fresh install is the entire legal roster of
 * the latest regulation (utils/pokemonRules.ts's LATEST_REGULATION_ID), and
 * after that is only species a future regulation update adds - OR a species
 * that flag claims is already synced but has no real pokeapi-cache.json
 * entry (see unsyncedSpecies below - a confirmed real gap, not theoretical:
 * a 250-species burst against PokeAPI silently dropped ~90% of species-stats
 * writes on one real install while still marking every name synced) -
 * eagerly downloads sprites (normal + shiny), move/ability/learnset data,
 * and PokeAPICache species stats/types for those species, plus every
 * VGC-legal item's sprite, so every later launch is fully offline and
 * instant - even for species/items never actually added to a team. Once
 * nothing is unsynced, this reports done immediately with no network calls
 * at all - the app never auto-revalidates already-synced data (see
 * utils/cacheExpiry.ts), it only ever syncs what's genuinely new (or
 * genuinely still missing).
 *
 * Move/ability de-duplication across species needs no special handling here:
 * getMoveData/getAbilityData (useGameDataMoves.ts/useGameData.ts) check their own cache
 * before fetching, so a move known by 40 species is only ever fetched once.
 * Item metadata (name/category/description/spriteUrl) is fetched by
 * useGameDataItems.ts's background effect (via useGameData), not here - this hook only needs to
 * wait on getItemData per item to know each one's spriteUrl before it can
 * download the actual sprite image bytes.
 *
 * Mega form sprites are also bulk-downloaded here, off the full curated
 * Mega-form slug list (CURATED_MEGA_FORM_SLUGS) rather than the current legal
 * roster - a Mega form lives at its own distinct PokeAPI id (see
 * useMegaSprite.ts), so it's never covered by the species sprite pass above
 * even for a species already synced. Gated on the same "something is
 * unsynced" trigger as the rest of this pass rather than its own tracked
 * flag, so it stays cheap (existing downloads are a local file check, not a
 * re-fetch) - the one known gap is a future regulation adding a Mega Stone to
 * an already-synced species with no other roster change in the same update,
 * which wouldn't re-trigger this pass; not worth a dedicated cache flag for
 * until that actually happens. This pass only warms the on-disk sprite
 * *image* cache, though - it does NOT persist the id/URL lookup itself
 * anywhere durable (that lives in useMegaSprite.ts's plain in-memory `cache`
 * map, wiped on every restart), so a synchronous-only reader like
 * SpeedTiersPage can't rely on this pass alone surviving past the session it
 * ran in. See useMegaSprite.ts's useMegaSpritePrefetch for the fix - its own
 * per-session re-fetch of the same slug list, independent of this pass's
 * once-ever-per-sync gating.
 *
 * Both sprite passes also queue Showdown's animated (+shiny) GIF alongside
 * the static PNG for every unsynced species/Mega form, unconditional on the
 * "Show Animated Sprites" setting's current state - same reasoning as shiny
 * variants already being bulk-cached regardless of the shiny toggle, so
 * flipping the setting on later never needs a network call. See
 * utils/spriteUrl.ts::getAnimatedSpriteUrl and CLAUDE.md's hotlink exception
 * #5.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import type { UseGameDataReturn } from './useGameData';
import type { UseSpeciesRosterReturn } from './useSpeciesRoster';
import type { UseSpriteCacheReturn } from './useSpriteCache';
import type { UseDatabaseReturn } from './useDatabase';
import { validateSpeciesLegality, LATEST_REGULATION_ID } from '../utils/pokemonRules';
import { VGC_ITEMS } from '../config/vgcData';
import { fetchPokemonData, normalizeSpeciesForAPI } from '../services/pokeapi';
import { CURATED_MEGA_FORM_SLUGS } from '../config/megaEvolution';
import { fetchMegaSprite } from './useMegaSprite';
import { getAnimatedSpriteUrl } from '../utils/spriteUrl';
import { runWithConcurrency } from '../utils/concurrency';

const CONCURRENCY = 8;

// Shared with useMegaSprite.ts's useMegaSpritePrefetch - CURATED_MEGA_FORM_SLUGS
// (not a slug list re-derived locally from MEGA_STONE_TO_SPECIES) so both
// passes warm the cache under the exact same keys SpeedTiersPage/calcFormes.ts
// actually look up. A locally re-derived list previously used
// "floette-eternal-mega" (MEGA_STONE_TO_SPECIES's real species key), which
// never matched the "floette-mega" slug getFormeFamily/calcFormes.ts's own
// CURATED_MEGA_FORM_SLUGS substitution actually produces (see
// config/megaEvolution.ts's Floette exception) - so this pass was silently
// pre-downloading a sprite key nothing ever reads.
const MEGA_API_SLUGS = [...CURATED_MEGA_FORM_SLUGS];

export interface SyncProgress {
  label: string;
  current: number;
  total: number;
}

export interface UseInitialSyncReturn {
  isDone: boolean;
  progress: SyncProgress;
}

/** Populates pokeapi-cache.json's species stats/types entry, skipping species already cached from a prior partial sync */
export async function syncSpeciesStats(
  speciesName: string,
  databaseState: UseDatabaseReturn,
): Promise<void> {
  const cacheKey = normalizeSpeciesForAPI(speciesName);
  if (databaseState.getCachedEntry(cacheKey)) return;
  const entry = await fetchPokemonData(speciesName);
  await databaseState.setCacheEntry(cacheKey, entry);
}

export function useInitialSync(
  gameDataState: UseGameDataReturn,
  speciesRosterState: UseSpeciesRosterReturn,
  spriteCacheState: UseSpriteCacheReturn,
  databaseState: UseDatabaseReturn,
): UseInitialSyncReturn {
  const [progress, setProgress] = useState<SyncProgress>({
    label: 'Starting up...',
    current: 0,
    total: 1,
  });
  // A mutex for "a sync is currently running," not a one-shot "has this ever
  // run" latch - a manual cache reset (Settings' "Refresh Game Data") can
  // make unsyncedSpecies non-empty again after this hook already completed
  // a sync earlier in the same session, and that needs to be able to
  // trigger a second real sync pass, not be permanently ignored.
  const isSyncing = useRef(false);

  const {
    isInitialized,
    getUnsyncedSpecies,
    markSpeciesSynced,
    getEnrichedSpeciesOptions,
    getItemData,
  } = gameDataState;
  const { roster, isLoading: isRosterLoading } = speciesRosterState;
  const { downloadSprite } = spriteCacheState;
  const { isInitialized: isDatabaseInitialized, getCachedEntry } = databaseState;

  const legalRoster = useMemo(
    () => roster.filter((entry) => validateSpeciesLegality(entry.name, LATEST_REGULATION_ID)),
    [roster],
  );
  // getUnsyncedSpecies alone trusts lastSyncedSpeciesNames, which a prior
  // pass's silently-skipped per-item failure (runWithConcurrency swallows
  // errors - a real one, e.g. PokeAPI rate-limiting a 250-species burst,
  // already left ~90% of the legal roster's real pokeapi-cache.json entries
  // missing despite every name being marked "synced") can make permanently
  // wrong - the flag never gets re-checked once set, so that species would
  // never be retried again. Unioned here with a real dbEntry-presence check
  // over the legal roster so a species marked synced without ever getting a
  // real cache entry self-heals on the very next launch instead of staying
  // silently broken forever. markSpeciesSynced below still runs
  // unconditionally over whatever this resolves to - harmless now that
  // presence, not the flag, is the real source of truth for whether a
  // species needs re-fetching.
  //
  // The self-heal is attempted at most once per species per session
  // (healAttempted): a species whose stats fetch keeps failing (offline,
  // rate-limited, a bad slug) would otherwise stay "stale" after every pass,
  // and since each pass's own cache writes change getCachedEntry's identity
  // and re-run this memo, the sync effect would re-fire forever - the
  // LoadingScreen looping through its download phases endlessly. The next
  // launch retries it; the flagged (never-synced) path is not gated by this.
  const [healAttempted, setHealAttempted] = useState<ReadonlySet<string>>(() => new Set());
  const unsyncedSpecies = useMemo(() => {
    const flagged = getUnsyncedSpecies(legalRoster);
    const flaggedNames = new Set(flagged.map((entry) => entry.name));
    const staleCached = legalRoster.filter(
      (entry) =>
        !flaggedNames.has(entry.name) &&
        !healAttempted.has(entry.name) &&
        !getCachedEntry(normalizeSpeciesForAPI(entry.name)),
    );
    // Returns `flagged` itself, unmodified, in the common case (nothing to
    // self-heal) - keeps the same reference stability getUnsyncedSpecies'
    // own mocked/real result already had, rather than a fresh array literal
    // on every recompute that would otherwise re-trigger the sync effect
    // below (whose own dependency array includes this value).
    return staleCached.length === 0 ? flagged : [...flagged, ...staleCached];
  }, [legalRoster, getUnsyncedSpecies, getCachedEntry, healAttempted]);

  const ready = isInitialized && isDatabaseInitialized && !isRosterLoading && roster.length > 0;

  // "Nothing new to sync" is a pure function of props/state already
  // available at render time - no effect/setState needed for that path at
  // all, only the genuine sync path below needs one.
  const alreadySynced = ready && unsyncedSpecies.length === 0;
  const [heavySyncDone, setHeavySyncDone] = useState(false);
  const isDone = alreadySynced || heavySyncDone;

  useEffect(() => {
    if (isSyncing.current) return;
    if (!ready || unsyncedSpecies.length === 0) return;

    isSyncing.current = true;

    const spriteUrls = unsyncedSpecies.flatMap((entry) => [
      entry.spriteUrl,
      entry.shinySpriteUrl,
      getAnimatedSpriteUrl(entry.name, 'M', false),
      getAnimatedSpriteUrl(entry.name, 'M', true),
    ]);

    (async () => {
      // A prior sync in this same session may have already set this true -
      // reset it so isDone (and the LoadingScreen gate) correctly reflects
      // this new sync being in progress rather than the previous one's result.
      let completed = 0;
      setHeavySyncDone(false);
      setProgress({ label: 'Downloading Sprites', current: 0, total: spriteUrls.length });
      await runWithConcurrency(
        spriteUrls,
        CONCURRENCY,
        () =>
          setProgress({
            label: 'Downloading Sprites',
            current: ++completed,
            total: spriteUrls.length,
          }),
        (url) => downloadSprite(url),
      );

      completed = 0;
      setProgress({ label: 'Downloading Species Data', current: 0, total: unsyncedSpecies.length });
      await runWithConcurrency(
        unsyncedSpecies,
        CONCURRENCY,
        () =>
          setProgress({
            label: 'Downloading Species Data',
            current: ++completed,
            total: unsyncedSpecies.length,
          }),
        (entry) =>
          Promise.all([
            getEnrichedSpeciesOptions(entry.name, undefined, LATEST_REGULATION_ID),
            syncSpeciesStats(entry.name, databaseState),
          ]),
      );

      completed = 0;
      setProgress({ label: 'Downloading Item Sprites', current: 0, total: VGC_ITEMS.length });
      await runWithConcurrency(
        VGC_ITEMS,
        CONCURRENCY,
        () =>
          setProgress({
            label: 'Downloading Item Sprites',
            current: ++completed,
            total: VGC_ITEMS.length,
          }),
        async (itemName) => {
          const item = await getItemData(itemName);
          if (item?.spriteUrl) await downloadSprite(item.spriteUrl);
        },
      );

      completed = 0;
      setProgress({ label: 'Downloading Mega Sprites', current: 0, total: MEGA_API_SLUGS.length });
      await runWithConcurrency(
        MEGA_API_SLUGS,
        CONCURRENCY,
        () =>
          setProgress({
            label: 'Downloading Mega Sprites',
            current: ++completed,
            total: MEGA_API_SLUGS.length,
          }),
        async (apiSlug) => {
          // A 404 here just means "no Mega sprite yet" (see useMegaSprite.ts) - skipped, not fatal.
          // The animated pair is downloaded unconditionally alongside it, even
          // though Showdown's own roster (unlike PokeAPI's) has no reliable
          // existence check ahead of time - a failed animated download just
          // means PokemonCard's onError fallback does real work later, not a
          // sync failure here (downloadSprite already treats a failed fetch
          // as non-fatal per runWithConcurrency's per-item try/catch).
          const mega = await fetchMegaSprite(apiSlug);
          await Promise.all([
            mega ? downloadSprite(mega.spriteUrl) : null,
            mega ? downloadSprite(mega.shinySpriteUrl) : null,
            downloadSprite(getAnimatedSpriteUrl(apiSlug, 'M', false)),
            downloadSprite(getAnimatedSpriteUrl(apiSlug, 'M', true)),
          ]);
        },
      );

      const syncedNames = unsyncedSpecies.map((entry) => entry.name);
      markSpeciesSynced(syncedNames);
      setHealAttempted((prev) => new Set([...prev, ...syncedNames]));
      isSyncing.current = false;
      setHeavySyncDone(true);
    })();
  }, [
    ready,
    unsyncedSpecies,
    markSpeciesSynced,
    getEnrichedSpeciesOptions,
    getItemData,
    downloadSprite,
    databaseState,
  ]);

  return { isDone, progress };
}
