import React, { useCallback, useEffect, useRef, useState } from 'react';

export interface FloatingPos {
  x: number;
  y: number;
}

export const RESET_FAB_POSITIONS_EVENT = 'alhamdulillah:reset-fab-positions';

const DRAG_THRESHOLD_PX = 8;

interface UseDraggableOptions {
  storageId: string;
  side: 'left' | 'right';
  raised?: boolean;
  locked?: boolean;
  buttonWidth?: number;
  buttonHeight?: number;
}

function getStorageKey(storageId: string): string {
  return `alhamdulillah_fab_pos_${storageId}_v1`;
}

function clampPosition(
  pos: FloatingPos,
  width: number,
  height: number
): FloatingPos {
  if (typeof window === 'undefined') return pos;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isMobile = vw < 768;
  const minX = 8;
  const maxX = Math.max(minX, vw - width - 8);
  const minY = 64; // keep clear of top bar
  const bottomSafe = isMobile ? 80 : 14;
  const maxY = Math.max(minY, vh - height - bottomSafe);
  return {
    x: Math.round(Math.max(minX, Math.min(maxX, pos.x))),
    y: Math.round(Math.max(minY, Math.min(maxY, pos.y))),
  };
}

function getDefaultPosition(
  side: 'left' | 'right',
  raised: boolean,
  width: number,
  height: number
): FloatingPos {
  if (typeof window === 'undefined') return { x: 16, y: 500 };
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isMobile = vw < 768;
  const sideMargin = isMobile ? 16 : 24;
  const bottomOffset = raised
    ? isMobile
      ? 162
      : 96
    : isMobile
    ? 82
    : 24;

  const rawX = side === 'right' ? vw - width - sideMargin : sideMargin;
  const rawY = vh - height - bottomOffset;
  return clampPosition({ x: rawX, y: rawY }, width, height);
}

function loadSavedPosition(storageId: string): FloatingPos | null {
  try {
    const raw = localStorage.getItem(getStorageKey(storageId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FloatingPos>;
    if (
      typeof parsed.x === 'number' &&
      Number.isFinite(parsed.x) &&
      typeof parsed.y === 'number' &&
      Number.isFinite(parsed.y)
    ) {
      return { x: parsed.x, y: parsed.y };
    }
  } catch {
    // ignore
  }
  return null;
}

function savePosition(storageId: string, pos: FloatingPos): void {
  try {
    localStorage.setItem(getStorageKey(storageId), JSON.stringify(pos));
  } catch {
    // ignore
  }
}

export function resetAllFloatingButtonPositions(): void {
  try {
    window.dispatchEvent(new CustomEvent(RESET_FAB_POSITIONS_EVENT));
  } catch {
    // ignore
  }
}

export function useDraggableFloatingButton({
  storageId,
  side,
  raised = false,
  locked = false,
  buttonWidth = 140,
  buttonHeight = 54,
}: UseDraggableOptions) {
  const [hasCustomPos, setHasCustomPos] = useState<boolean>(() => Boolean(loadSavedPosition(storageId)));
  const [pos, setPos] = useState<FloatingPos>(() => {
    const saved = loadSavedPosition(storageId);
    if (saved) return clampPosition(saved, buttonWidth, buttonHeight);
    return getDefaultPosition(side, raised, buttonWidth, buttonHeight);
  });
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startPosX: number;
    startPosY: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  // Re-clamp on resize or orientation change
  useEffect(() => {
    const syncBounds = () => {
      const w = btnRef.current?.offsetWidth || buttonWidth;
      const h = btnRef.current?.offsetHeight || buttonHeight;
      setPos((prev) => {
        if (!hasCustomPos) {
          return getDefaultPosition(side, raised, w, h);
        }
        return clampPosition(prev, w, h);
      });
    };
    syncBounds();
    window.addEventListener('resize', syncBounds);
    window.addEventListener('orientationchange', syncBounds);
    return () => {
      window.removeEventListener('resize', syncBounds);
      window.removeEventListener('orientationchange', syncBounds);
    };
  }, [hasCustomPos, side, raised, buttonWidth, buttonHeight]);

  // Listen for reset event
  useEffect(() => {
    const onReset = () => {
      try {
        localStorage.removeItem(getStorageKey(storageId));
      } catch {
        // ignore
      }
      setHasCustomPos(false);
      const w = btnRef.current?.offsetWidth || buttonWidth;
      const h = btnRef.current?.offsetHeight || buttonHeight;
      setPos(getDefaultPosition(side, raised, w, h));
    };
    window.addEventListener(RESET_FAB_POSITIONS_EVENT, onReset);
    return () => window.removeEventListener(RESET_FAB_POSITIONS_EVENT, onReset);
  }, [storageId, side, raised, buttonWidth, buttonHeight]);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (locked) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      dragRef.current = {
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPosX: pos.x,
        startPosY: pos.y,
        moved: false,
      };
      suppressClickRef.current = false;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    },
    [locked, pos.x, pos.y]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;

      const dx = e.clientX - drag.startClientX;
      const dy = e.clientY - drag.startClientY;

      if (!drag.moved && Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX) {
        drag.moved = true;
        setIsDragging(true);
      }

      if (drag.moved) {
        const w = btnRef.current?.offsetWidth || buttonWidth;
        const h = btnRef.current?.offsetHeight || buttonHeight;
        const clamped = clampPosition(
          { x: drag.startPosX + dx, y: drag.startPosY + dy },
          w,
          h
        );
        setPos(clamped);
      }
    },
    [buttonWidth, buttonHeight]
  );

  const finishDrag = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;

      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }

      if (drag.moved) {
        suppressClickRef.current = true;
        const w = btnRef.current?.offsetWidth || buttonWidth;
        const h = btnRef.current?.offsetHeight || buttonHeight;
        const dx = e.clientX - drag.startClientX;
        const dy = e.clientY - drag.startClientY;
        const finalPos = clampPosition(
          { x: drag.startPosX + dx, y: drag.startPosY + dy },
          w,
          h
        );
        setPos(finalPos);
        setHasCustomPos(true);
        savePosition(storageId, finalPos);
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 120);
      }

      dragRef.current = null;
      setIsDragging(false);
    },
    [buttonWidth, buttonHeight, storageId]
  );

  const handleGuardedClick = useCallback(
    (onOpen: () => void) => (e: React.MouseEvent<HTMLButtonElement>) => {
      if (suppressClickRef.current) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      onOpen();
    },
    []
  );

  const style: React.CSSProperties = {
    position: 'fixed',
    left: `${pos.x}px`,
    top: `${pos.y}px`,
    right: 'auto',
    bottom: 'auto',
    touchAction: locked ? 'auto' : 'none',
    cursor: locked ? 'pointer' : isDragging ? 'grabbing' : 'grab',
    transition: isDragging ? 'none' : 'transform 150ms ease, box-shadow 150ms ease',
  };

  return {
    btnRef,
    style,
    isDragging,
    hasCustomPos,
    bindDrag: {
      onPointerDown,
      onPointerMove,
      onPointerUp: finishDrag,
      onPointerCancel: finishDrag,
    },
    wrapClick: handleGuardedClick,
  };
}
