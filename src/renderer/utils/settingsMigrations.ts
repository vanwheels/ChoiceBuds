/**
 * settingsMigrations.ts - load-time corrections for settings.json
 *
 * Pure logic, kept out of useSettings.ts so it's testable without React.
 */

import type { RegulationLabel } from '../types/pokemon';
import { isRegulationLabel } from './pokemonRules';

/** The two settings fields that decide which regulation the app pre-selects. */
export interface DefaultRegulationState {
  defaultRegulation: RegulationLabel;
  defaultRegulationLatestSeen: RegulationLabel;
}

/**
 * What a settings file written before `defaultRegulationLatestSeen` existed
 * is assumed to have seen. Every whole-object settings write saved the then
 * default, so those files hold 'Reg M-C' whether or not the user ever
 * picked it. Treating it as the stale default moves them to M-D; the cost
 * is that a deliberate M-C pick made before this field shipped moves too.
 */
const LEGACY_LATEST_SEEN: RegulationLabel = 'Reg M-C';

/**
 * Resolves the saved default regulation against the newest regulation the
 * app knows about. A saved value equal to the latest regulation at the time
 * it was saved means "follow the latest", so it moves forward when a newer
 * one ships; any other value is a deliberate pick and is kept. The returned
 * `defaultRegulationLatestSeen` is always `latest`; the caller persists when
 * either field differs from what was saved.
 */
export function resolveDefaultRegulation(
  saved: Partial<DefaultRegulationState>,
  latest: RegulationLabel,
): DefaultRegulationState {
  const current = saved.defaultRegulation;
  if (!current || !isRegulationLabel(current)) {
    return { defaultRegulation: latest, defaultRegulationLatestSeen: latest };
  }

  const isLegacy = saved.defaultRegulationLatestSeen === undefined;
  const seen = saved.defaultRegulationLatestSeen ?? LEGACY_LATEST_SEEN;

  // Legacy files on M-A carry the pre-M-B hardcoded fallback, not a choice
  // (see useSettings.test.ts). Limited to legacy files so a real M-A pick
  // made from now on survives the next launch.
  const followsLatest = current === seen || (isLegacy && current === 'Reg M-A');

  return {
    defaultRegulation: followsLatest ? latest : current,
    defaultRegulationLatestSeen: latest,
  };
}
