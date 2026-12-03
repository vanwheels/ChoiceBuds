import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useCalcMegaToggle } from './useCalcMegaToggle';
import { getMegaAbility } from '../config/megaAbilities';

const MEGA_ABILITY = getMegaAbility('charizard-mega-y');

describe('useCalcMegaToggle', () => {
  it('fixture sanity: Charizard-Mega-Y has a forced ability', () => {
    expect(MEGA_ABILITY).toBeTruthy();
  });

  it('Mega-ing forces the Mega ability', () => {
    const onChange = vi.fn();
    const { result } = renderHook(() => useCalcMegaToggle('Charizard', 'Solar Power', onChange));
    result.current('Charizard-Mega-Y');
    expect(onChange).toHaveBeenLastCalledWith({
      species: 'Charizard-Mega-Y',
      ability: MEGA_ABILITY,
    });
  });

  it('toggling back off restores the ability active before Mega-ing', () => {
    const onChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ ability }) => useCalcMegaToggle('Charizard', ability, onChange),
      { initialProps: { ability: 'Solar Power' } },
    );
    result.current('Charizard-Mega-Y');
    rerender({ ability: MEGA_ABILITY ?? '' });
    result.current('Charizard');
    expect(onChange).toHaveBeenLastCalledWith({ species: 'Charizard', ability: 'Solar Power' });
  });

  it('does not restore an ability captured for a different forme family', () => {
    const onChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ root, ability }) => useCalcMegaToggle(root, ability, onChange),
      { initialProps: { root: 'Charizard', ability: 'Solar Power' } },
    );
    result.current('Charizard-Mega-Y');
    // An unrelated species swap made while still Mega'd.
    rerender({ root: 'Gengar', ability: 'Cursed Body' });
    result.current('Gengar');
    expect(onChange).toHaveBeenLastCalledWith({ species: 'Gengar' });
  });

  it('a second Mega pick within the same family keeps the original pre-Mega ability', () => {
    const onChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ ability }) => useCalcMegaToggle('Charizard', ability, onChange),
      { initialProps: { ability: 'Solar Power' } },
    );
    result.current('Charizard-Mega-Y');
    rerender({ ability: MEGA_ABILITY ?? '' });
    result.current('Charizard-Mega-X');
    result.current('Charizard');
    expect(onChange).toHaveBeenLastCalledWith({ species: 'Charizard', ability: 'Solar Power' });
  });
});
