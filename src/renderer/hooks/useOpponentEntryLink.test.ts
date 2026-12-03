import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useOpponentEntryLink } from './useOpponentEntryLink';
import type { OpponentPokemonEntry } from '../types/pokemon';

type Updater = (entryId: string, updates: Partial<OpponentPokemonEntry>) => void;

interface Props {
  onUpdate: Updater | undefined;
  moves: { name: string }[];
  ability: string;
  item: string;
}

const moves = (...names: string[]) => names.map((name) => ({ name }));

function setup(initial: Partial<Props> = {}) {
  const onUpdate = vi.fn<Updater>();
  const props: Props = {
    onUpdate,
    moves: moves('Fake Out', 'Flare Blitz', '', ''),
    ability: 'Intimidate',
    item: 'Sitrus Berry',
    ...initial,
  };
  const hook = renderHook(
    (p: Props) => useOpponentEntryLink(p.onUpdate, p.moves, p.ability, p.item),
    { initialProps: props },
  );
  const rerender = (next: Partial<Props>) => {
    Object.assign(props, next);
    hook.rerender({ ...props });
  };
  const link = (id: string | null) => act(() => hook.result.current.setLinkedEntryId(id));
  return { hook, onUpdate, rerender, link };
}

describe('useOpponentEntryLink', () => {
  it('reports nothing while unlinked', () => {
    const { onUpdate, rerender } = setup();
    rerender({ ability: 'Blaze' });
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('reports nothing when a link is first established', () => {
    const { onUpdate, link } = setup();
    link('opp-1');
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('reports only the field that changed off the baseline', () => {
    const { onUpdate, rerender, link } = setup();
    link('opp-1');
    rerender({ item: 'Safety Goggles' });
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith('opp-1', { item: 'Safety Goggles' });
  });

  it('reports only the edited move slot, not untouched slots', () => {
    const { onUpdate, rerender, link } = setup();
    link('opp-1');
    rerender({ moves: moves('Parting Shot', 'Flare Blitz', '', '') });
    expect(onUpdate).toHaveBeenCalledWith('opp-1', { moves: ['Parting Shot'] });
  });

  it('does not report a field cleared to empty', () => {
    const { onUpdate, rerender, link } = setup();
    link('opp-1');
    rerender({ ability: '', item: '', moves: moves('', 'Flare Blitz', '', '') });
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('moves the baseline after a report so the same value is not re-sent', () => {
    const { onUpdate, rerender, link } = setup();
    link('opp-1');
    rerender({ moves: moves('Parting Shot', 'Flare Blitz', '', '') });
    rerender({ item: 'Safety Goggles' });
    expect(onUpdate).toHaveBeenCalledTimes(2);
    expect(onUpdate).toHaveBeenLastCalledWith('opp-1', { item: 'Safety Goggles' });
  });

  it('stops reporting after unlinking', () => {
    const { onUpdate, rerender, link } = setup();
    link('opp-1');
    link(null);
    rerender({ ability: 'Blaze' });
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('clears the link when the session updater changes', () => {
    const { hook, rerender, link } = setup();
    link('opp-1');
    const nextSession = vi.fn<Updater>();
    rerender({ onUpdate: nextSession });
    expect(hook.result.current.linkedEntryId).toBeNull();
    rerender({ ability: 'Blaze' });
    expect(nextSession).not.toHaveBeenCalled();
  });
});
