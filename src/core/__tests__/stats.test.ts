import { describe, expect, it } from 'vitest';
import {
  addDays,
  buildCategoryBreakdown,
  buildLast7DaysChart,
  buildOutcomeBreakdown,
  computeDashboardTotals,
  computeStreaks,
  formatPlaytime,
  formatRelativeTime,
  toLocalDateKey,
} from '../stats';
import type { DailyActivity, GameSummary } from '../types';

describe('stats', () => {
  it('handles local date keys and DST-safe day addition', () => {
    const d = new Date(2026, 2, 7, 12, 0, 0); // Mar 7 2026
    const key = toLocalDateKey(d);
    expect(key).toBe('2026-03-07');
    expect(addDays(key, 1)).toBe('2026-03-08'); // Spring forward day in US TZs
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
  });

  it('computes active streak alive when played today or yesterday, zero otherwise', () => {
    const now = new Date(2026, 5, 10, 15, 0, 0); // 2026-06-10
    const activity: DailyActivity[] = [
      { dateKey: '2026-06-07', plays: 1, wins: 1, playtimeSec: 60, gamesPlayed: ['2048'] },
      { dateKey: '2026-06-08', plays: 2, wins: 1, playtimeSec: 120, gamesPlayed: ['snake'] },
      { dateKey: '2026-06-09', plays: 1, wins: 0, playtimeSec: 45, gamesPlayed: ['chess'] },
    ];
    expect(computeStreaks(activity, now)).toEqual({
      currentStreak: 3,
      longestStreak: 3,
      playedToday: false,
    });

    const withToday: DailyActivity[] = [
      ...activity,
      { dateKey: '2026-06-10', plays: 1, wins: 1, playtimeSec: 90, gamesPlayed: ['sudoku'] },
    ];
    expect(computeStreaks(withToday, now)).toEqual({
      currentStreak: 4,
      longestStreak: 4,
      playedToday: true,
    });

    const broken: DailyActivity[] = [
      { dateKey: '2026-06-01', plays: 1, wins: 1, playtimeSec: 30, gamesPlayed: ['2048'] },
      { dateKey: '2026-06-02', plays: 1, wins: 1, playtimeSec: 30, gamesPlayed: ['2048'] },
    ];
    expect(computeStreaks(broken, now)).toEqual({
      currentStreak: 0,
      longestStreak: 2,
      playedToday: false,
    });
  });

  it('produces zero NaN on empty datasets', () => {
    expect(computeStreaks([])).toEqual({ currentStreak: 0, longestStreak: 0, playedToday: false });
    expect(buildOutcomeBreakdown([])).toEqual({
      won: 0,
      lost: 0,
      draw: 0,
      gameover: 0,
      total: 0,
      winRatePct: 0,
    });
    expect(computeDashboardTotals([], 0)).toEqual({
      totalGamesAvailable: 41,
      uniqueGamesPlayed: 0,
      totalPlays: 0,
      totalWins: 0,
      totalPlaytimeSec: 0,
      totalFavourites: 0,
      winRatePct: 0,
    });

    const breakdown = buildCategoryBreakdown([]);
    expect(breakdown).toHaveLength(5);
    for (const item of breakdown) {
      expect(Number.isNaN(item.sharePct)).toBe(false);
      expect(item.sharePct).toBe(0);
    }

    const chart = buildLast7DaysChart([]);
    expect(chart).toHaveLength(7);
    expect(chart[6].label).toBe('Today');
  });

  it('calculates breakdowns and human-readable durations/timestamps', () => {
    const summaries: GameSummary[] = [
      {
        slug: '2048',
        bestScore: 2048,
        lastScore: 1024,
        totalPlays: 3,
        totalWins: 2,
        totalLosses: 1,
        totalDraws: 0,
        totalPlaytimeSec: 300,
        highestUnlockedLevel: 1,
        lastPlayedAt: 1000,
        lastDifficulty: 'medium',
        lastMode: 'single',
        saveState: null,
      },
      {
        slug: 'chess',
        bestScore: 10,
        lastScore: 10,
        totalPlays: 1,
        totalWins: 1,
        totalLosses: 0,
        totalDraws: 0,
        totalPlaytimeSec: 600,
        highestUnlockedLevel: 1,
        lastPlayedAt: 2000,
        lastDifficulty: 'hard',
        lastMode: 'vs-ai',
        saveState: null,
      },
    ];
    const totals = computeDashboardTotals(summaries, 2);
    expect(totals.uniqueGamesPlayed).toBe(2);
    expect(totals.totalPlays).toBe(4);
    expect(totals.winRatePct).toBe(75);
    expect(totals.totalFavourites).toBe(2);

    const cats = buildCategoryBreakdown(summaries);
    expect(cats.find((c) => c.category === 'puzzle')?.sharePct).toBe(75);
    expect(cats.find((c) => c.category === 'board')?.sharePct).toBe(25);

    expect(formatPlaytime(0)).toBe('0s');
    expect(formatPlaytime(45)).toBe('45s');
    expect(formatPlaytime(125)).toBe('2m 5s');
    expect(formatPlaytime(3660)).toBe('1h 1m');

    const now = 1_700_000_000_000;
    expect(formatRelativeTime(null, now)).toBe('Never');
    expect(formatRelativeTime(now - 15_000, now)).toBe('Just now');
    expect(formatRelativeTime(now - 120_000, now)).toBe('2m ago');
    expect(formatRelativeTime(now - 25 * 3600_000, now)).toBe('Yesterday');
  });
});
