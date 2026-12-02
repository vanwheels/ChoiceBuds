/**
 * Checks for the four curated effect tables CLAUDE.md names by rule, plus the Champions override
 * and movepool-change files.
 */
import {
  findConst,
  objectEntriesOfStringArrays,
  objectKeys,
  parseFile,
  stringArrayLiteral,
} from './astHelpers';
import {
  type AuditFindings,
  checkKeysAgainst,
  checkMoveListAgainst,
  KNOWN_ABILITIES,
  KNOWN_MOVES,
  normalize,
} from './findings';

/** Flat-keyed tables: [file, const name, which dex the keys belong to]. */
const KEYED_TABLES: [string, string, 'move' | 'ability'][] = [
  ['moveStatEffects.ts', 'MOVE_STAT_EFFECTS', 'move'],
  ['onSwitchInAbilities.ts', 'SWITCH_IN_ABILITY_EFFECTS', 'ability'],
  ['reactiveAbilities.ts', 'REACTIVE_ON_STAT_LOWERED', 'ability'],
  ['hitReactiveAbilities.ts', 'HIT_REACTIVE_ABILITIES', 'ability'],
  ['championsMoveOverrides.ts', 'CHAMPIONS_MOVE_OVERRIDES', 'move'],
  ['championsMoveOverrides.ts', 'CHAMPIONS_PP_EXCEPTIONS', 'move'],
  ['championsAbilityOverrides.ts', 'CHAMPIONS_ABILITY_OVERRIDES', 'ability'],
];

/** Runs the curated-table and Champions-override checks into `findings`. */
export function runCuratedChecks(findings: AuditFindings): void {
  for (const [file, table, kind] of KEYED_TABLES) {
    checkKeysAgainst(
      findings,
      file,
      table,
      objectKeys(findConst(parseFile(file), table)),
      kind === 'move' ? KNOWN_MOVES : KNOWN_ABILITIES,
      kind,
    );
  }
  checkMovepoolChanges(findings);
}

function checkMovepoolChanges(findings: AuditFindings): void {
  const file = 'championsSpeciesMovepoolChanges.ts';
  const source = parseFile(file);
  const additions = objectEntriesOfStringArrays(findConst(source, 'CHAMPIONS_MOVEPOOL_ADDITIONS'));
  const removals = objectEntriesOfStringArrays(findConst(source, 'CHAMPIONS_MOVEPOOL_REMOVALS'));
  checkMoveListAgainst(findings, file, 'CHAMPIONS_MOVEPOOL_ADDITIONS', additions);
  checkMoveListAgainst(findings, file, 'CHAMPIONS_MOVEPOOL_REMOVALS', removals);

  const globalFile = 'championsGloballyRemovedMoves.ts';
  checkKeysAgainst(
    findings,
    globalFile,
    'GLOBALLY_REMOVED_MOVES',
    stringArrayLiteral(findConst(parseFile(globalFile), 'GLOBALLY_REMOVED_MOVES')),
    KNOWN_MOVES,
    'move',
  );

  const removalsBySpecies = new Map(
    removals.map(([species, moves]) => [species, new Set(moves.map(normalize))]),
  );
  for (const [species, addedMoves] of additions) {
    const removedMoves = removalsBySpecies.get(species);
    if (!removedMoves) continue;
    for (const move of addedMoves) {
      if (removedMoves.has(normalize(move)))
        findings.movepoolContradictions.push({ species, move });
    }
  }
}
