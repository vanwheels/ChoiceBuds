/**
 * Config-Table Referential-Integrity Audit
 * A purely local (no network), one-shot structural scan of this repo's hand-curated config
 * tables, console-report only, run manually - not wired into build/CI. Modeled on GW2 Squaded's
 * scripts/audit-data-completeness.ts.
 *
 * SCOPE: GW2's script could cross-reference against the GW2 API's own structured secondary-effect
 * data to spot *missing* coverage. @smogon/calc - the only offline movedex this repo bundles (see
 * scripts/generateMoveFlags.ts) - exposes only id/name/flags/category/type/basePower per move at
 * runtime, with no boosts/secondary-effect data, so that "what's missing" check isn't buildable
 * here without a network fetch this script deliberately avoids. What IS checkable locally:
 * referential integrity - does every move/ability slug hand-typed into these tables name a real
 * Gen 9 move/ability? A stale entry (upstream rename, typo, copy-paste slip) would otherwise
 * silently no-op forever, since every lookup in these tables is a plain `?? null` fallback.
 *
 * Coverage is split by table group:
 *   - auditConfigTables/curatedChecks.ts: the 4 curated effect tables CLAUDE.md names by rule,
 *     the Champions move/ability overrides, and the Champions movepool-change files.
 *   - auditConfigTables/extendedChecks.ts: the remaining move/ability-keyed tables, with notes on
 *     which sub-tables are deliberately out of scope.
 *
 * Two gap shapes:
 *   1. Referential integrity - a table key (or a move/ability slug inside a value) that doesn't
 *      normalize to any real Gen 9 move/ability name.
 *   2. Movepool self-contradiction - a species listed in BOTH CHAMPIONS_MOVEPOOL_ADDITIONS and
 *      CHAMPIONS_MOVEPOOL_REMOVALS with the SAME move in both lists.
 *
 * Will NOT catch: a move/ability that's real but doesn't belong in a given table (needs game
 * knowledge, not structure), a table's coverage being incomplete (see above), or a species-keyed/
 * item-keyed table's own key validity (species and items are out of scope).
 *
 * Run via: npx tsx scripts/auditConfigTables.ts
 */
import { runCuratedChecks } from './auditConfigTables/curatedChecks';
import { runExtendedChecks } from './auditConfigTables/extendedChecks';
import type { AuditFindings } from './auditConfigTables/findings';

const findings: AuditFindings = { refHits: [], movepoolContradictions: [] };
runCuratedChecks(findings);
runExtendedChecks(findings);
const { refHits, movepoolContradictions } = findings;

console.log('=== Config-table referential-integrity audit ===\n');

console.log(`Unrecognized move/ability slugs: ${refHits.length}`);
for (const hit of refHits) {
  const where = hit.context ? ` (under "${hit.context}")` : '';
  console.log(
    `  - ${hit.file}::${hit.table} — "${hit.slug}"${where} — no matching ${hit.kind} in the Gen 9 dex`,
  );
}

console.log(`\nMovepool add/remove contradictions: ${movepoolContradictions.length}`);
for (const hit of movepoolContradictions) {
  console.log(
    `  - championsSpeciesMovepoolChanges.ts — "${hit.species}" both adds and removes "${hit.move}"`,
  );
}

console.log(
  `\nTotals: refIntegrity=${refHits.length}, movepoolContradictions=${movepoolContradictions.length}`,
);
