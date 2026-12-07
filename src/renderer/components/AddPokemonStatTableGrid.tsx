/**
 * AddPokemonStatTableGrid.tsx - The sortable stat table inside
 * AddPokemonStatTable.tsx's modal.
 *
 * Presentational only: rows, sort state and the sort-click handler come from
 * hooks/useAddPokemonTableRows.ts. Column headers sort the whole table
 * (Showdown Random Battle Dex-style, math in utils/statTable.ts). Types/
 * Abilities sit between Species and the stat columns and aren't sortable
 * (no numeric key to sort by).
 */

import type { StatTableRow } from '../hooks/useAddPokemonTableRows';
import type { StatTableSort, StatTableSortKey } from '../utils/statTable';
import { getStatLabelColor } from '../config/pokemonTheme';
import TypeBadge from './TypeBadge';

const STAT_COLUMNS: Array<{ key: StatTableSortKey; label: string }> = [
  { key: 'hp', label: 'HP' },
  { key: 'attack', label: 'Atk' },
  { key: 'defense', label: 'Def' },
  { key: 'specialAttack', label: 'SpA' },
  { key: 'specialDefense', label: 'SpD' },
  { key: 'speed', label: 'Spe' },
  { key: 'bst', label: 'BST' },
];

interface AddPokemonStatTableGridProps {
  rows: StatTableRow[];
  sort: StatTableSort | null;
  onSortClick: (key: StatTableSortKey) => void;
  resolveSprite: (remoteUrl: string) => string;
}

export default function AddPokemonStatTableGrid({
  rows,
  sort,
  onSortClick,
  resolveSprite,
}: AddPokemonStatTableGridProps) {
  return (
    <div className="flex-1 min-h-0 overflow-auto border border-zinc-700/60 rounded-lg">
      <table className="w-full text-xs border-collapse">
        <thead>
          <tr className="bg-zinc-900 sticky top-0 z-10">
            <th className="py-2 px-2 text-left text-zinc-400 font-semibold border-b border-zinc-700/60">
              Species
            </th>
            <th className="py-2 px-2 text-left text-zinc-400 font-semibold border-b border-zinc-700/60">
              Types
            </th>
            <th className="py-2 px-2 text-left text-zinc-400 font-semibold border-b border-zinc-700/60">
              Abilities
            </th>
            {STAT_COLUMNS.map((col) => (
              <th
                key={col.key}
                onClick={() => onSortClick(col.key)}
                title={`Sort by ${col.label}`}
                className={`py-2 px-2 text-right font-semibold border-b border-zinc-700/60 cursor-pointer select-none hover:text-zinc-100 transition-colors ${
                  sort?.key === col.key ? 'text-accent-gold' : getStatLabelColor(col.label)
                }`}
              >
                {col.label}
                {sort?.key === col.key ? (sort.direction === 'desc' ? ' ▼' : ' ▲') : ''}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={STAT_COLUMNS.length + 3} className="py-6 text-center text-zinc-400">
                No legal species found
              </td>
            </tr>
          ) : (
            rows.map((row, i) => (
              <tr
                key={row.key}
                onClick={row.onClick}
                className={`cursor-pointer hover:bg-zinc-700/60 transition-colors ${i % 2 === 1 ? 'bg-zinc-900/30' : ''}`}
              >
                <td className="py-1.5 px-2 flex items-center gap-2">
                  <img
                    src={resolveSprite(row.spriteUrl)}
                    alt={row.displayName}
                    loading="lazy"
                    className="w-7 h-7 object-contain [image-rendering:pixelated] shrink-0"
                  />
                  <span className="text-white truncate">{row.displayName}</span>
                </td>
                <td className="py-1.5 px-2">
                  <div className="flex items-center gap-1">
                    {row.types.length > 0 ? (
                      row.types.map((type) => <TypeBadge key={type} type={type} />)
                    ) : (
                      <span className="text-zinc-500">—</span>
                    )}
                  </div>
                </td>
                <td className="py-1.5 px-2 text-zinc-200 whitespace-nowrap">
                  {row.abilities.length > 0 ? row.abilities.join(' / ') : '—'}
                </td>
                {STAT_COLUMNS.map((col) => (
                  <td key={col.key} className="py-1.5 px-2 text-right text-zinc-200 tabular-nums">
                    {row[col.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
