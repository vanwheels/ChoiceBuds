/**
 * useDismissable Hook - Escape Key + Click-Outside Cancel
 * Attaches to a picker/panel's root element: pressing Escape, or clicking
 * anywhere outside the returned ref's DOM node, calls onDismiss. Callers
 * should wire onDismiss to a pure "close/cancel" action (never a commit),
 * so dismissing always leaves the underlying data untouched.
 *
 * Portaled panels (TeamOverflowMenu, MobileFilterPopover) aren't DOM
 * descendants of their trigger, so a click on the trigger would count as
 * "outside" and close the panel on mousedown, only for the trigger's own
 * click to reopen it. `ignoreRefs` names those extra "inside" nodes.
 * See docs/investigations/click-outside-dismiss.md for which popups use it.
 */

import { useEffect, useLayoutEffect, useRef } from 'react';

export interface DismissableOptions {
  /** Listeners attach only while true, so a closed popover costs nothing. Default true. */
  enabled?: boolean;
  /** Extra nodes that count as inside: a mousedown on one never dismisses. */
  ignoreRefs?: ReadonlyArray<React.RefObject<HTMLElement | null>>;
  /**
   * Also dismiss on window resize and on any scroll outside the panel.
   * For fixed-positioned panels whose spot is computed once on open: a
   * stale-positioned panel left floating after the page scrolls is worse
   * than one that closes. Scrolling inside the panel or an ignored node
   * doesn't count, so a panel with its own overflow stays readable.
   */
  dismissOnScroll?: boolean;
}

export function useDismissable<T extends HTMLElement>(
  onDismiss: () => void,
  options: DismissableOptions = {},
): React.RefObject<T | null> {
  const { enabled = true, ignoreRefs, dismissOnScroll = false } = options;
  const ref = useRef<T>(null);
  // Latest-value refs, so callers can pass inline closures and a fresh
  // ignoreRefs array each render without re-subscribing the listeners.
  const onDismissRef = useRef(onDismiss);
  const ignoreRefsRef = useRef(ignoreRefs);
  useLayoutEffect(() => {
    onDismissRef.current = onDismiss;
    ignoreRefsRef.current = ignoreRefs;
  });

  useEffect(() => {
    if (!enabled) return;
    const isInside = (target: EventTarget | null) => {
      if (!(target instanceof Node)) return false;
      if (ref.current?.contains(target)) return true;
      return ignoreRefsRef.current?.some((r) => r.current?.contains(target)) ?? false;
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismissRef.current();
    };
    const handleClickOutside = (e: MouseEvent) => {
      // No attached node yet means nothing is open to dismiss.
      if (ref.current && !isInside(e.target)) onDismissRef.current();
    };
    const handleScroll = (e: Event) => {
      if (!isInside(e.target)) onDismissRef.current();
    };
    const handleResize = () => onDismissRef.current();

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    if (dismissOnScroll) {
      // capture: scroll doesn't bubble, so only a capturing window listener
      // sees a nested scroll container (e.g. TeamsPage's teams list) scroll.
      window.addEventListener('scroll', handleScroll, true);
      window.addEventListener('resize', handleResize);
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [enabled, dismissOnScroll]);

  return ref;
}
