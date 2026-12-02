import { useCallback, useEffect, useRef, useState } from 'react';

interface Point {
  x: number;
  y: number;
}

function sign(p1: Point, p2: Point, p3: Point): number {
  return (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);
}

function isPointInTriangle(pt: Point, v1: Point, v2: Point, v3: Point): boolean {
  const d1 = sign(pt, v1, v2);
  const d2 = sign(pt, v2, v3);
  const d3 = sign(pt, v3, v1);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

/**
 * Implements the Amazon Safe Triangle hover-intent algorithm for dropdown menus.
 * Prevents the dropdown from prematurely closing when the pointer moves diagonally
 * from the trigger toward the opposite corner of the open submenu panel.
 */
export function useSafeTriangle(closeDelayMs = 260) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const submenuRef = useRef<HTMLDivElement | null>(null);
  const pointerHistoryRef = useRef<Point[]>([]);
  const closeTimerRef = useRef<number | null>(null);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onPointerMove = (e: PointerEvent) => {
      const history = pointerHistoryRef.current;
      history.push({ x: e.clientX, y: e.clientY });
      if (history.length > 4) history.shift();

      if (
        closeTimerRef.current !== null &&
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        const sub = submenuRef.current;
        if (!sub || history.length < 2) return;
        const rect = sub.getBoundingClientRect();
        const prev = history[0];
        const curr = history[history.length - 1];
        // Build safe triangle between previous pointer position and top corners of dropdown panel
        const topLeft: Point = { x: rect.left - 8, y: rect.top };
        const topRight: Point = { x: rect.right + 8, y: rect.top };
        const bottomRight: Point = { x: rect.right + 8, y: rect.bottom };
        const insideTopTriangle = isPointInTriangle(curr, prev, topLeft, topRight);
        const insideRightTriangle = isPointInTriangle(curr, prev, topLeft, bottomRight);
        if (!insideTopTriangle && !insideRightTriangle) {
          clearCloseTimer();
          setIsOpen(false);
        }
      }
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [isOpen, clearCloseTimer]);

  useEffect(() => () => clearCloseTimer(), [clearCloseTimer]);

  const openMenu = useCallback(() => {
    clearCloseTimer();
    setIsOpen(true);
  }, [clearCloseTimer]);

  const closeMenuImmediate = useCallback(() => {
    clearCloseTimer();
    setIsOpen(false);
  }, [clearCloseTimer]);

  const scheduleCloseWithTriangle = useCallback(
    (e?: React.MouseEvent) => {
      clearCloseTimer();
      const sub = submenuRef.current;
      const history = pointerHistoryRef.current;
      if (e && sub && history.length >= 2) {
        const rect = sub.getBoundingClientRect();
        const prev = history[0];
        const curr: Point = { x: e.clientX, y: e.clientY };
        const topLeft: Point = { x: rect.left - 8, y: rect.top };
        const topRight: Point = { x: rect.right + 8, y: rect.top };
        const bottomRight: Point = { x: rect.right + 8, y: rect.bottom };
        if (
          isPointInTriangle(curr, prev, topLeft, topRight) ||
          isPointInTriangle(curr, prev, topLeft, bottomRight)
        ) {
          closeTimerRef.current = window.setTimeout(() => setIsOpen(false), closeDelayMs);
          return;
        }
      }
      closeTimerRef.current = window.setTimeout(() => setIsOpen(false), 110);
    },
    [clearCloseTimer, closeDelayMs]
  );

  return {
    isOpen,
    setIsOpen,
    containerRef,
    submenuRef,
    openMenu,
    closeMenuImmediate,
    scheduleCloseWithTriangle,
  };
}
