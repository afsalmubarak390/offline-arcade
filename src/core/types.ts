export type GameCategory = 'puzzle' | 'card' | 'board' | 'arcade' | 'memory-word';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type PlayMode = 'single' | 'vs-ai' | 'pass-and-play';
export type SupportedModes = 'single' | 'vs-ai' | 'pass-and-play' | 'both';
export type GameOrientation = 'portrait' | 'landscape' | 'any';
export type ThemeMode = 'dark' | 'light';
export type GameOutcome = 'won' | 'lost' | 'draw' | 'gameover';
export type SupportedLanguage = 'en';

export interface GameIconProps {
  className?: string;
  size?: number;
}

export type SoundPreset =
  | 'tap'
  | 'click'
  | 'move'
  | 'select'
  | 'swap'
  | 'place'
  | 'merge'
  | 'clear'
  | 'score'
  | 'combo'
  | 'card'
  | 'dice'
  | 'bounce'
  | 'capture'
  | 'invalid'
  | 'error'
  | 'hint'
  | 'win'
  | 'lose'
  | 'gameover'
  | 'draw'
  | 'levelup';

export type HapticPreset =
  | 'tap'
  | 'light'
  | 'medium'
  | 'heavy'
  | 'selection'
  | 'success'
  | 'warning'
  | 'error'
  | 'win'
  | 'lose'
  | 'gameover';

export interface AudioEngine {
  isEnabled: () => boolean;
  setEnabled: (enabled: boolean) => void;
  setMusicEnabled: (enabled: boolean) => void;
  isMusicEnabled: () => boolean;
  unlock: () => void;
  play: (preset: SoundPreset) => void;
  playTone: (frequencyHz: number, durationSec?: number, type?: OscillatorType, volume?: number) => void;
  setMusicPaused: (paused: boolean) => void;
  startMusic: () => void;
  stopMusic: () => void;
  dispose: () => void;
}

export interface HapticsEngine {
  isSupported: () => boolean;
  isEnabled: () => boolean;
  setEnabled: (enabled: boolean) => void;
  trigger: (preset: HapticPreset) => void;
  pulse: (pattern: number | number[]) => void;
  cancel: () => void;
}

export interface GameMetadata {
  slug: string;
  title: string;
  shortTitle?: string;
  category: GameCategory;
  description: string;
  rules: string[];
  controls: { touch: string; keyboard?: string };
  tags: string[];
  accentColor: string;
  scoreLabel?: string;
  lowerIsBetter?: boolean;
  supportsDifficulty: boolean;
  supportsLevels: boolean;
  maxLevels?: number;
  supportedModes: SupportedModes;
  orientation: GameOrientation;
  hasCanvas?: boolean;
  playerLabels?: [string, string];
}

export interface CategoryMeta {
  id: GameCategory;
  dir: 'puzzle' | 'cards' | 'board' | 'arcade' | 'memory-word';
  title: string;
  shortTitle: string;
  description: string;
  accentColor: string;
  gradient: [string, string];
}

export interface GameSaveState<TState = unknown> {
  version: number;
  savedAt: number;
  score: number;
  level?: number;
  moves?: number;
  elapsedSec?: number;
  difficulty: Difficulty;
  mode: PlayMode;
  state: TState;
}

export interface GameEndPayload {
  outcome: GameOutcome;
  score: number;
  level?: number;
  moves?: number;
  elapsedSec?: number;
  winnerLabel?: string;
  summary?: string;
  unlockedNextLevel?: boolean;
}

export interface ScoreUpdateMeta {
  moves?: number;
  level?: number;
  progressLabel?: string;
}

export interface GameProps<TState = unknown> {
  difficulty: Difficulty;
  mode: PlayMode;
  level: number;
  paused: boolean;
  restartSignal: number;
  initialSaveState: GameSaveState<TState> | null;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  theme: ThemeMode;
  audio: AudioEngine;
  haptics: HapticsEngine;
  onScoreChange: (score: number, meta?: ScoreUpdateMeta) => void;
  onGameEnd: (payload: GameEndPayload) => void;
  onSaveState: (
    state: TState | null,
    meta?: { score?: number; level?: number; moves?: number; elapsedSec?: number }
  ) => void;
  onPauseRequest: () => void;
}

export interface GameSummary {
  slug: string;
  bestScore: number | null;
  lastScore: number | null;
  totalPlays: number;
  totalWins: number;
  totalLosses: number;
  totalDraws: number;
  totalPlaytimeSec: number;
  highestUnlockedLevel: number;
  lastPlayedAt: number | null;
  lastDifficulty: Difficulty;
  lastMode: PlayMode;
  saveState: GameSaveState | null;
}

export interface HistoryEntry {
  id?: number;
  slug: string;
  category: GameCategory;
  outcome: GameOutcome;
  score: number;
  level?: number;
  moves?: number;
  durationSec: number;
  difficulty: Difficulty;
  mode: PlayMode;
  playedAt: number;
}

export interface DailyActivity {
  dateKey: string; // Local YYYY-MM-DD
  plays: number;
  wins: number;
  playtimeSec: number;
  gamesPlayed: string[];
}

export interface FavouriteEntry {
  slug: string;
  addedAt: number;
}

export interface RecentEntry {
  slug: string;
  lastPlayedAt: number;
}

export interface UserPreferences {
  key: 'user';
  theme: ThemeMode;
  soundEnabled: boolean;
  musicEnabled: boolean;
  vibrationEnabled: boolean;
  defaultDifficulty: Difficulty;
  language: SupportedLanguage;
  updatedAt: number;
}

export type AppRoute =
  | { name: 'home' }
  | { name: 'categories'; category?: GameCategory }
  | { name: 'favourites' }
  | { name: 'stats' }
  | { name: 'settings' }
  | { name: 'play'; slug: string }
  | { name: 'not-found'; hash: string };

export type ToastTone = 'info' | 'success' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
  durationMs: number;
}

export interface OfflineState {
  isOnline: boolean;
  isStandalone: boolean;
  swRegistered: boolean;
  offlineReady: boolean;
  updateAvailable: boolean;
  canInstall: boolean;
  lastUpdateCheckAt: number | null;
  installOutcome: 'accepted' | 'dismissed' | null;
}

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}
