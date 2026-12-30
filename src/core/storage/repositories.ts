import { getGameMeta } from '../catalog';
import { toLocalDateKey } from '../stats';
import { clearStoredTheme, readStoredTheme } from '../theme';
import type {
  DailyActivity,
  Difficulty,
  FavouriteEntry,
  GameEndPayload,
  GameSaveState,
  GameSummary,
  HistoryEntry,
  PlayMode,
  RecentEntry,
  UserPreferences,
} from '../types';
import { getDB, getMemoryStore, HISTORY_MAX_ENTRIES, markMemoryFallback } from './db';

export const MIN_ABANDON_SECONDS = 3;

export function createDefaultPreferences(): UserPreferences {
  return {
    key: 'user',
    theme: readStoredTheme(),
    soundEnabled: true,
    musicEnabled: false,
    vibrationEnabled: true,
    defaultDifficulty: 'medium',
    language: 'en',
    updatedAt: Date.now(),
  };
}

export function createEmptyGameSummary(
  slug: string,
  defaultDifficulty: Difficulty = 'medium',
  defaultMode: PlayMode = 'single'
): GameSummary {
  return {
    slug,
    bestScore: null,
    lastScore: null,
    totalPlays: 0,
    totalWins: 0,
    totalLosses: 0,
    totalDraws: 0,
    totalPlaytimeSec: 0,
    highestUnlockedLevel: 1,
    lastPlayedAt: null,
    lastDifficulty: defaultDifficulty,
    lastMode: defaultMode,
    saveState: null,
  };
}

function isBetterScore(slug: string, candidate: number, currentBest: number | null): boolean {
  if (!Number.isFinite(candidate)) return false;
  if (currentBest === null) return true;
  const lowerIsBetter = Boolean(getGameMeta(slug)?.lowerIsBetter);
  return lowerIsBetter ? candidate < currentBest : candidate > currentBest;
}

function safeClone<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value;
  try {
    return JSON.parse(JSON.stringify(value)) as T;
  } catch {
    return value;
  }
}

export interface HydratedStorageData {
  summaries: GameSummary[];
  history: HistoryEntry[];
  dailyActivity: DailyActivity[];
  favourites: FavouriteEntry[];
  recentlyPlayed: RecentEntry[];
  preferences: UserPreferences;
}

export async function hydrateAllData(): Promise<HydratedStorageData> {
  const db = await getDB();
  if (!db) {
    const mem = getMemoryStore();
    if (!mem.preferences) {
      mem.preferences = createDefaultPreferences();
    }
    return {
      summaries: [...mem.games.values()].map(safeClone),
      history: [...mem.history].sort((a, b) => b.playedAt - a.playedAt).map(safeClone),
      dailyActivity: [...mem.dailyActivity.values()].map(safeClone),
      favourites: [...mem.favourites.values()].sort((a, b) => b.addedAt - a.addedAt).map(safeClone),
      recentlyPlayed: [...mem.recentlyPlayed.values()]
        .sort((a, b) => b.lastPlayedAt - a.lastPlayedAt)
        .map(safeClone),
      preferences: safeClone(mem.preferences),
    };
  }

  try {
    const [summaries, history, dailyActivity, favourites, recentlyPlayed, prefs] =
      await Promise.all([
        db.getAll('games'),
        db.getAll('history'),
        db.getAll('dailyActivity'),
        db.getAll('favourites'),
        db.getAll('recentlyPlayed'),
        db.get('preferences', 'user'),
      ]);

    const resolvedPrefs = prefs ?? createDefaultPreferences();
    if (!prefs) {
      await db.put('preferences', resolvedPrefs);
    }

    return {
      summaries,
      history: history.sort((a, b) => b.playedAt - a.playedAt),
      dailyActivity,
      favourites: favourites.sort((a, b) => b.addedAt - a.addedAt),
      recentlyPlayed: recentlyPlayed.sort((a, b) => b.lastPlayedAt - a.lastPlayedAt),
      preferences: resolvedPrefs,
    };
  } catch {
    markMemoryFallback();
    const mem = getMemoryStore();
    if (!mem.preferences) mem.preferences = createDefaultPreferences();
    return {
      summaries: [...mem.games.values()],
      history: [...mem.history].sort((a, b) => b.playedAt - a.playedAt),
      dailyActivity: [...mem.dailyActivity.values()],
      favourites: [...mem.favourites.values()].sort((a, b) => b.addedAt - a.addedAt),
      recentlyPlayed: [...mem.recentlyPlayed.values()].sort((a, b) => b.lastPlayedAt - a.lastPlayedAt),
      preferences: mem.preferences,
    };
  }
}

export async function getPreferences(): Promise<UserPreferences> {
  const db = await getDB();
  if (!db) {
    const mem = getMemoryStore();
    if (!mem.preferences) mem.preferences = createDefaultPreferences();
    return safeClone(mem.preferences);
  }
  try {
    const prefs = await db.get('preferences', 'user');
    if (prefs) return prefs;
    const defaults = createDefaultPreferences();
    await db.put('preferences', defaults);
    return defaults;
  } catch {
    markMemoryFallback();
    return createDefaultPreferences();
  }
}

export async function savePreferences(
  patch: Partial<Omit<UserPreferences, 'key' | 'updatedAt'>>
): Promise<UserPreferences> {
  const current = await getPreferences();
  const next: UserPreferences = {
    ...current,
    ...patch,
    key: 'user',
    updatedAt: Date.now(),
  };

  const db = await getDB();
  if (!db) {
    getMemoryStore().preferences = safeClone(next);
    return next;
  }
  try {
    await db.put('preferences', next);
  } catch {
    markMemoryFallback();
    getMemoryStore().preferences = safeClone(next);
  }
  return next;
}

export async function getGameSummary(slug: string): Promise<GameSummary | null> {
  const db = await getDB();
  if (!db) {
    const found = getMemoryStore().games.get(slug);
    return found ? safeClone(found) : null;
  }
  try {
    return (await db.get('games', slug)) ?? null;
  } catch {
    markMemoryFallback();
    const found = getMemoryStore().games.get(slug);
    return found ? safeClone(found) : null;
  }
}

export async function saveGameState(
  slug: string,
  saveState: GameSaveState | null
): Promise<GameSummary> {
  const now = Date.now();
  const existing = (await getGameSummary(slug)) ?? createEmptyGameSummary(slug);
  const next: GameSummary = {
    ...existing,
    saveState: saveState ? safeClone(saveState) : null,
    lastDifficulty: saveState?.difficulty ?? existing.lastDifficulty,
    lastMode: saveState?.mode ?? existing.lastMode,
    lastPlayedAt: now,
  };

  const recent: RecentEntry = { slug, lastPlayedAt: now };

  const db = await getDB();
  if (!db) {
    const mem = getMemoryStore();
    mem.games.set(slug, safeClone(next));
    mem.recentlyPlayed.set(slug, recent);
    return next;
  }
  try {
    const tx = db.transaction(['games', 'recentlyPlayed'], 'readwrite');
    await tx.objectStore('games').put(next);
    await tx.objectStore('recentlyPlayed').put(recent);
    await tx.done;
  } catch {
    markMemoryFallback();
    const mem = getMemoryStore();
    mem.games.set(slug, safeClone(next));
    mem.recentlyPlayed.set(slug, recent);
  }
  return next;
}

export async function touchRecentlyPlayed(
  slug: string,
  difficulty: Difficulty,
  mode: PlayMode
): Promise<{ summary: GameSummary; recent: RecentEntry }> {
  const now = Date.now();
  const existing =
    (await getGameSummary(slug)) ?? createEmptyGameSummary(slug, difficulty, mode);
  const summary: GameSummary = {
    ...existing,
    lastPlayedAt: now,
    lastDifficulty: difficulty,
    lastMode: mode,
  };
  const recent: RecentEntry = { slug, lastPlayedAt: now };

  const db = await getDB();
  if (!db) {
    const mem = getMemoryStore();
    mem.games.set(slug, safeClone(summary));
    mem.recentlyPlayed.set(slug, recent);
    return { summary, recent };
  }
  try {
    const tx = db.transaction(['games', 'recentlyPlayed'], 'readwrite');
    await tx.objectStore('games').put(summary);
    await tx.objectStore('recentlyPlayed').put(recent);
    await tx.done;
  } catch {
    markMemoryFallback();
    const mem = getMemoryStore();
    mem.games.set(slug, safeClone(summary));
    mem.recentlyPlayed.set(slug, recent);
  }
  return { summary, recent };
}

export async function toggleFavourite(slug: string): Promise<boolean> {
  const db = await getDB();
  if (!db) {
    const mem = getMemoryStore();
    if (mem.favourites.has(slug)) {
      mem.favourites.delete(slug);
      return false;
    }
    mem.favourites.set(slug, { slug, addedAt: Date.now() });
    return true;
  }
  try {
    const existing = await db.get('favourites', slug);
    if (existing) {
      await db.delete('favourites', slug);
      return false;
    }
    await db.put('favourites', { slug, addedAt: Date.now() });
    return true;
  } catch {
    markMemoryFallback();
    const mem = getMemoryStore();
    if (mem.favourites.has(slug)) {
      mem.favourites.delete(slug);
      return false;
    }
    mem.favourites.set(slug, { slug, addedAt: Date.now() });
    return true;
  }
}

export interface RecordCompletionInput {
  slug: string;
  payload: GameEndPayload;
  difficulty: Difficulty;
  mode: PlayMode;
  level: number;
  durationSec: number;
  playedAt?: number;
}

export interface RecordCompletionResult {
  summary: GameSummary;
  historyEntry: HistoryEntry;
  dailyActivity: DailyActivity;
  recent: RecentEntry;
  isNewBest: boolean;
}

export async function recordCompletion(
  input: RecordCompletionInput
): Promise<RecordCompletionResult> {
  const meta = getGameMeta(input.slug);
  const now = input.playedAt ?? Date.now();
  const safeDuration = Math.max(0, Math.round(input.durationSec));
  const safeScore = Number.isFinite(input.payload.score) ? input.payload.score : 0;
  const dateKey = toLocalDateKey(now);

  const existing =
    (await getGameSummary(input.slug)) ??
    createEmptyGameSummary(input.slug, input.difficulty, input.mode);

  const isNewBest = isBetterScore(input.slug, safeScore, existing.bestScore);
  const maxLevels = meta?.maxLevels ?? Number.POSITIVE_INFINITY;
  const playedLevel = Math.max(1, input.payload.level ?? input.level);
  let highestUnlockedLevel = existing.highestUnlockedLevel;
  if (
    meta?.supportsLevels &&
    (input.payload.unlockedNextLevel || input.payload.outcome === 'won')
  ) {
    highestUnlockedLevel = Math.min(maxLevels, Math.max(highestUnlockedLevel, playedLevel + 1));
  }

  const summary: GameSummary = {
    ...existing,
    bestScore: isNewBest ? safeScore : existing.bestScore,
    lastScore: safeScore,
    totalPlays: existing.totalPlays + 1,
    totalWins: existing.totalWins + (input.payload.outcome === 'won' ? 1 : 0),
    totalLosses: existing.totalLosses + (input.payload.outcome === 'lost' ? 1 : 0),
    totalDraws: existing.totalDraws + (input.payload.outcome === 'draw' ? 1 : 0),
    totalPlaytimeSec: existing.totalPlaytimeSec + safeDuration,
    highestUnlockedLevel,
    lastPlayedAt: now,
    lastDifficulty: input.difficulty,
    lastMode: input.mode,
    saveState: null,
  };

  const historyEntry: HistoryEntry = {
    slug: input.slug,
    category: meta?.category ?? 'puzzle',
    outcome: input.payload.outcome,
    score: safeScore,
    level: meta?.supportsLevels ? playedLevel : input.payload.level,
    moves: input.payload.moves,
    durationSec: safeDuration,
    difficulty: input.difficulty,
    mode: input.mode,
    playedAt: now,
  };

  const recent: RecentEntry = { slug: input.slug, lastPlayedAt: now };

  const db = await getDB();
  if (!db) {
    const mem = getMemoryStore();
    const prevDaily = mem.dailyActivity.get(dateKey);
    const gamesPlayedSet = new Set(prevDaily?.gamesPlayed ?? []);
    gamesPlayedSet.add(input.slug);
    const dailyActivity: DailyActivity = {
      dateKey,
      plays: (prevDaily?.plays ?? 0) + 1,
      wins: (prevDaily?.wins ?? 0) + (input.payload.outcome === 'won' ? 1 : 0),
      playtimeSec: (prevDaily?.playtimeSec ?? 0) + safeDuration,
      gamesPlayed: [...gamesPlayedSet],
    };

    const assignedEntry: HistoryEntry = { ...historyEntry, id: mem.nextHistoryId++ };
    mem.games.set(input.slug, safeClone(summary));
    mem.recentlyPlayed.set(input.slug, recent);
    mem.dailyActivity.set(dateKey, dailyActivity);
    mem.history.push(assignedEntry);
    if (mem.history.length > HISTORY_MAX_ENTRIES) {
      mem.history.splice(0, mem.history.length - HISTORY_MAX_ENTRIES);
    }

    return {
      summary,
      historyEntry: assignedEntry,
      dailyActivity,
      recent,
      isNewBest,
    };
  }

  try {
    const tx = db.transaction(['games', 'history', 'dailyActivity', 'recentlyPlayed'], 'readwrite');
    const gamesStore = tx.objectStore('games');
    const historyStore = tx.objectStore('history');
    const dailyStore = tx.objectStore('dailyActivity');
    const recentStore = tx.objectStore('recentlyPlayed');

    const prevDaily = await dailyStore.get(dateKey);
    const gamesPlayedSet = new Set(prevDaily?.gamesPlayed ?? []);
    gamesPlayedSet.add(input.slug);
    const dailyActivity: DailyActivity = {
      dateKey,
      plays: (prevDaily?.plays ?? 0) + 1,
      wins: (prevDaily?.wins ?? 0) + (input.payload.outcome === 'won' ? 1 : 0),
      playtimeSec: (prevDaily?.playtimeSec ?? 0) + safeDuration,
      gamesPlayed: [...gamesPlayedSet],
    };

    await gamesStore.put(summary);
    await recentStore.put(recent);
    await dailyStore.put(dailyActivity);
    const id = await historyStore.add(historyEntry);

    const count = await historyStore.count();
    if (count > HISTORY_MAX_ENTRIES) {
      let toDelete = count - HISTORY_MAX_ENTRIES;
      const idx = historyStore.index('by-playedAt');
      let cursor = await idx.openCursor();
      while (cursor && toDelete > 0) {
        await cursor.delete();
        toDelete--;
        cursor = await cursor.continue();
      }
    }

    await tx.done;

    return {
      summary,
      historyEntry: { ...historyEntry, id },
      dailyActivity,
      recent,
      isNewBest,
    };
  } catch {
    markMemoryFallback();
    const mem = getMemoryStore();
    const prevDaily = mem.dailyActivity.get(dateKey);
    const gamesPlayedSet = new Set(prevDaily?.gamesPlayed ?? []);
    gamesPlayedSet.add(input.slug);
    const dailyActivity: DailyActivity = {
      dateKey,
      plays: (prevDaily?.plays ?? 0) + 1,
      wins: (prevDaily?.wins ?? 0) + (input.payload.outcome === 'won' ? 1 : 0),
      playtimeSec: (prevDaily?.playtimeSec ?? 0) + safeDuration,
      gamesPlayed: [...gamesPlayedSet],
    };
    const assignedEntry: HistoryEntry = { ...historyEntry, id: mem.nextHistoryId++ };
    mem.games.set(input.slug, safeClone(summary));
    mem.recentlyPlayed.set(input.slug, recent);
    mem.dailyActivity.set(dateKey, dailyActivity);
    mem.history.push(assignedEntry);
    if (mem.history.length > HISTORY_MAX_ENTRIES) {
      mem.history.splice(0, mem.history.length - HISTORY_MAX_ENTRIES);
    }
    return {
      summary,
      historyEntry: assignedEntry,
      dailyActivity,
      recent,
      isNewBest,
    };
  }
}

export async function recordAbandon(
  slug: string,
  durationSec: number,
  playedAt?: number
): Promise<GameSummary | null> {
  const safeDuration = Math.round(durationSec);
  if (safeDuration < MIN_ABANDON_SECONDS) {
    return null;
  }

  const now = playedAt ?? Date.now();
  const dateKey = toLocalDateKey(now);
  const existing = (await getGameSummary(slug)) ?? createEmptyGameSummary(slug);

  // Abandonment records playtime without inflating totalPlays
  const summary: GameSummary = {
    ...existing,
    totalPlaytimeSec: existing.totalPlaytimeSec + safeDuration,
    lastPlayedAt: now,
  };

  const db = await getDB();
  if (!db) {
    const mem = getMemoryStore();
    mem.games.set(slug, safeClone(summary));
    const prevDaily = mem.dailyActivity.get(dateKey);
    if (prevDaily) {
      mem.dailyActivity.set(dateKey, {
        ...prevDaily,
        playtimeSec: prevDaily.playtimeSec + safeDuration,
      });
    }
    return summary;
  }

  try {
    const tx = db.transaction(['games', 'dailyActivity'], 'readwrite');
    await tx.objectStore('games').put(summary);
    const prevDaily = await tx.objectStore('dailyActivity').get(dateKey);
    if (prevDaily) {
      await tx.objectStore('dailyActivity').put({
        ...prevDaily,
        playtimeSec: prevDaily.playtimeSec + safeDuration,
      });
    }
    await tx.done;
  } catch {
    markMemoryFallback();
    const mem = getMemoryStore();
    mem.games.set(slug, safeClone(summary));
    const prevDaily = mem.dailyActivity.get(dateKey);
    if (prevDaily) {
      mem.dailyActivity.set(dateKey, {
        ...prevDaily,
        playtimeSec: prevDaily.playtimeSec + safeDuration,
      });
    }
  }
  return summary;
}

/**
 * Resets a single game's progress, best score, save state, and history while
 * preserving favourites, user preferences, and dailyActivity streak history.
 */
export async function resetGame(slug: string): Promise<void> {
  const db = await getDB();
  if (!db) {
    const mem = getMemoryStore();
    mem.games.delete(slug);
    mem.recentlyPlayed.delete(slug);
    mem.history = mem.history.filter((entry) => entry.slug !== slug);
    return;
  }

  try {
    const tx = db.transaction(['games', 'history', 'recentlyPlayed'], 'readwrite');
    await tx.objectStore('games').delete(slug);
    await tx.objectStore('recentlyPlayed').delete(slug);
    const idx = tx.objectStore('history').index('by-slug');
    let cursor = await idx.openCursor(IDBKeyRange.only(slug));
    while (cursor) {
      await cursor.delete();
      cursor = await cursor.continue();
    }
    await tx.done;
  } catch {
    markMemoryFallback();
    const mem = getMemoryStore();
    mem.games.delete(slug);
    mem.recentlyPlayed.delete(slug);
    mem.history = mem.history.filter((entry) => entry.slug !== slug);
  }
}

/**
 * Clears all 6 object stores, restores default preferences, and clears oa:theme.
 */
export async function resetAllData(): Promise<UserPreferences> {
  clearStoredTheme();
  const defaults: UserPreferences = {
    key: 'user',
    theme: 'dark',
    soundEnabled: true,
    musicEnabled: false,
    vibrationEnabled: true,
    defaultDifficulty: 'medium',
    language: 'en',
    updatedAt: Date.now(),
  };

  const mem = getMemoryStore();
  mem.games.clear();
  mem.history = [];
  mem.nextHistoryId = 1;
  mem.dailyActivity.clear();
  mem.favourites.clear();
  mem.recentlyPlayed.clear();
  mem.preferences = safeClone(defaults);

  const db = await getDB();
  if (db) {
    try {
      const tx = db.transaction(
        ['games', 'history', 'dailyActivity', 'favourites', 'recentlyPlayed', 'preferences'],
        'readwrite'
      );
      await Promise.all([
        tx.objectStore('games').clear(),
        tx.objectStore('history').clear(),
        tx.objectStore('dailyActivity').clear(),
        tx.objectStore('favourites').clear(),
        tx.objectStore('recentlyPlayed').clear(),
        tx.objectStore('preferences').clear(),
      ]);
      await tx.objectStore('preferences').put(defaults);
      await tx.done;
    } catch {
      markMemoryFallback();
    }
  }

  return defaults;
}
