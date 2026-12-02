/**
 * The Gen 9 dex the audit checks slugs against, plus the shared findings collector every
 * per-file check writes into and the report reads from.
 */
import { Generations } from '@smogon/calc';

/** Same normalization convention as services/pokeapiService.ts's normalizeNameForAPI - copied
 *  rather than imported, matching scripts/generateMoveFlags.ts's existing precedent of not
 *  importing renderer code into a standalone Node script. */
export function normalize(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_]+/g, '-');
}

const gen = Generations.get(9);
export const KNOWN_MOVES = new Set(
  Array.from(gen.moves as unknown as Iterable<{ name: string }>).map((m) => normalize(m.name)),
);
export const KNOWN_ABILITIES = new Set(
  Array.from(gen.abilities as unknown as Iterable<{ name: string }>).map((a) => normalize(a.name)),
);

/** A slug in a config table that names no real Gen 9 move/ability. */
export interface RefIntegrityHit {
  file: string;
  table: string;
  slug: string;
  kind: 'move' | 'ability';
  /** The owning key when the slug sits inside a value (species, ability, Mega slug). */
  context?: string;
}

/** A species whose Champions movepool both adds and removes the same move. */
export interface MovepoolContradictionHit {
  species: string;
  move: string;
}

/** Everything the per-file checks found, in check order. */
export interface AuditFindings {
  refHits: RefIntegrityHit[];
  movepoolContradictions: MovepoolContradictionHit[];
}

/** Records every key that doesn't normalize to an entry in `known`. */
export function checkKeysAgainst(
  findings: AuditFindings,
  file: string,
  table: string,
  keys: string[],
  known: Set<string>,
  kind: 'move' | 'ability',
): void {
  for (const key of keys) {
    if (!known.has(normalize(key))) findings.refHits.push({ file, table, slug: key, kind });
  }
}

/** Records every move inside a [owner, moves][] list that isn't a real move, tagged with its owner. */
export function checkMoveListAgainst(
  findings: AuditFindings,
  file: string,
  table: string,
  entries: [string, string[]][],
): void {
  for (const [owner, moves] of entries) {
    for (const move of moves) {
      if (!KNOWN_MOVES.has(normalize(move)))
        findings.refHits.push({ file, table, slug: move, kind: 'move', context: owner });
    }
  }
}
