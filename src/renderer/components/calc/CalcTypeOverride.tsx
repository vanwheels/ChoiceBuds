/**
 * CalcTypeOverride - A Calc panel's Type row: the Pokémon's current typing
 * as badges, opening a two-slot picker for Soak, Protean/Libero, Color
 * Change and Burn Up. Pick rules live in utils/calcTypeOverride.ts; a
 * species change clears the override in useCalcState, not here. The amber
 * outline flags an override so a stale one can't go unnoticed.
 */

import type { TypeName } from '@smogon/calc/dist/data/interface';
import { useDismissable } from '../../hooks/useDismissable';
import {
  CALC_TYPES,
  TYPELESS,
  formatTyping,
  pickType1,
  pickType2,
  resolveTypeOverride,
  type2Options,
  typeLabel,
} from '../../utils/calcTypeOverride';
import TypeBadge from '../TypeBadge';
import CalcDropdown from './CalcDropdown';

interface CalcTypeOverrideProps {
  /** The species' own typing (useCalcSideStats); null hides the row. */
  speciesTypes: TypeName[] | null;
  typeOverride: TypeName[] | null;
  onChange: (typeOverride: TypeName[] | null) => void;
}

export default function CalcTypeOverride({
  speciesTypes,
  typeOverride,
  onChange,
}: CalcTypeOverrideProps) {
  if (!speciesTypes) return null;
  const current = typeOverride ?? speciesTypes;
  const apply = (picked: TypeName[]) => onChange(resolveTypeOverride(picked, speciesTypes));

  return (
    <div className="flex items-center gap-2">
      <label className="text-[10px] text-zinc-400 uppercase tracking-wide w-9 shrink-0">Type</label>
      <div className="flex-1 min-w-0">
        <CalcDropdown
          label={
            <span
              className={`flex gap-1 rounded-sm ${typeOverride ? 'outline outline-2 outline-amber-400' : ''}`}
              title={typeOverride ? `Changed from ${formatTyping(speciesTypes)}` : undefined}
            >
              {current.map((t) => (
                <TypeBadge key={t} type={typeLabel(t)} />
              ))}
            </span>
          }
        >
          {(close) => (
            <TypePickerPanel
              current={current}
              isOverridden={!!typeOverride}
              onPickType1={(t) => apply(pickType1(current, t))}
              onPickType2={(t) => apply(pickType2(current, t))}
              onReset={() => {
                onChange(null);
                close();
              }}
              onClose={close}
            />
          )}
        </CalcDropdown>
      </div>
    </div>
  );
}

interface TypePickerPanelProps {
  current: TypeName[];
  isOverridden: boolean;
  onPickType1: (type: TypeName) => void;
  onPickType2: (type: TypeName | null) => void;
  onReset: () => void;
  onClose: () => void;
}

// Stays open across picks: a dual-type change takes two clicks.
function TypePickerPanel({
  current,
  isOverridden,
  onPickType1,
  onPickType2,
  onReset,
  onClose,
}: TypePickerPanelProps) {
  const ref = useDismissable<HTMLDivElement>(onClose);
  const [type1, type2 = null] = current;
  const isTypeless = type1 === TYPELESS;

  return (
    <div
      ref={ref}
      className="w-full flex flex-col gap-2 bg-zinc-800 border-2 border-accent-gold rounded-lg p-2"
    >
      <TypeGrid
        heading="Type 1"
        options={[...CALC_TYPES, TYPELESS]}
        selected={type1}
        onPick={onPickType1}
      />
      {isTypeless ? (
        <p className="text-[10px] text-zinc-500">Type 2: none while Typeless</p>
      ) : (
        <TypeGrid
          heading="Type 2"
          options={[null, ...type2Options(type1)]}
          selected={type2}
          onPick={onPickType2}
        />
      )}
      {isOverridden && (
        <button
          type="button"
          onClick={onReset}
          className="text-xs text-zinc-300 hover:text-accent-gold border border-zinc-600 rounded py-0.5"
        >
          Reset to species typing
        </button>
      )}
    </div>
  );
}

interface TypeGridProps<T extends TypeName | null> {
  heading: string;
  options: T[];
  selected: TypeName | null;
  onPick: (type: T) => void;
}

function TypeGrid<T extends TypeName | null>({
  heading,
  options,
  selected,
  onPick,
}: TypeGridProps<T>) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] text-zinc-400 uppercase tracking-wide">{heading}</span>
      <div className="grid grid-cols-3 gap-1">
        {options.map((t) => (
          <button
            key={t ?? 'none'}
            type="button"
            onClick={() => onPick(t)}
            className={`rounded-sm ${t === selected ? 'ring-2 ring-accent-gold' : 'opacity-80 hover:opacity-100'}`}
          >
            <TypeBadge type={t ? typeLabel(t) : 'None'} widthClass="w-full" />
          </button>
        ))}
      </div>
    </div>
  );
}
