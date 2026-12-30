export interface LogicalCanvasSize {
  width: number;
  height: number;
  dpr: number;
}

/**
 * Resizes an HTMLCanvasElement for crisp HiDPI rendering (capped at DPR 2)
 * and returns the configured 2D context along with logical pixel dimensions.
 */
export function fitCanvasToContainer(
  canvas: HTMLCanvasElement,
  logicalWidth: number,
  logicalHeight: number,
  maxDpr = 2
): { ctx: CanvasRenderingContext2D; size: LogicalCanvasSize } | null {
  const dpr = Math.min(maxDpr, Math.max(1, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1));
  const targetWidth = Math.max(1, Math.round(logicalWidth * dpr));
  const targetHeight = Math.max(1, Math.round(logicalHeight * dpr));

  if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
  }

  canvas.style.width = `${logicalWidth}px`;
  canvas.style.height = `${logicalHeight}px`;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return {
    ctx,
    size: { width: logicalWidth, height: logicalHeight, dpr },
  };
}

/**
 * Converts a client pointer event position into logical canvas coordinates.
 */
export function pointerToLogical(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
  logicalWidth?: number,
  logicalHeight?: number
): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  const w = logicalWidth ?? rect.width;
  const h = logicalHeight ?? rect.height;
  const scaleX = rect.width > 0 ? w / rect.width : 1;
  const scaleY = rect.height > 0 ? h / rect.height : 1;
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
  };
}

export interface FixedTimestepController {
  start: () => void;
  stop: () => void;
  reset: () => void;
}

/**
 * Creates a clamped fixed-timestep simulation loop using requestAnimationFrame.
 */
export function createFixedTimestepLoop(options: {
  stepSec: number;
  maxDeltaSec?: number;
  onUpdate: (dtSec: number) => void;
  onRender: (alpha: number) => void;
}): FixedTimestepController {
  const stepSec = Math.max(1 / 240, options.stepSec);
  const maxDeltaSec = options.maxDeltaSec ?? 0.1;

  let rafId: number | null = null;
  let lastTimeMs = 0;
  let accumulator = 0;
  let running = false;

  const tick = (nowMs: number): void => {
    if (!running) return;
    if (lastTimeMs === 0) {
      lastTimeMs = nowMs;
    }
    const rawDeltaSec = (nowMs - lastTimeMs) / 1000;
    lastTimeMs = nowMs;
    const clampedDelta = Math.max(0, Math.min(maxDeltaSec, rawDeltaSec));
    accumulator += clampedDelta;

    while (accumulator >= stepSec) {
      options.onUpdate(stepSec);
      accumulator -= stepSec;
    }

    options.onRender(accumulator / stepSec);
    rafId = requestAnimationFrame(tick);
  };

  return {
    start() {
      if (running) return;
      running = true;
      lastTimeMs = 0;
      rafId = requestAnimationFrame(tick);
    },
    stop() {
      running = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTimeMs = 0;
    },
    reset() {
      accumulator = 0;
      lastTimeMs = 0;
    },
  };
}
