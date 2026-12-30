import type { BeforeInstallPromptEvent, OfflineState } from './types';

const UPDATE_CHECK_THROTTLE_MS = 15 * 60 * 1000;

export interface OfflineManager {
  getState: () => OfflineState;
  subscribe: (listener: (state: OfflineState) => void) => () => void;
  start: () => () => void;
  checkForUpdates: (force?: boolean) => Promise<boolean>;
  applyUpdate: () => Promise<void>;
  promptInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const displayStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone = Boolean(
    (window.navigator as Navigator & { standalone?: boolean }).standalone
  );
  return displayStandalone || iosStandalone;
}

export function createOfflineManager(): OfflineManager {
  let state: OfflineState = {
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    isStandalone: detectStandalone(),
    swRegistered: false,
    offlineReady: false,
    updateAvailable: false,
    canInstall: false,
    lastUpdateCheckAt: null,
    installOutcome: null,
  };

  const listeners = new Set<(next: OfflineState) => void>();
  let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
  let swRegistration: ServiceWorkerRegistration | null = null;
  let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
  let started = false;

  function emit(patch: Partial<OfflineState>): void {
    state = { ...state, ...patch };
    for (const listener of listeners) {
      listener(state);
    }
  }

  async function checkForUpdates(force = false): Promise<boolean> {
    if (!swRegistration) return false;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
    const now = Date.now();
    if (
      !force &&
      state.lastUpdateCheckAt !== null &&
      now - state.lastUpdateCheckAt < UPDATE_CHECK_THROTTLE_MS
    ) {
      return false;
    }
    emit({ lastUpdateCheckAt: now });
    try {
      await swRegistration.update();
      return true;
    } catch {
      return false;
    }
  }

  async function applyUpdate(): Promise<void> {
    if (updateSWFn) {
      await updateSWFn(true);
    } else if (typeof window !== 'undefined') {
      window.location.reload();
    }
  }

  async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
    if (!deferredInstallPrompt) return 'unavailable';
    try {
      await deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      emit({
        canInstall: false,
        installOutcome: choice.outcome,
        isStandalone: choice.outcome === 'accepted' ? true : state.isStandalone,
      });
      return choice.outcome;
    } catch {
      return 'unavailable';
    }
  }

  function start(): () => void {
    if (started || typeof window === 'undefined') {
      return () => {};
    }
    started = true;

    const handleOnline = () => {
      emit({ isOnline: true });
      void checkForUpdates(false);
    };
    const handleOffline = () => {
      emit({ isOnline: false });
    };
    const handleBeforeInstall = (evt: Event) => {
      evt.preventDefault();
      deferredInstallPrompt = evt as BeforeInstallPromptEvent;
      emit({ canInstall: true });
    };
    const handleAppInstalled = () => {
      deferredInstallPrompt = null;
      emit({ canInstall: false, isStandalone: true, installOutcome: 'accepted' });
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void checkForUpdates(false);
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    document.addEventListener('visibilitychange', handleVisibility);

    // Dynamically import virtual:pwa-register so unit tests in jsdom work seamlessly
    void import('virtual:pwa-register')
      .then(({ registerSW }) => {
        updateSWFn = registerSW({
          immediate: true,
          onOfflineReady() {
            emit({ offlineReady: true, swRegistered: true });
          },
          onNeedRefresh() {
            emit({ updateAvailable: true, swRegistered: true });
          },
          onRegisteredSW(_swUrl, registration) {
            swRegistration = registration ?? null;
            emit({ swRegistered: Boolean(registration) });
            if (registration && navigator.onLine) {
              emit({ lastUpdateCheckAt: Date.now() });
            }
          },
          onRegisterError() {
            emit({ swRegistered: false });
          },
        });
      })
      .catch(() => {
        // virtual:pwa-register is unavailable during unit tests or dev without SW
      });

    return () => {
      started = false;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      listener(state);
      return () => {
        listeners.delete(listener);
      };
    },
    start,
    checkForUpdates,
    applyUpdate,
    promptInstall,
  };
}
