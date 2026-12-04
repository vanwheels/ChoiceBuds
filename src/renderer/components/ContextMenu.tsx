/**
 * ContextMenu.tsx - Generic Right-Click Context Menu
 * Card Action Button Placement Leg 1 (see TODO.md): first context-menu
 * component in the codebase - PokemonCard.tsx's right-click "Export" entry
 * is the first consumer, extracted as a small reusable shell (position +
 * items) rather than one-off inline JSX, in case a future call site needs
 * the same "custom-positioned at click, outside-click/Escape dismiss"
 * behavior for its own item set. Positioned at literal click coordinates
 * (not off a trigger element's own rect, unlike TeamOverflowMenu.tsx's
 * dropdown) and clamped to stay inside the viewport since a right-click can
 * land anywhere, including near an edge. Portaled to document.body for the
 * same reason TeamOverflowMenu.tsx's dropdown is - a fixed-positioned
 * descendant of a scrolling container gets clipped by it.
 *
 * z-[80]: above Modal.tsx's z-[70] overlay, since a right-click inside a
 * Modal's content (e.g. BoxCard.tsx's expanded-entry popup) must still open
 * on top of that modal, not behind its own backdrop.
 */

import { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';
import { useDismissable } from '../hooks/useDismissable';

export interface ContextMenuItem {
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  danger?: boolean;
}

interface ContextMenuProps {
  x: number;
  y: number;
  items: ContextMenuItem[];
  onClose: () => void;
}

export default function ContextMenu({ x, y, items, onClose }: ContextMenuProps) {
  // dismissOnScroll: the menu is fixed at the click point, so a scroll would
  // leave it floating over the wrong card.
  const menuRef = useDismissable<HTMLDivElement>(onClose, { dismissOnScroll: true });
  const [pos, setPos] = useState({ top: y, left: x });

  // Clamped against the menu's own real rendered size (not an estimated
  // width) since item label length varies - runs before paint so the menu
  // never flashes at an off-screen spot first.
  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const left = Math.max(8, Math.min(x, window.innerWidth - rect.width - 8));
    const top = Math.max(8, Math.min(y, window.innerHeight - rect.height - 8));
    setPos({ top, left });
  }, [x, y, menuRef]);

  return createPortal(
    <div
      ref={menuRef}
      className="fixed z-[80] min-w-[160px] rounded-lg border border-zinc-800 bg-zinc-900 shadow-2xl p-1.5"
      style={{ top: pos.top, left: pos.left }}
    >
      {items.map((item) => (
        <button
          key={item.label}
          onClick={() => {
            item.onClick();
            onClose();
          }}
          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] transition-colors cursor-pointer ${
            item.danger ? 'text-red-400 hover:bg-red-500/10' : 'text-zinc-300 hover:bg-zinc-800'
          }`}
        >
          {item.icon && (
            <span className={`shrink-0 flex ${item.danger ? 'text-red-400' : 'text-zinc-500'}`}>
              {item.icon}
            </span>
          )}
          <span>{item.label}</span>
        </button>
      ))}
    </div>,
    document.body,
  );
}
