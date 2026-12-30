import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createAudioEngine } from '../audio';
import { createHapticsEngine } from '../haptics';
import { createOfflineManager, type OfflineManager } from '../offline';
import {
  createDefaultPreferences,
  hydrateAllData,
  recordAbandon as repoRecordAbandon,
  recordCompletion as repoRecordCompletion,
  resetAllData as repoResetAllData,
  resetGame as repoResetGame,
  saveGameState as repoSaveGameState,
  savePreferences as repoSavePreferences,
  toggleFavourite as repoToggleFavourite,
  touchRecentlyPlayed as repoTouchRecentlyPlayed,
  type RecordCompletionInput,
  type RecordCompletionResult,
} from '../storage';
import { applyTheme, readStoredTheme } from '../theme';
import type {
  AudioEngine,
  DailyActivity,
  Difficulty,
  FavouriteEntry,
  GameSaveState,
  GameSummary,
  HapticsEngine,
  HistoryEntry,
  OfflineState,
  PlayMode,
  RecentEntry,
  ToastItem,
  ToastTone,
  UserPreferences,
} from '../types';

export interface AppContextValue {
  hydrated: boolean;
  preferences: UserPreferences;
  summaries: Record<string, GameSummary>;
  history: HistoryEntry[];
  dailyActivity: DailyActivity[];
  favourites: FavouriteEntry[];
  favouriteSet: ReadonlySet<string>;
  recentlyPlayed: RecentEntry[];
  toasts: ToastItem[];
  offline: OfflineState;
  audio: AudioEngine;
  haptics: HapticsEngine;
  updatePreferences: (patch: Partial<Omit<UserPreferences, 'key' | 'updatedAt'>>) => Promise<void>;
  toggleFavourite: (slug: string) => Promise<boolean>;
  isFavourite: (slug: string) => boolean;
  getSummary: (slug: string) => GameSummary | undefined;
  saveGameState: (slug: string, saveState: GameSaveState | null) => Promise<GameSummary>;
  touchRecentlyPlayed: (slug: string, difficulty: Difficulty, mode: PlayMode) => Promise<void>;
  recordCompletion: (input: RecordCompletionInput) => Promise<RecordCompletionResult>;
  recordAbandon: (slug: string, durationSec: number) => Promise<void>;
  resetGame: (slug: string) => Promise<void>;
  resetAllData: () => Promise<void>;
  pushToast: (message: string, tone?: ToastTone, durationMs?: number) => void;
  dismissToast: (id: string) => void;
  checkForUpdates: (force?: boolean) => Promise<boolean>;
  applyUpdate: () => Promise<void>;
  promptInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
}

const AppContext = createContext<AppContextValue | null>(null);

let toastSeq = 1;

export function AppProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [preferences, setPreferences] = useState<UserPreferences>(() => ({
    ...createDefaultPreferences(),
    theme: readStoredTheme(),
  }));
  const [summaries, setSummaries] = useState<Record<string, GameSummary>>({});
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [dailyActivity, setDailyActivity] = useState<DailyActivity[]>([]);
  const [favourites, setFavourites] = useState<FavouriteEntry[]>([]);
  const [recentlyPlayed, setRecentlyPlayed] = useState<RecentEntry[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Ref-stabilized singleton engines so child game components never churn effects
  const audioRef = useRef<AudioEngine | null>(null);
  if (!audioRef.current) {
    audioRef.current = createAudioEngine(preferences.soundEnabled, preferences.musicEnabled);
  }
  const hapticsRef = useRef<HapticsEngine | null>(null);
  if (!hapticsRef.current) {
    hapticsRef.current = createHapticsEngine(preferences.vibrationEnabled);
  }
  const offlineRef = useRef<OfflineManager | null>(null);
  if (!offlineRef.current) {
    offlineRef.current = createOfflineManager();
  }

  const [offline, setOffline] = useState<OfflineState>(() => offlineRef.current!.getState());
  const toastTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, tone: ToastTone = 'info', durationMs = 2800) => {
      const id = `toast-${toastSeq++}`;
      const entry: ToastItem = { id, message, tone, durationMs };
      setToasts((prev) => [...prev.slice(-2), entry]);
      const timer = setTimeout(() => {
        dismissToast(id);
      }, durationMs);
      toastTimersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  // Hydrate persisted state from IndexedDB on mount
  useEffect(() => {
    let active = true;
    void hydrateAllData().then((data) => {
      if (!active) return;
      const summaryMap: Record<string, GameSummary> = {};
      for (const s of data.summaries) {
        summaryMap[s.slug] = s;
      }
      setSummaries(summaryMap);
      setHistory(data.history);
      setDailyActivity(data.dailyActivity);
      setFavourites(data.favourites);
      setRecentlyPlayed(data.recentlyPlayed);
      setPreferences(data.preferences);
      applyTheme(data.preferences.theme, true);
      audioRef.current?.setEnabled(data.preferences.soundEnabled);
      audioRef.current?.setMusicEnabled(data.preferences.musicEnabled);
      hapticsRef.current?.setEnabled(data.preferences.vibrationEnabled);
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Subscribe to offline / SW manager
  useEffect(() => {
    const manager = offlineRef.current!;
    const unsubscribe = manager.subscribe(setOffline);
    const stop = manager.start();
    return () => {
      unsubscribe();
      stop();
    };
  }, []);

  // Sync theme / audio / haptics when preferences change
  useEffect(() => {
    applyTheme(preferences.theme, true);
    audioRef.current?.setEnabled(preferences.soundEnabled);
    audioRef.current?.setMusicEnabled(preferences.musicEnabled);
    hapticsRef.current?.setEnabled(preferences.vibrationEnabled);
  }, [
    preferences.theme,
    preferences.soundEnabled,
    preferences.musicEnabled,
    preferences.vibrationEnabled,
  ]);

  // Cleanup audio and toast timers on unmount
  useEffect(() => {
    const timers = toastTimersRef.current;
    const audio = audioRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
      audio?.dispose();
    };
  }, []);

  const updatePreferences = useCallback(
    async (patch: Partial<Omit<UserPreferences, 'key' | 'updatedAt'>>) => {
      const next = await repoSavePreferences(patch);
      setPreferences(next);
    },
    []
  );

  const toggleFavourite = useCallback(async (slug: string) => {
    const nowFav = await repoToggleFavourite(slug);
    setFavourites((prev) => {
      if (nowFav) {
        const filtered = prev.filter((f) => f.slug !== slug);
        return [{ slug, addedAt: Date.now() }, ...filtered];
      }
      return prev.filter((f) => f.slug !== slug);
    });
    return nowFav;
  }, []);

  const favouriteSet = useMemo<ReadonlySet<string>>(
    () => new Set(favourites.map((f) => f.slug)),
    [favourites]
  );

  const isFavourite = useCallback((slug: string) => favouriteSet.has(slug), [favouriteSet]);

  const getSummary = useCallback((slug: string) => summaries[slug], [summaries]);

  const saveGameState = useCallback(async (slug: string, saveState: GameSaveState | null) => {
    const updated = await repoSaveGameState(slug, saveState);
    setSummaries((prev) => ({ ...prev, [slug]: updated }));
    setRecentlyPlayed((prev) => {
      const filtered = prev.filter((r) => r.slug !== slug);
      return [{ slug, lastPlayedAt: updated.lastPlayedAt ?? Date.now() }, ...filtered];
    });
    return updated;
  }, []);

  const touchRecentlyPlayed = useCallback(
    async (slug: string, difficulty: Difficulty, mode: PlayMode) => {
      const { summary, recent } = await repoTouchRecentlyPlayed(slug, difficulty, mode);
      setSummaries((prev) => ({ ...prev, [slug]: summary }));
      setRecentlyPlayed((prev) => [recent, ...prev.filter((r) => r.slug !== slug)]);
    },
    []
  );

  const recordCompletion = useCallback(async (input: RecordCompletionInput) => {
    const result = await repoRecordCompletion(input);
    setSummaries((prev) => ({ ...prev, [input.slug]: result.summary }));
    setHistory((prev) => [result.historyEntry, ...prev].slice(0, 2000));
    setRecentlyPlayed((prev) => [
      result.recent,
      ...prev.filter((r) => r.slug !== input.slug),
    ]);
    setDailyActivity((prev) => {
      const idx = prev.findIndex((d) => d.dateKey === result.dailyActivity.dateKey);
      if (idx === -1) return [...prev, result.dailyActivity];
      const next = [...prev];
      next[idx] = result.dailyActivity;
      return next;
    });
    return result;
  }, []);

  const recordAbandon = useCallback(async (slug: string, durationSec: number) => {
    const updated = await repoRecordAbandon(slug, durationSec);
    if (!updated) return;
    setSummaries((prev) => ({ ...prev, [slug]: updated }));
  }, []);

  const resetGame = useCallback(async (slug: string) => {
    await repoResetGame(slug);
    setSummaries((prev) => {
      const next = { ...prev };
      delete next[slug];
      return next;
    });
    setRecentlyPlayed((prev) => prev.filter((r) => r.slug !== slug));
    setHistory((prev) => prev.filter((h) => h.slug !== slug));
  }, []);

  const resetAllData = useCallback(async () => {
    const defaults = await repoResetAllData();
    setSummaries({});
    setHistory([]);
    setDailyActivity([]);
    setFavourites([]);
    setRecentlyPlayed([]);
    setPreferences(defaults);
    applyTheme(defaults.theme, true);
  }, []);

  const checkForUpdates = useCallback((force = false) => {
    return offlineRef.current!.checkForUpdates(force);
  }, []);

  const applyUpdate = useCallback(() => {
    return offlineRef.current!.applyUpdate();
  }, []);

  const promptInstall = useCallback(() => {
    return offlineRef.current!.promptInstall();
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      preferences,
      summaries,
      history,
      dailyActivity,
      favourites,
      favouriteSet,
      recentlyPlayed,
      toasts,
      offline,
      audio: audioRef.current!,
      haptics: hapticsRef.current!,
      updatePreferences,
      toggleFavourite,
      isFavourite,
      getSummary,
      saveGameState,
      touchRecentlyPlayed,
      recordCompletion,
      recordAbandon,
      resetGame,
      resetAllData,
      pushToast,
      dismissToast,
      checkForUpdates,
      applyUpdate,
      promptInstall,
    }),
    [
      hydrated,
      preferences,
      summaries,
      history,
      dailyActivity,
      favourites,
      favouriteSet,
      recentlyPlayed,
      toasts,
      offline,
      updatePreferences,
      toggleFavourite,
      isFavourite,
      getSummary,
      saveGameState,
      touchRecentlyPlayed,
      recordCompletion,
      recordAbandon,
      resetGame,
      resetAllData,
      pushToast,
      dismissToast,
      checkForUpdates,
      applyUpdate,
      promptInstall,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside <AppProvider>');
  }
  return ctx;
}
