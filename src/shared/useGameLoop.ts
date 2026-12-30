import { useEffect, useRef } from 'react';

export interface UseGameLoopOptions {
  paused?: boolean;
  maxDeltaMs?: number;
}

/**
 * Pause- and visibility-safe requestAnimationFrame hook.
 * Callback receives delta time in milliseconds clamped to `maxDeltaMs`.
 */
export function useGameLoop(
  callback: (deltaMs: number, timestampMs: number) => void,
  options: UseGameLoopOptions = {}
): void {
  const { paused = false, maxDeltaMs = 50 } = options;
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    if (paused) return;

    let rafId: number | null = null;
    let lastTime = 0;
    let active = true;

    const tick = (now: number): void => {
      if (!active) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        lastTime = 0;
        rafId = requestAnimationFrame(tick);
        return;
      }
      if (lastTime === 0) {
        lastTime = now;
      }
      const dt = Math.max(0, Math.min(maxDeltaMs, now - lastTime));
      lastTime = now;
      callbackRef.current(dt, now);
      rafId = requestAnimationFrame(tick);
    };

    const handleVisibility = (): void => {
      if (document.visibilityState === 'visible') {
        lastTime = 0;
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    rafId = requestAnimationFrame(tick);

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibility);
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
    };
  }, [paused, maxDeltaMs]);
}
