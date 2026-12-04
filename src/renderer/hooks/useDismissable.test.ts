import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useDismissable } from './useDismissable';

function fireEscape() {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
}

function fireMouseDown(target: EventTarget) {
  target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
}

describe('useDismissable', () => {
  it('calls onDismiss on an Escape keydown', () => {
    const onDismiss = vi.fn();
    renderHook(() => useDismissable(onDismiss));
    act(() => fireEscape());
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('ignores keys other than Escape', () => {
    const onDismiss = vi.fn();
    renderHook(() => useDismissable(onDismiss));
    act(() =>
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })),
    );
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('calls onDismiss when clicking outside the attached element', () => {
    const onDismiss = vi.fn();
    const { result } = renderHook(() => useDismissable<HTMLDivElement>(onDismiss));
    const inside = document.createElement('div');
    document.body.appendChild(inside);
    result.current.current = inside;

    const outside = document.createElement('div');
    document.body.appendChild(outside);
    act(() => fireMouseDown(outside));

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('does not call onDismiss when clicking inside the attached element', () => {
    const onDismiss = vi.fn();
    const { result } = renderHook(() => useDismissable<HTMLDivElement>(onDismiss));
    const inside = document.createElement('div');
    document.body.appendChild(inside);
    result.current.current = inside;

    act(() => fireMouseDown(inside));

    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('does not call onDismiss for a click before the ref is attached to anything', () => {
    const onDismiss = vi.fn();
    renderHook(() => useDismissable<HTMLDivElement>(onDismiss));
    const outside = document.createElement('div');
    document.body.appendChild(outside);
    act(() => fireMouseDown(outside));
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('removes its listeners on unmount', () => {
    const onDismiss = vi.fn();
    const { unmount } = renderHook(() => useDismissable(onDismiss));
    unmount();
    act(() => fireEscape());
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('treats a mousedown on an ignoreRefs node as inside', () => {
    const onDismiss = vi.fn();
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    const triggerRef = { current: trigger };
    const { result } = renderHook(() =>
      useDismissable<HTMLDivElement>(onDismiss, { ignoreRefs: [triggerRef] }),
    );
    const panel = document.createElement('div');
    document.body.appendChild(panel);
    result.current.current = panel;

    act(() => fireMouseDown(trigger));
    expect(onDismiss).not.toHaveBeenCalled();

    const outside = document.createElement('div');
    document.body.appendChild(outside);
    act(() => fireMouseDown(outside));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('attaches no listeners while enabled is false, and attaches once it flips true', () => {
    const onDismiss = vi.fn();
    const { result, rerender } = renderHook(
      ({ enabled }) => useDismissable<HTMLDivElement>(onDismiss, { enabled }),
      { initialProps: { enabled: false } },
    );
    const panel = document.createElement('div');
    document.body.appendChild(panel);
    result.current.current = panel;
    const outside = document.createElement('div');
    document.body.appendChild(outside);

    act(() => fireEscape());
    act(() => fireMouseDown(outside));
    expect(onDismiss).not.toHaveBeenCalled();

    rerender({ enabled: true });
    act(() => fireMouseDown(outside));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('ignores scroll and resize unless dismissOnScroll is set', () => {
    const onDismiss = vi.fn();
    renderHook(() => useDismissable(onDismiss));
    act(() => {
      document.body.dispatchEvent(new Event('scroll'));
      window.dispatchEvent(new Event('resize'));
    });
    expect(onDismiss).not.toHaveBeenCalled();
  });

  describe('with dismissOnScroll', () => {
    function setup() {
      const onDismiss = vi.fn();
      const { result } = renderHook(() =>
        useDismissable<HTMLDivElement>(onDismiss, { dismissOnScroll: true }),
      );
      const panel = document.createElement('div');
      const panelChild = document.createElement('div');
      panel.appendChild(panelChild);
      document.body.appendChild(panel);
      result.current.current = panel;
      return { onDismiss, panelChild };
    }

    it('dismisses on a scroll in an outside nested container (non-bubbling scroll)', () => {
      const { onDismiss } = setup();
      const list = document.createElement('div');
      document.body.appendChild(list);
      act(() => list.dispatchEvent(new Event('scroll')));
      expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('does not dismiss on a scroll inside the panel', () => {
      const { onDismiss, panelChild } = setup();
      act(() => panelChild.dispatchEvent(new Event('scroll')));
      expect(onDismiss).not.toHaveBeenCalled();
    });

    it('dismisses on window resize', () => {
      const { onDismiss } = setup();
      act(() => window.dispatchEvent(new Event('resize')));
      expect(onDismiss).toHaveBeenCalledTimes(1);
    });
  });

  it('re-subscribes to the latest onDismiss when its identity changes', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(({ cb }) => useDismissable(cb), {
      initialProps: { cb: first },
    });
    rerender({ cb: second });
    act(() => fireEscape());
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});
