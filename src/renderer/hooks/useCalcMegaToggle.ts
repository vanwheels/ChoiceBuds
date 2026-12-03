/**
 * useCalcMegaToggle - Calc Panel Mega Toggle With Ability Restore
 * Mega Evolving forces the Mega's own ability; toggling back off restores
 * whatever ability was active right before Mega-ing instead of leaving the
 * forced one stuck. The remembered ability is keyed to the forme family
 * (`formeRoot`) it was captured for, so a stale value can't survive an
 * unrelated species swap made while still Mega'd.
 */

import { useRef } from 'react';
import type { CalcPokemonState } from './useDamageCalc';
import { getMegaAbility } from '../config/megaAbilities';

/**
 * Returns the Mega toggle's select handler: applies `species` (a Mega or its
 * base forme) through `onChange`, setting or restoring the ability.
 */
export function useCalcMegaToggle(
  formeRoot: string,
  currentAbility: string,
  onChange: (updates: Partial<CalcPokemonState>) => void,
): (species: string) => void {
  const preMegaAbilityRef = useRef<{ root: string; ability: string } | null>(null);

  return (species: string) => {
    const megaAbility = getMegaAbility(species.toLowerCase());
    if (megaAbility) {
      if (preMegaAbilityRef.current?.root !== formeRoot) {
        preMegaAbilityRef.current = { root: formeRoot, ability: currentAbility };
      }
      onChange({ species, ability: megaAbility });
      return;
    }
    const revert =
      preMegaAbilityRef.current?.root === formeRoot ? preMegaAbilityRef.current.ability : null;
    preMegaAbilityRef.current = null;
    onChange(revert !== null ? { species, ability: revert } : { species });
  };
}
