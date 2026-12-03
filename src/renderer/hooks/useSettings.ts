/**
 * useSettings Hook - Persisted User Preferences Manager
 * Mirrors useTeams.ts's load-on-mount / persist-on-write shape for settings.json
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import type {
  AppSettings,
  FavoritePokemon,
  PlayerProfile,
  RegulationLabel,
} from '../types/pokemon';
import { getStorageAdapter } from '../services/storage';
import { getLatestSeason } from '../config/seasons';
import { resolveDefaultRegulation } from '../utils/settingsMigrations';

const DEFAULT_PLAYER_PROFILE: PlayerProfile = {
  playerName: '',
  ageDivision: '',
  trainerNameInGame: '',
  playerId: '',
  dateOfBirth: '',
  supportId: '',
  switchProfileName: '',
  updatedAt: 0, // "never touched" - a real edit from any device (a real Date.now()) always wins the sync merge over this
};

const DEFAULT_FAVORITE_POKEMON: FavoritePokemon = {
  species: '',
  spriteUrl: '',
  shinySpriteUrl: '',
  shiny: false,
  isPublic: false,
  updatedAt: 0, // same "never touched" convention as DEFAULT_PLAYER_PROFILE above
};

const DEFAULT_SETTINGS: AppSettings = {
  schemaVersion: 1,
  defaultRegulation: getLatestSeason().regulation,
  defaultRegulationLatestSeen: getLatestSeason().regulation,
  teamsFilter: 'All',
  syncUsername: null,
  syncToken: null,
  lastSyncedAt: null,
  showAnimatedSprites: false,
  boxSortMode: 'alphabetical',
  boxCustomOrderSeeded: false,
  playerProfile: DEFAULT_PLAYER_PROFILE,
  favoritePokemon: DEFAULT_FAVORITE_POKEMON,
  lastSeenReleaseNotesVersion: null,
  lastModified: Date.now(),
};

export interface UseSettingsReturn {
  settings: AppSettings;
  isLoading: boolean;
  error: string | null;
  setDefaultRegulation: (format: RegulationLabel) => Promise<boolean>;
  updateSettings: (
    partial: Partial<Omit<AppSettings, 'schemaVersion' | 'lastModified'>>,
  ) => Promise<boolean>;
}

/**
 * Custom hook for managing persisted user preferences
 * All state changes flow through this hook - never mixed directly in UI markup
 */
export function useSettings(): UseSettingsReturn {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Mirror of `settings` that both mutators below read as their base
  // instead of the `settings` closure variable, plus a queue serializing
  // every mutation - same useTeams.ts-style ref+queue fix for the
  // lost-update race (see
  // docs/investigations/sibling-hooks-lost-update-audit.md), applied to a
  // single object rather than an array: two calls issued close together
  // (e.g. a sync completing and writing syncUsername/syncToken/lastSyncedAt
  // via updateSettings at the same moment the user flips defaultRegulation)
  // used to both read the same stale `settings` closure, each build their
  // own full-object snapshot, and persist independently, silently
  // discarding whichever call's field changes lost the race. Updated
  // synchronously the instant a mutation computes its result, and only
  // ever read/written by code running inside enqueueMutation below.
  const settingsRef = useRef<AppSettings>(settings);
  const writeQueueRef = useRef<Promise<unknown>>(Promise.resolve());

  const enqueueMutation = useCallback(<T>(job: () => Promise<T>): Promise<T> => {
    const run = writeQueueRef.current.then(job, job);
    writeQueueRef.current = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }, []);

  /**
   * Internal: Persist updated settings to disk
   */
  const persistSettingsToDisk = async (updated: AppSettings): Promise<boolean> => {
    try {
      const success = await getStorageAdapter().write('settings', updated);

      if (!success) {
        throw new Error('Failed to write settings');
      }

      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to save settings';
      setError(errorMessage);
      console.error('Error persisting settings:', err);
      return false;
    }
  };

  /**
   * Load settings from disk on mount. Inlined directly in the effect (rather
   * than a separate outer-scope loader called by reference) to match React's
   * own recognized fetch-in-effect idiom - see
   * docs/investigations/set-state-in-effect-lint-fix.md for why the
   * by-reference shape trips react-hooks/set-state-in-effect even though its
   * behavior here would be identical. Unlike its sibling hooks
   * (useTeams/useSavedPokemon/useBattles/useDatabase), useSettings exposes
   * no refresh*() - this is its only load path, so there's no separate
   * outer-scope copy to keep around.
   */
  useEffect(() => {
    let ignore = false;

    (async () => {
      setIsLoading(true);
      setError(null);

      try {
        const database = await getStorageAdapter().read<AppSettings>('settings');
        if (ignore) return;

        // Spread over DEFAULT_SETTINGS so a settings.json written before a
        // field existed (e.g. sync fields, added after defaultRegulation,
        // or schemaVersion itself) still loads with a valid value instead
        // of undefined - this is AppSettings's migration hook point: a
        // future on-disk shape change branches on merged.schemaVersion here
        // the same way the defaultRegulation fix below already does.
        let merged = database ? { ...DEFAULT_SETTINGS, ...database } : DEFAULT_SETTINGS;

        // Every settings write persists the whole object, so the default
        // regulation of the day sits at rest in every existing file. Move a
        // default that was "the latest" forward to a newly shipped
        // regulation, and write it back so it's fixed at rest.
        if (database) {
          const resolved = resolveDefaultRegulation(database, getLatestSeason().regulation);
          if (
            resolved.defaultRegulation !== database.defaultRegulation ||
            resolved.defaultRegulationLatestSeen !== database.defaultRegulationLatestSeen
          ) {
            merged = { ...merged, ...resolved };
            void persistSettingsToDisk(merged);
          }
        }

        // One-time migration: playerProfile/favoritePokemon are themselves
        // objects, so the shallow spread above only replaces them wholesale
        // when the saved file already has that key - a settings.json
        // written before a nested field existed on one of them (e.g.
        // `updatedAt`, added after PlayerProfile/FavoritePokemon already
        // shipped) keeps the saved object's old shape, silently missing the
        // new field, rather than falling back to DEFAULT_SETTINGS. A missing
        // `updatedAt` serializes as absent (JSON.stringify drops undefined
        // keys) and trips the sync Worker's isOptionalSingleton check, which
        // 400s the *entire* push - reported live 2026-10-17 as "Body must
        // include teams/battles/savedPokemon arrays..." on a payload whose
        // teams/battles/savedPokemon were actually fine. Date.now() (a real
        // bump), not DEFAULT_PLAYER_PROFILE/DEFAULT_FAVORITE_POKEMON's own
        // `updatedAt: 0` "never touched" placeholder - this data is real and
        // currently in use, just missing its edit-timestamp metadata.
        if (database?.playerProfile && typeof database.playerProfile.updatedAt !== 'number') {
          merged = {
            ...merged,
            playerProfile: { ...database.playerProfile, updatedAt: Date.now() },
          };
          void persistSettingsToDisk(merged);
        }
        if (database?.favoritePokemon && typeof database.favoritePokemon.updatedAt !== 'number') {
          merged = {
            ...merged,
            favoritePokemon: { ...database.favoritePokemon, updatedAt: Date.now() },
          };
          void persistSettingsToDisk(merged);
        }

        settingsRef.current = merged;
        setSettings(merged);
      } catch (err) {
        if (ignore) return;
        const errorMessage = err instanceof Error ? err.message : 'Failed to load settings';
        setError(errorMessage);
        console.error('Error loading settings:', err);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    })();

    return () => {
      ignore = true;
    };
  }, []);

  /**
   * Set the default regulation used when importing new teams
   */
  const setDefaultRegulation = useCallback(
    (format: RegulationLabel): Promise<boolean> =>
      enqueueMutation(async () => {
        const updated: AppSettings = {
          ...settingsRef.current,
          defaultRegulation: format,
          lastModified: Date.now(),
        };

        const success = await persistSettingsToDisk(updated);

        if (success) {
          settingsRef.current = updated;
          setSettings(updated);
          setError(null);
        }

        return success;
      }),
    [enqueueMutation],
  );

  /**
   * Generic multi-field update, used by the sync feature to persist
   * syncUsername/syncToken/lastSyncedAt together in one write
   */
  const updateSettings = useCallback(
    (partial: Partial<Omit<AppSettings, 'version' | 'lastModified'>>): Promise<boolean> =>
      enqueueMutation(async () => {
        const updated: AppSettings = {
          ...settingsRef.current,
          ...partial,
          lastModified: Date.now(),
        };

        const success = await persistSettingsToDisk(updated);

        if (success) {
          settingsRef.current = updated;
          setSettings(updated);
          setError(null);
        }

        return success;
      }),
    [enqueueMutation],
  );

  return {
    settings,
    isLoading,
    error,
    setDefaultRegulation,
    updateSettings,
  };
}
