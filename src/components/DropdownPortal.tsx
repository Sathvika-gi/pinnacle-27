import { ReactNode, RefObject, useCallback, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';

interface DropdownPortalProps {
  open: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  dropdownRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}

interface FloatingStyle {
  left: number;
  width: number;
  maxHeight: number;
  top?: number;
  bottom?: number;
}

const GAP = 6;
const VIEWPORT_MARGIN = 8;
const PREFERRED_MAX_HEIGHT = 224; // matches max-h-56 (14rem)
const MIN_COMFORT_HEIGHT = 140;

export function DropdownPortal({
  open,
  anchorRef,
  dropdownRef,
  children,
}: DropdownPortalProps) {
  const [style, setStyle] = useState<FloatingStyle | null>(null);

  const updatePosition = useCallback(() => {
    const anchor = anchorRef.current;
    if (!anchor) return;

    const rect = anchor.getBoundingClientRect();
    const vh = window.innerHeight;
    const vw = window.innerWidth;

    const spaceBelow = vh - rect.bottom - GAP - VIEWPORT_MARGIN;
    const spaceAbove = rect.top - GAP - VIEWPORT_MARGIN;
    const openUpward = spaceBelow < MIN_COMFORT_HEIGHT && spaceAbove > spaceBelow;

    const maxWidth = vw - VIEWPORT_MARGIN * 2;
    const width = Math.min(rect.width, maxWidth);
    const left = Math.max(VIEWPORT_MARGIN, Math.min(rect.left, vw - width - VIEWPORT_MARGIN));

    if (openUpward) {
      setStyle({
        left,
        width,
        bottom: vh - rect.top + GAP,
        maxHeight: Math.max(100, Math.min(PREFERRED_MAX_HEIGHT, spaceAbove)),
      });
    } else {
      setStyle({
        left,
        width,
        top: rect.bottom + GAP,
        maxHeight: Math.max(100, Math.min(PREFERRED_MAX_HEIGHT, spaceBelow)),
      });
    }
  }, [anchorRef]);

  useLayoutEffect(() => {
    if (!open) {
      setStyle(null);
      return;
    }

    updatePosition();

    // Capture scroll events from any scrollable ancestor (e.g., modal body)
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && anchorRef.current) {
      observer = new ResizeObserver(updatePosition);
      observer.observe(anchorRef.current);
    }

    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
      observer?.disconnect();
    };
  }, [open, anchorRef, updatePosition]);

  if (!open || !style || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={dropdownRef}
      style={{
        left: `${style.left}px`,
        width: `${style.width}px`,
        maxHeight: `${style.maxHeight}px`,
        ...(style.top !== undefined ? { top: `${style.top}px` } : {}),
        ...(style.bottom !== undefined ? { bottom: `${style.bottom}px` } : {}),
      }}
      onMouseDown={(e) => {
        // Prevent input blur when interacting with the scrollbar or list container
        const tag = (e.target as HTMLElement).tagName;
        if (e.target === e.currentTarget || tag === 'UL') {
          e.preventDefault();
        }
      }}
      className="fixed z-[200] flex flex-col rounded-xl border border-[#2C2C2C] bg-[#161616] shadow-[0_18px_48px_rgba(0,0,0,0.85)] overflow-hidden"
    >
      {children}
    </div>,
    document.body
  );
}
