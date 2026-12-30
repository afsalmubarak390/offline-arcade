import type { HapticPreset, HapticsEngine } from './types';

const HAPTIC_PATTERNS: Record<HapticPreset, number | number[]> = {
  tap: 8,
  light: 10,
  selection: 12,
  medium: 18,
  heavy: 32,
  success: [14, 32, 18],
  warning: [22, 40, 22],
  error: [35, 35, 35],
  win: [18, 35, 22, 35, 42],
  lose: [40, 45, 60],
  gameover: [35, 40, 50],
};

export function createHapticsEngine(initialEnabled = true): HapticsEngine {
  let enabled = initialEnabled;

  function isSupported(): boolean {
    return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  }

  function vibrateSafe(pattern: number | number[]): void {
    if (!enabled || !isSupported()) return;
    try {
      navigator.vibrate(pattern);
    } catch {
      // Vibration API can throw in restricted contexts
    }
  }

  return {
    isSupported,
    isEnabled: () => enabled,
    setEnabled: (next: boolean) => {
      enabled = next;
    },
    trigger: (preset: HapticPreset) => {
      vibrateSafe(HAPTIC_PATTERNS[preset]);
    },
    pulse: (pattern: number | number[]) => {
      vibrateSafe(pattern);
    },
    cancel: () => {
      if (!isSupported()) return;
      try {
        navigator.vibrate(0);
      } catch {
        // Ignore
      }
    },
  };
}
