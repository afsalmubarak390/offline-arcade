import { useCallback, useRef, type PointerEvent as ReactPointerEvent } from 'react';

export type SwipeDirection = 'up' | 'down' | 'left' | 'right';

export interface UseSwipeOptions {
  thresholdPx?: number;
  enabled?: boolean;
  onSwipe: (direction: SwipeDirection) => void;
}

export interface SwipeHandlers {
  onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerUp: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerCancel: () => void;
}

export function useSwipe({
  thresholdPx = 28,
  enabled = true,
  onSwipe,
}: UseSwipeOptions): SwipeHandlers {
  const startRef = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const onSwipeRef = useRef(onSwipe);
  onSwipeRef.current = onSwipe;

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (!enabled) return;
      startRef.current = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
    },
    [enabled]
  );

  const onPointerUp = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      const start = startRef.current;
      startRef.current = null;
      if (!enabled || !start || start.pointerId !== e.pointerId) return;

      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      if (Math.max(absX, absY) < thresholdPx) return;

      if (absX > absY) {
        onSwipeRef.current(dx > 0 ? 'right' : 'left');
      } else {
        onSwipeRef.current(dy > 0 ? 'down' : 'up');
      }
    },
    [enabled, thresholdPx]
  );

  const onPointerCancel = useCallback(() => {
    startRef.current = null;
  }, []);

  return { onPointerDown, onPointerUp, onPointerCancel };
}
