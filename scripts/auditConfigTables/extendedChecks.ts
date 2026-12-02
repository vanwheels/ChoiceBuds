/**
 * Checks for the remaining move/ability-keyed config tables beyond the curated set. Several don't
 * fit a flat Record<string,X>/string[] shape, so moveBlockingAbilities.ts and megaAbilities.ts get
 * bespoke checks rather than one fully generic walker.
 */
import * as ts from 'typescript';
import {
  findConst,
  newSetStringArray,
  objectEntries,
  objectKeys,
  objectValueEntries,
  parseFile,
  propKey,
  stringArrayLiteral,
} from './astHelpers';
import {
  type AuditFindings,
  checkKeysAgainst,
  KNOWN_ABILITIES,
  KNOWN_MOVES,
  normalize,
} from './findings';

type SlugReader = (expr: ts.Expression) => string[];

/** Flat tables: [file, const name, which dex the slugs belong to, how to read the slugs].
 *  Out of scope and deliberately absent: moveTargeting.ts's TARGET_CATEGORY_MAP (keyed by
 *  PokeAPI's raw `target` slug, not a move) and moveFlags.ts's MOVE_FLAG_LABELS /
 *  VISIBLE_MOVE_FLAGS (an internal enum, not game data). CHAMPIONS_ADDED_FLAGS's values are that
 *  same enum, so only its move keys are checked. */
const FLAT_TABLES: [string, string, 'move' | 'ability', SlugReader][] = [
  ['moveFieldEffects.ts', 'MOVE_FIELD_EFFECTS', 'move', objectKeys],
  ['moveWeatherEffects.ts', 'MOVE_WEATHER_EFFECTS', 'move', objectKeys],
  ['moveTargeting.ts', 'MOVE_TARGET_OVERRIDES', 'move', objectKeys],
  ['typeChangingAbilities.ts', 'TYPE_CHANGING_ABILITIES', 'ability', objectKeys],
  ['typeChangingAbilities.ts', 'VARIABLE_TYPE_MOVES', 'move', newSetStringArray],
  ['protectMoves.ts', 'PROTECT_FAMILY_MOVES', 'move', stringArrayLiteral],
  ['switchOutMoves.ts', 'SWITCH_OUT_MOVES', 'move', stringArrayLiteral],
  ['moveFlags.ts', 'CHAMPIONS_ADDED_FLAGS', 'move', objectKeys],
];

/** Runs the extended-table checks into `findings`. */
export function runExtendedChecks(findings: AuditFindings): void {
  // Checked on its own because MOVE_BLOCKING_ABILITIES spreads these keys in via a computed
  // TYPE_IMMUNITY_BLOCK_RULES object, and objectEntries can't see spread elements - without this
  // they'd go unchecked.
  checkKeysAgainst(
    findings,
    'typeImmunityAbilities.ts',
    'TYPE_IMMUNITY_ABILITIES',
    objectKeys(findConst(parseFile('typeImmunityAbilities.ts'), 'TYPE_IMMUNITY_ABILITIES')),
    KNOWN_ABILITIES,
    'ability',
  );
  checkMoveBlockingAbilities(findings);
  checkMegaAbilities(findings);
  for (const [file, table, kind, read] of FLAT_TABLES) {
    checkKeysAgainst(
      findings,
      file,
      table,
      read(findConst(parseFile(file), table)),
      kind === 'move' ? KNOWN_MOVES : KNOWN_ABILITIES,
      kind,
    );
  }
}

/** BlockRule's 'move-list' variant nests its move array one level down as a `moves` property -
 *  either an inline array literal, or (soundproof only) a reference to SOUND_BASED_MOVES, resolved
 *  against the same parsed list rather than re-parsing it. */
function checkMoveBlockingAbilities(findings: AuditFindings): void {
  const file = 'moveBlockingAbilities.ts';
  const source = parseFile(file);
  const soundBasedMoves = stringArrayLiteral(findConst(source, 'SOUND_BASED_MOVES'));
  checkKeysAgainst(findings, file, 'SOUND_BASED_MOVES', soundBasedMoves, KNOWN_MOVES, 'move');

  const abilityEntries = objectEntries(findConst(source, 'MOVE_BLOCKING_ABILITIES'));
  checkKeysAgainst(
    findings,
    file,
    'MOVE_BLOCKING_ABILITIES',
    abilityEntries.map(([key]) => key),
    KNOWN_ABILITIES,
    'ability',
  );
  for (const [ability, ruleExpr] of abilityEntries) {
    if (!ts.isObjectLiteralExpression(ruleExpr)) continue;
    const movesProp = ruleExpr.properties.find((p) => propKey(p) === 'moves');
    if (!movesProp || !ts.isPropertyAssignment(movesProp)) continue;
    let moves: string[] | undefined;
    if (ts.isArrayLiteralExpression(movesProp.initializer))
      moves = stringArrayLiteral(movesProp.initializer);
    else if (
      ts.isIdentifier(movesProp.initializer) &&
      movesProp.initializer.text === 'SOUND_BASED_MOVES'
    )
      moves = soundBasedMoves;
    if (!moves) continue;
    for (const move of moves) {
      if (!KNOWN_MOVES.has(normalize(move)))
        findings.refHits.push({
          file,
          table: 'MOVE_BLOCKING_ABILITIES',
          slug: move,
          kind: 'move',
          context: ability,
        });
    }
  }
}

/** Keys are Mega slugs (species are out of scope); only the ability-name values are checked. */
function checkMegaAbilities(findings: AuditFindings): void {
  const file = 'megaAbilities.ts';
  const entries = objectValueEntries(findConst(parseFile(file), 'MEGA_ABILITIES'));
  for (const [megaSlug, ability] of entries) {
    if (!KNOWN_ABILITIES.has(normalize(ability)))
      findings.refHits.push({
        file,
        table: 'MEGA_ABILITIES',
        slug: ability,
        kind: 'ability',
        context: megaSlug,
      });
  }
}
