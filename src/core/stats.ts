import { CATEGORY_META, GAME_CATALOG } from './catalog';
import type { DailyActivity, GameCategory, GameSummary, HistoryEntry } from './types';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toLocalDateKey(date: Date | number = new Date()): string {
  const d = typeof date === 'number' ? new Date(date) : date;
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function addDays(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  // Noon anchor avoids DST midnight shift bugs
  const dt = new Date(y, (m ?? 1) - 1, d ?? 1, 12, 0, 0, 0);
  dt.setDate(dt.getDate() + deltaDays);
  return toLocalDateKey(dt);
}

export interface StreakInfo {
  currentStreak: number;
  longestStreak: number;
  playedToday: boolean;
}

export function computeStreaks(
  dailyActivities: readonly DailyActivity[],
  now: Date | number = new Date()
): StreakInfo {
  const activeKeys = new Set(
    dailyActivities.filter((entry) => entry.plays > 0).map((entry) => entry.dateKey)
  );
  if (activeKeys.size === 0) {
    return { currentStreak: 0, longestStreak: 0, playedToday: false };
  }

  const todayKey = toLocalDateKey(now);
  const yesterdayKey = addDays(todayKey, -1);
  const playedToday = activeKeys.has(todayKey);

  let currentStreak = 0;
  let cursor = playedToday ? todayKey : activeKeys.has(yesterdayKey) ? yesterdayKey : null;
  while (cursor && activeKeys.has(cursor)) {
    currentStreak++;
    cursor = addDays(cursor, -1);
  }

  const sorted = [...activeKeys].sort();
  let longestStreak = 0;
  let run = 0;
  let prev: string | null = null;
  for (const key of sorted) {
    if (prev && addDays(prev, 1) === key) {
      run++;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prev = key;
  }

  return { currentStreak, longestStreak, playedToday };
}

export interface DayChartPoint {
  dateKey: string;
  label: string;
  plays: number;
  wins: number;
  playtimeSec: number;
}

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function buildLast7DaysChart(
  dailyActivities: readonly DailyActivity[],
  now: Date | number = new Date()
): DayChartPoint[] {
  const byKey = new Map<string, DailyActivity>();
  for (const entry of dailyActivities) {
    byKey.set(entry.dateKey, entry);
  }
  const todayKey = toLocalDateKey(now);
  const points: DayChartPoint[] = [];
  for (let offset = -6; offset <= 0; offset++) {
    const key = addDays(todayKey, offset);
    const [y, m, d] = key.split('-').map(Number);
    const weekday = new Date(y, (m ?? 1) - 1, d ?? 1, 12, 0, 0, 0).getDay();
    const record = byKey.get(key);
    points.push({
      dateKey: key,
      label: offset === 0 ? 'Today' : WEEKDAY_LABELS[weekday],
      plays: record?.plays ?? 0,
      wins: record?.wins ?? 0,
      playtimeSec: record?.playtimeSec ?? 0,
    });
  }
  return points;
}

export interface CategoryBreakdownItem {
  category: GameCategory;
  title: string;
  accentColor: string;
  plays: number;
  playtimeSec: number;
  wins: number;
  sharePct: number;
  uniqueGamesPlayed: number;
  totalGamesInCategory: number;
}

export function buildCategoryBreakdown(
  summaries: readonly GameSummary[]
): CategoryBreakdownItem[] {
  const summaryMap = new Map<string, GameSummary>();
  for (const s of summaries) {
    summaryMap.set(s.slug, s);
  }

  const totalPlays = summaries.reduce((acc, s) => acc + s.totalPlays, 0);

  return CATEGORY_META.map((cat) => {
    const games = GAME_CATALOG.filter((g) => g.category === cat.id);
    let plays = 0;
    let playtimeSec = 0;
    let wins = 0;
    let uniqueGamesPlayed = 0;

    for (const game of games) {
      const s = summaryMap.get(game.slug);
      if (!s) continue;
      plays += s.totalPlays;
      playtimeSec += s.totalPlaytimeSec;
      wins += s.totalWins;
      if (s.totalPlays > 0) uniqueGamesPlayed++;
    }

    return {
      category: cat.id,
      title: cat.shortTitle,
      accentColor: cat.accentColor,
      plays,
      playtimeSec,
      wins,
      sharePct: totalPlays > 0 ? Math.round((plays / totalPlays) * 100) : 0,
      uniqueGamesPlayed,
      totalGamesInCategory: games.length,
    };
  });
}

export interface OutcomeBreakdown {
  won: number;
  lost: number;
  draw: number;
  gameover: number;
  total: number;
  winRatePct: number;
}

export function buildOutcomeBreakdown(history: readonly HistoryEntry[]): OutcomeBreakdown {
  let won = 0;
  let lost = 0;
  let draw = 0;
  let gameover = 0;

  for (const entry of history) {
    switch (entry.outcome) {
      case 'won':
        won++;
        break;
      case 'lost':
        lost++;
        break;
      case 'draw':
        draw++;
        break;
      case 'gameover':
        gameover++;
        break;
    }
  }

  const total = won + lost + draw + gameover;
  const decisive = won + lost;
  const winRatePct = decisive > 0 ? Math.round((won / decisive) * 100) : 0;

  return { won, lost, draw, gameover, total, winRatePct };
}

export interface DashboardTotals {
  totalGamesAvailable: number;
  uniqueGamesPlayed: number;
  totalPlays: number;
  totalWins: number;
  totalPlaytimeSec: number;
  totalFavourites: number;
  winRatePct: number;
}

export function computeDashboardTotals(
  summaries: readonly GameSummary[],
  favouritesCount: number
): DashboardTotals {
  let uniqueGamesPlayed = 0;
  let totalPlays = 0;
  let totalWins = 0;
  let totalLosses = 0;
  let totalPlaytimeSec = 0;

  for (const s of summaries) {
    if (s.totalPlays > 0) uniqueGamesPlayed++;
    totalPlays += s.totalPlays;
    totalWins += s.totalWins;
    totalLosses += s.totalLosses;
    totalPlaytimeSec += s.totalPlaytimeSec;
  }

  const decisive = totalWins + totalLosses;
  const winRatePct = decisive > 0 ? Math.round((totalWins / decisive) * 100) : 0;

  return {
    totalGamesAvailable: GAME_CATALOG.length,
    uniqueGamesPlayed,
    totalPlays,
    totalWins,
    totalPlaytimeSec,
    totalFavourites: favouritesCount,
    winRatePct,
  };
}

export function formatPlaytime(seconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  if (safe < 60) return `${safe}s`;
  const totalMinutes = Math.floor(safe / 60);
  if (totalMinutes < 60) {
    const remSec = safe % 60;
    return remSec > 0 && totalMinutes < 10 ? `${totalMinutes}m ${remSec}s` : `${totalMinutes}m`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const remMin = totalMinutes % 60;
  return remMin > 0 ? `${hours}h ${remMin}m` : `${hours}h`;
}

export function formatRelativeTime(timestampMs: number | null, nowMs = Date.now()): string {
  if (!timestampMs || !Number.isFinite(timestampMs)) return 'Never';
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays}d ago`;
  return toLocalDateKey(timestampMs);
}
