export {
  DB_NAME,
  DB_VERSION,
  HISTORY_MAX_ENTRIES,
  getDB,
  isUsingMemoryFallback,
  resetDbForTests,
} from './db';
export type { OfflineArcadeDB } from './db';

export {
  MIN_ABANDON_SECONDS,
  createDefaultPreferences,
  createEmptyGameSummary,
  getGameSummary,
  getPreferences,
  hydrateAllData,
  recordAbandon,
  recordCompletion,
  resetAllData,
  resetGame,
  saveGameState,
  savePreferences,
  toggleFavourite,
  touchRecentlyPlayed,
} from './repositories';
export type {
  HydratedStorageData,
  RecordCompletionInput,
  RecordCompletionResult,
} from './repositories';
