import { beforeEach, describe, expect, it } from 'vitest';
import {
  HISTORY_MAX_ENTRIES,
  hydrateAllData,
  isUsingMemoryFallback,
  recordAbandon,
  recordCompletion,
  resetAllData,
  resetDbForTests,
  resetGame,
  saveGameState,
  savePreferences,
  toggleFavourite,
} from '../storage';
import { THEME_STORAGE_KEY } from '../theme';

describe('storage (IndexedDB + memory fallback)', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await resetDbForTests({ forceMemory: false });
  });

  it('persists completions, handles lowerIsBetter with null sentinel, and unlocks levels', async () => {
    // Normal higher-is-better
    const r1 = await recordCompletion({
      slug: '2048',
      payload: { outcome: 'gameover', score: 512 },
      difficulty: 'medium',
      mode: 'single',
      level: 1,
      durationSec: 40,
    });
    expect(r1.isNewBest).toBe(true);
    expect(r1.summary.bestScore).toBe(512);

    const r2 = await recordCompletion({
      slug: '2048',
      payload: { outcome: 'gameover', score: 256 },
      difficulty: 'medium',
      mode: 'single',
      level: 1,
      durationSec: 20,
    });
    expect(r2.isNewBest).toBe(false);
    expect(r2.summary.bestScore).toBe(512);

    // Lower-is-better (hearts): 0 penalty MUST beat null and beat 12!
    const h1 = await recordCompletion({
      slug: 'hearts',
      payload: { outcome: 'won', score: 12 },
      difficulty: 'medium',
      mode: 'vs-ai',
      level: 1,
      durationSec: 120,
    });
    expect(h1.isNewBest).toBe(true);
    expect(h1.summary.bestScore).toBe(12);

    const h2 = await recordCompletion({
      slug: 'hearts',
      payload: { outcome: 'won', score: 0 },
      difficulty: 'medium',
      mode: 'vs-ai',
      level: 1,
      durationSec: 100,
    });
    expect(h2.isNewBest).toBe(true);
    expect(h2.summary.bestScore).toBe(0);

    const h3 = await recordCompletion({
      slug: 'hearts',
      payload: { outcome: 'lost', score: 26 },
      difficulty: 'medium',
      mode: 'vs-ai',
      level: 1,
      durationSec: 100,
    });
    expect(h3.isNewBest).toBe(false);
    expect(h3.summary.bestScore).toBe(0);

    // Level unlock on water-sort
    const ws = await recordCompletion({
      slug: 'water-sort',
      payload: { outcome: 'won', score: 150, level: 1, unlockedNextLevel: true },
      difficulty: 'easy',
      mode: 'single',
      level: 1,
      durationSec: 30,
    });
    expect(ws.summary.highestUnlockedLevel).toBe(2);
  });

  it('ignores <3s abandons and records >=3s playtime without inflating totalPlays', async () => {
    expect(await recordAbandon('snake', 2)).toBeNull();

    const updated = await recordAbandon('snake', 15);
    expect(updated?.totalPlays).toBe(0);
    expect(updated?.totalPlaytimeSec).toBe(15);
  });

  it('saves/restores game state and resetGame preserves favourites, prefs & dailyActivity', async () => {
    await toggleFavourite('sudoku');
    await savePreferences({ soundEnabled: false, theme: 'light' });
    await saveGameState('sudoku', {
      version: 1,
      savedAt: Date.now(),
      score: 120,
      difficulty: 'hard',
      mode: 'single',
      state: { board: [[1, 2]] },
    });
    await recordCompletion({
      slug: 'sudoku',
      payload: { outcome: 'won', score: 500 },
      difficulty: 'hard',
      mode: 'single',
      level: 1,
      durationSec: 90,
    });

    await resetGame('sudoku');
    const data = await hydrateAllData();
    expect(data.summaries.find((s) => s.slug === 'sudoku')).toBeUndefined();
    expect(data.history.filter((h) => h.slug === 'sudoku')).toHaveLength(0);
    // Preserved!
    expect(data.favourites.map((f) => f.slug)).toContain('sudoku');
    expect(data.preferences.soundEnabled).toBe(false);
    expect(data.dailyActivity.length).toBeGreaterThan(0);
  });

  it('resetAllData clears all stores, restores defaults, and removes oa:theme', async () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
    await toggleFavourite('chess');
    await savePreferences({ soundEnabled: false, musicEnabled: true, defaultDifficulty: 'hard' });
    await recordCompletion({
      slug: 'chess',
      payload: { outcome: 'won', score: 10 },
      difficulty: 'hard',
      mode: 'vs-ai',
      level: 1,
      durationSec: 180,
    });

    const defaults = await resetAllData();
    expect(defaults.theme).toBe('dark');
    expect(defaults.soundEnabled).toBe(true);
    expect(defaults.musicEnabled).toBe(false);
    expect(defaults.defaultDifficulty).toBe('medium');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();

    const data = await hydrateAllData();
    expect(data.summaries).toHaveLength(0);
    expect(data.history).toHaveLength(0);
    expect(data.dailyActivity).toHaveLength(0);
    expect(data.favourites).toHaveLength(0);
    expect(data.recentlyPlayed).toHaveLength(0);
  });

  it('caps history at 2000 entries inside memory fallback mode', async () => {
    await resetDbForTests({ forceMemory: true });
    expect(isUsingMemoryFallback()).toBe(true);

    for (let i = 0; i < HISTORY_MAX_ENTRIES + 5; i++) {
      await recordCompletion({
        slug: '2048',
        payload: { outcome: 'gameover', score: i },
        difficulty: 'medium',
        mode: 'single',
        level: 1,
        durationSec: 5,
        playedAt: 1_700_000_000_000 + i,
      });
    }

    const data = await hydrateAllData();
    expect(data.history).toHaveLength(HISTORY_MAX_ENTRIES);
    expect(data.summaries.find((s) => s.slug === '2048')?.bestScore).toBe(HISTORY_MAX_ENTRIES + 4);
  });

  it('falls back to memory cleanly when indexedDB getter throws SecurityError', async () => {
    const originalDesc = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB');
    await resetDbForTests({ forceMemory: false });
    Object.defineProperty(globalThis, 'indexedDB', {
      configurable: true,
      get() {
        throw new DOMException('Access is denied', 'SecurityError');
      },
    });
    try {
      await saveGameState('2048', {
        version: 1,
        savedAt: 123,
        score: 42,
        difficulty: 'medium',
        mode: 'single',
        state: { ok: true },
      });
      expect(isUsingMemoryFallback()).toBe(true);
      const data = await hydrateAllData();
      expect(data.summaries.find((s) => s.slug === '2048')?.saveState?.score).toBe(42);
    } finally {
      if (originalDesc) {
        Object.defineProperty(globalThis, 'indexedDB', originalDesc);
      }
      await resetDbForTests({ forceMemory: false });
    }
  });

  it('falls back to memory cleanly when indexedDB.open() throws synchronously', async () => {
    const originalDesc = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB');
    await resetDbForTests({ forceMemory: false });
    Object.defineProperty(globalThis, 'indexedDB', {
      configurable: true,
      value: {
        open() {
          throw new DOMException('Blocked', 'SecurityError');
        },
        deleteDatabase() {
          throw new DOMException('Blocked', 'SecurityError');
        },
      },
    });
    try {
      await toggleFavourite('chess');
      expect(isUsingMemoryFallback()).toBe(true);
      const data = await hydrateAllData();
      expect(data.favourites.map((f) => f.slug)).toContain('chess');
    } finally {
      if (originalDesc) {
        Object.defineProperty(globalThis, 'indexedDB', originalDesc);
      }
      await resetDbForTests({ forceMemory: false });
    }
  });
});
