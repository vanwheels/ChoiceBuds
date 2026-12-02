/**
 * TypeScript-AST readers for the config tables the audit scans. The tables are parsed from source
 * rather than imported because most are module-private consts, and exporting them just for
 * tooling would touch every config file.
 */
import * as ts from 'typescript';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const CONFIG_DIR = join(dirname(fileURLToPath(import.meta.url)), '../../src/renderer/config');

/** Parses a file from `src/renderer/config/` by bare file name. */
export function parseFile(fileName: string): ts.SourceFile {
  const text = readFileSync(join(CONFIG_DIR, fileName), 'utf-8');
  return ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true);
}

/** Finds a `const NAME = <initializer>` anywhere in the file, module-private consts included.
 *  Throws when absent so a renamed table fails loudly instead of silently auditing nothing. */
export function findConst(source: ts.SourceFile, name: string): ts.Expression {
  let found: ts.Expression | undefined;
  const visit = (node: ts.Node): void => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === name &&
      node.initializer
    ) {
      found = node.initializer;
    }
    node.forEachChild(visit);
  };
  source.forEachChild(visit);
  if (!found) throw new Error(`const ${name} not found in ${source.fileName}`);
  return found;
}

/** A property's key when it's a string literal or identifier; undefined for computed keys. */
export function propKey(prop: ts.ObjectLiteralElementLike): string | undefined {
  if (!ts.isPropertyAssignment(prop) && !ts.isShorthandPropertyAssignment(prop)) return undefined;
  if (ts.isStringLiteral(prop.name)) return prop.name.text;
  if (ts.isIdentifier(prop.name)) return prop.name.text;
  return undefined;
}

/** Keys of an object literal. Spread elements are invisible here (see typeImmunityAbilities.ts's
 *  check for the one table this matters to). */
export function objectKeys(expr: ts.Expression): string[] {
  if (!ts.isObjectLiteralExpression(expr)) throw new Error('expected an object literal');
  return expr.properties.map(propKey).filter((k): k is string => k !== undefined);
}

/** String-literal elements of an array literal; non-string elements are skipped. */
export function stringArrayLiteral(expr: ts.Expression): string[] {
  if (!ts.isArrayLiteralExpression(expr)) throw new Error('expected an array literal');
  return expr.elements.filter(ts.isStringLiteral).map((e) => e.text);
}

/** Record<string, string[]> -> [key, values][], keeping only entries whose value is itself an
 *  array literal of string literals (skips anything shaped differently). */
export function objectEntriesOfStringArrays(expr: ts.Expression): [string, string[]][] {
  if (!ts.isObjectLiteralExpression(expr)) throw new Error('expected an object literal');
  const entries: [string, string[]][] = [];
  for (const prop of expr.properties) {
    if (!ts.isPropertyAssignment(prop)) continue;
    const key = propKey(prop);
    if (key === undefined || !ts.isArrayLiteralExpression(prop.initializer)) continue;
    entries.push([key, stringArrayLiteral(prop.initializer)]);
  }
  return entries;
}

/** Record<string, X> -> [key, valueExpr][], keeping every property assignment regardless of what
 *  shape the value itself is - callers narrow the value expression further. */
export function objectEntries(expr: ts.Expression): [string, ts.Expression][] {
  if (!ts.isObjectLiteralExpression(expr)) throw new Error('expected an object literal');
  const entries: [string, ts.Expression][] = [];
  for (const prop of expr.properties) {
    if (!ts.isPropertyAssignment(prop)) continue;
    const key = propKey(prop);
    if (key !== undefined) entries.push([key, prop.initializer]);
  }
  return entries;
}

/** Record<string, string> -> [key, value][], skipping any property whose value isn't itself a
 *  string literal (e.g. megaAbilities.ts's MEGA_ABILITIES, whose keys are out of scope but whose
 *  string values are ability names worth checking). */
export function objectValueEntries(expr: ts.Expression): [string, string][] {
  return objectEntries(expr)
    .filter((entry): entry is [string, ts.StringLiteral] => ts.isStringLiteral(entry[1]))
    .map(([key, value]) => [key, value.text]);
}

/** `new Set([...])` of string literals - not every move list in this codebase is a plain array
 *  literal (e.g. typeChangingAbilities.ts's VARIABLE_TYPE_MOVES). */
export function newSetStringArray(expr: ts.Expression): string[] {
  if (
    !ts.isNewExpression(expr) ||
    !ts.isIdentifier(expr.expression) ||
    expr.expression.text !== 'Set'
  ) {
    throw new Error('expected a `new Set([...])` expression');
  }
  const arg = expr.arguments?.[0];
  if (!arg || !ts.isArrayLiteralExpression(arg))
    throw new Error('expected Set(...) to be called with an array literal');
  return stringArrayLiteral(arg);
}
