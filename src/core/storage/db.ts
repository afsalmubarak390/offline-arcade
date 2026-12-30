import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  DailyActivity,
  FavouriteEntry,
  GameSummary,
  HistoryEntry,
  RecentEntry,
  UserPreferences,
} from '../types';

export const DB_NAME = 'offline-arcade-db';
export const DB_VERSION = 1;
export const HISTORY_MAX_ENTRIES = 2000;

export interface OfflineArcadeDB extends DBSchema {
  games: {
    key: string;
    value: GameSummary;
  };
  history: {
    key: number;
    value: HistoryEntry;
    indexes: { 'by-slug': string; 'by-playedAt': number };
  };
  dailyActivity: {
    key: string;
    value: DailyActivity;
  };
  favourites: {
    key: string;
    value: FavouriteEntry;
  };
  recentlyPlayed: {
    key: string;
    value: RecentEntry;
  };
  preferences: {
    key: 'user';
    value: UserPreferences;
  };
}

export interface MemoryStoreBundle {
  games: Map<string, GameSummary>;
  history: HistoryEntry[];
  nextHistoryId: number;
  dailyActivity: Map<string, DailyActivity>;
  favourites: Map<string, FavouriteEntry>;
  recentlyPlayed: Map<string, RecentEntry>;
  preferences: UserPreferences | null;
}

let dbPromise: Promise<IDBPDatabase<OfflineArcadeDB> | null> | null = null;
let activeDb: IDBPDatabase<OfflineArcadeDB> | null = null;
let usingMemoryFallback = false;
let forceMemoryFallback = false;

const memoryStore: MemoryStoreBundle = {
  games: new Map(),
  history: [],
  nextHistoryId: 1,
  dailyActivity: new Map(),
  favourites: new Map(),
  recentlyPlayed: new Map(),
  preferences: null,
};

function clearMemoryStore(): void {
  memoryStore.games.clear();
  memoryStore.history = [];
  memoryStore.nextHistoryId = 1;
  memoryStore.dailyActivity.clear();
  memoryStore.favourites.clear();
  memoryStore.recentlyPlayed.clear();
  memoryStore.preferences = null;
}

export function isUsingMemoryFallback(): boolean {
  return usingMemoryFallback;
}

export function getMemoryStore(): MemoryStoreBundle {
  return memoryStore;
}

export async function getDB(): Promise<IDBPDatabase<OfflineArcadeDB> | null> {
  if (forceMemoryFallback) {
    usingMemoryFallback = true;
    return null;
  }
  try {
    if (typeof indexedDB === 'undefined') {
      markMemoryFallback();
      return null;
    }
    if (!dbPromise) {
      const currentPromise: Promise<IDBPDatabase<OfflineArcadeDB> | null> = openDB<OfflineArcadeDB>(
        DB_NAME,
        DB_VERSION,
        {
          upgrade(db) {
            if (!db.objectStoreNames.contains('games')) {
              db.createObjectStore('games', { keyPath: 'slug' });
            }
            if (!db.objectStoreNames.contains('history')) {
              const historyStore = db.createObjectStore('history', {
                keyPath: 'id',
                autoIncrement: true,
              });
              historyStore.createIndex('by-slug', 'slug');
              historyStore.createIndex('by-playedAt', 'playedAt');
            }
            if (!db.objectStoreNames.contains('dailyActivity')) {
              db.createObjectStore('dailyActivity', { keyPath: 'dateKey' });
            }
            if (!db.objectStoreNames.contains('favourites')) {
              db.createObjectStore('favourites', { keyPath: 'slug' });
            }
            if (!db.objectStoreNames.contains('recentlyPlayed')) {
              db.createObjectStore('recentlyPlayed', { keyPath: 'slug' });
            }
            if (!db.objectStoreNames.contains('preferences')) {
              db.createObjectStore('preferences', { keyPath: 'key' });
            }
          },
        }
      )
        .then((db) => {
          if (dbPromise !== currentPromise) {
            try {
              db.close();
            } catch {
              // Ignore close errors on superseded handle
            }
            return null;
          }
          activeDb = db;
          usingMemoryFallback = false;
          return db;
        })
        .catch(() => {
          if (dbPromise === currentPromise) {
            markMemoryFallback();
          }
          return null;
        });
      dbPromise = currentPromise;
    }
    return dbPromise;
  } catch {
    markMemoryFallback();
    return null;
  }
}

export async function resetDbForTests(options?: { forceMemory?: boolean }): Promise<void> {
  const prevPromise = dbPromise;
  const prevActive = activeDb;
  dbPromise = null;
  activeDb = null;
  if (prevActive) {
    try {
      prevActive.close();
    } catch {
      // Ignore close errors during test teardown
    }
  }
  if (prevPromise) {
    try {
      const existing = await prevPromise;
      if (existing) {
        existing.close();
      }
    } catch {
      // Ignore rejected open during test teardown
    }
  }
  clearMemoryStore();
  forceMemoryFallback = Boolean(options?.forceMemory);
  usingMemoryFallback = forceMemoryFallback;
  if (!forceMemoryFallback) {
    await new Promise<void>((resolve) => {
      try {
        if (typeof indexedDB === 'undefined') {
          resolve();
          return;
        }
        const req = indexedDB.deleteDatabase(DB_NAME);
        req.onsuccess = () => resolve();
        req.onerror = () => resolve();
        req.onblocked = () => resolve();
      } catch {
        resolve();
      }
    });
  }
}

export function markMemoryFallback(): void {
  usingMemoryFallback = true;
  if (activeDb) {
    try {
      activeDb.close();
    } catch {
      // Ignore close errors while switching to memory fallback
    }
    activeDb = null;
  }
  dbPromise = null;
}
