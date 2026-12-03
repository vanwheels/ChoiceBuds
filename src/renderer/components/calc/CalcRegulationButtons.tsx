/**
 * CalcRegulationButtons.tsx - Calc's regulation switcher
 *
 * Portalled into the host's header row (CalcPopup's, beside the close X)
 * because the regulation state lives in CalcPage's useDamageCalc, not in the
 * host. Renders nothing until that header element has mounted.
 */

import { createPortal } from 'react-dom';
import { ALL_REGULATION_IDS } from '../../hooks/useDamageCalc';
import { getRegulationLabel } from '../../utils/pokemonRules';
import type { RegulationId } from '../../utils/pokemonRules';

interface CalcRegulationButtonsProps {
  slot?: HTMLElement | null;
  regulationId: RegulationId;
  onSelect: (id: RegulationId) => void;
}

export default function CalcRegulationButtons({
  slot,
  regulationId,
  onSelect,
}: CalcRegulationButtonsProps) {
  if (!slot) return null;
  return createPortal(
    <div className="flex gap-2">
      {ALL_REGULATION_IDS.map((id) => (
        <button
          key={id}
          onClick={() => onSelect(id)}
          className={`px-3 py-1 text-xs font-bold uppercase tracking-wide rounded transition-colors cursor-pointer ${
            regulationId === id
              ? 'bg-accent-gold text-zinc-900'
              : 'bg-zinc-700 text-zinc-400 hover:bg-zinc-600'
          }`}
        >
          {getRegulationLabel(id)}
        </button>
      ))}
    </div>,
    slot,
  );
}
