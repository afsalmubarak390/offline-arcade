import { useMemo, useState } from 'react';
import {
  Download,
  Globe,
  Moon,
  Music,
  RefreshCw,
  RotateCcw,
  Settings as SettingsIcon,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Vibrate,
  Volume2,
} from 'lucide-react';
import { APP_VERSION, GAME_CATALOG, getGameMeta, searchGames } from '@/core/catalog';
import { useApp } from '@/core/context/AppContext';
import type { Difficulty } from '@/core/types';
import { BrandLogo } from '@/components/BrandLogo';
import { ConfirmModal } from '@/components/ConfirmModal';
import { GameIcon } from '@/components/icons';
import { InstallGuideModal } from '@/components/InstallGuideModal';
import { SearchBar } from '@/components/SearchBar';

function ToggleSwitch({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-45 ${
        checked ? 'border-accent bg-accent' : 'border-border-strong bg-elevated'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

export function SettingsPage() {
  const {
    preferences,
    summaries,
    offline,
    audio,
    haptics,
    updatePreferences,
    resetGame,
    resetAllData,
    checkForUpdates,
    promptInstall,
    pushToast,
  } = useApp();

  const [resetQuery, setResetQuery] = useState('');
  const [gameToReset, setGameToReset] = useState<string | null>(null);
  const [showResetAll, setShowResetAll] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  const vibrationSupported = haptics.isSupported();

  const resettableGames = useMemo(() => {
    const matches = searchGames(resetQuery);
    return matches.filter((game) => {
      const s = summaries[game.slug];
      if (resetQuery.trim()) return true;
      return Boolean(s && (s.totalPlays > 0 || s.bestScore !== null || s.saveState !== null));
    });
  }, [resetQuery, summaries]);

  const handleTestSound = () => {
    audio.unlock();
    audio.play('combo');
    if (!preferences.soundEnabled) {
      pushToast('Sound effects are currently muted.', 'info');
    } else {
      pushToast('Sound test played!', 'success', 1600);
    }
  };

  const handleCheckUpdates = async () => {
    setCheckingUpdate(true);
    try {
      const ok = await checkForUpdates(true);
      if (ok) {
        pushToast('Checked for offline updates.', 'info');
      } else if (!offline.isOnline) {
        pushToast('Connect to the internet to check for updates.', 'warning');
      } else {
        pushToast('You are on the latest available version.', 'success');
      }
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleInstallNow = async () => {
    if (offline.canInstall) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        pushToast('OFFLINE ARCADE installed!', 'success');
        return;
      }
    }
    setShowInstallGuide(true);
  };

  const handleConfirmResetGame = async () => {
    if (!gameToReset) return;
    const meta = getGameMeta(gameToReset);
    await resetGame(gameToReset);
    setGameToReset(null);
    pushToast(`Reset progress for ${meta?.title ?? gameToReset}.`, 'success');
  };

  const handleConfirmResetAll = async () => {
    await resetAllData();
    setShowResetAll(false);
    setResetQuery('');
    pushToast('All local data has been reset.', 'success');
  };

  const selectedResetMeta = gameToReset ? getGameMeta(gameToReset) : undefined;

  return (
    <div className="oa-page-in mx-auto max-w-3xl space-y-5 px-4 pb-10 pt-4 pt-safe sm:px-6 sm:pt-6">
      <header className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent/15 text-accent">
          <SettingsIcon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-xl font-black tracking-tight text-ink">Settings</h1>
          <p className="text-xs text-muted">Customize theme, audio, offline mode and local data</p>
        </div>
      </header>

      {/* Appearance */}
      <section className="rounded-3xl border border-border bg-card p-4 oa-card-shadow">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">Appearance</h2>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-elevated text-accent">
              {preferences.theme === 'dark' ? (
                <Moon className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4 text-warning" aria-hidden="true" />
              )}
            </span>
            <div>
              <p className="text-sm font-bold text-ink">Theme</p>
              <p className="text-xs text-muted">
                {preferences.theme === 'dark' ? 'Dark gaming theme' : 'Bright daylight theme'}
              </p>
            </div>
          </div>
          <div className="flex rounded-full border border-border bg-primary p-1" role="group" aria-label="Theme mode">
            <button
              type="button"
              onClick={() => void updatePreferences({ theme: 'dark' })}
              aria-pressed={preferences.theme === 'dark'}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                preferences.theme === 'dark' ? 'bg-accent text-white' : 'text-muted hover:text-ink'
              }`}
            >
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Dark</span>
            </button>
            <button
              type="button"
              onClick={() => void updatePreferences({ theme: 'light' })}
              aria-pressed={preferences.theme === 'light'}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                preferences.theme === 'light' ? 'bg-accent text-white' : 'text-muted hover:text-ink'
              }`}
            >
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Light</span>
            </button>
          </div>
        </div>
      </section>

      {/* Audio & Haptics */}
      <section className="space-y-4 rounded-3xl border border-border bg-card p-4 oa-card-shadow">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted">Audio &amp; Haptics</h2>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-elevated text-success">
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">Sound Effects</p>
              <p className="text-xs text-muted">Procedural Web Audio chimes and feedback</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTestSound}
              className="rounded-full border border-border bg-elevated px-2.5 py-1 text-[11px] font-bold text-ink transition-colors hover:bg-subtle active:scale-95"
            >
              Test
            </button>
            <ToggleSwitch
              checked={preferences.soundEnabled}
              onChange={(next) => void updatePreferences({ soundEnabled: next })}
              label="Toggle sound effects"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border pt-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-elevated text-accent-cyan">
              <Music className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">Ambient Music</p>
              <p className="text-xs text-muted">Gentle offline synth loop while playing</p>
            </div>
          </div>
          <ToggleSwitch
            checked={preferences.musicEnabled}
            onChange={(next) => void updatePreferences({ musicEnabled: next })}
            label="Toggle ambient music"
          />
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border pt-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-elevated text-warning">
              <Vibrate className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">Vibration &amp; Haptics</p>
              <p className="text-xs text-muted">
                {vibrationSupported
                  ? 'Tactile taps on wins, moves and combos'
                  : 'Vibration is not supported on this device/browser'}
              </p>
            </div>
          </div>
          <ToggleSwitch
            checked={preferences.vibrationEnabled && vibrationSupported}
            disabled={!vibrationSupported}
            onChange={(next) => void updatePreferences({ vibrationEnabled: next })}
            label="Toggle vibration"
          />
        </div>
      </section>

      {/* Gameplay */}
      <section className="space-y-4 rounded-3xl border border-border bg-card p-4 oa-card-shadow">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted">Gameplay</h2>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-ink">Default Difficulty</p>
            <p className="text-xs text-muted">Used when starting new games</p>
          </div>
          <div
            className="flex rounded-full border border-border bg-primary p-1"
            role="group"
            aria-label="Default difficulty"
          >
            {(['easy', 'medium', 'hard'] as Difficulty[]).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => void updatePreferences({ defaultDifficulty: level })}
                aria-pressed={preferences.defaultDifficulty === level}
                className={`rounded-full px-3 py-1 text-xs font-bold capitalize transition-colors ${
                  preferences.defaultDifficulty === level
                    ? 'bg-accent text-white'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border pt-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-elevated text-accent-cyan">
              <Globe className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">Language</p>
              <p className="text-xs text-muted">More languages planned for future updates</p>
            </div>
          </div>
          <select
            value={preferences.language}
            onChange={() => void updatePreferences({ language: 'en' })}
            aria-label="Language"
            className="rounded-xl border border-border bg-primary px-3 py-1.5 text-xs font-bold text-ink outline-none focus:border-accent"
          >
            <option value="en">English</option>
          </select>
        </div>
      </section>

      {/* Offline & Install */}
      <section className="space-y-3.5 rounded-3xl border border-border bg-card p-4 oa-card-shadow">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted">Offline &amp; Install</h2>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-primary/55 p-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck
              className={`h-5 w-5 shrink-0 ${
                offline.offlineReady ? 'text-success' : 'text-accent-cyan'
              }`}
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-bold text-ink">
                {offline.offlineReady
                  ? 'Offline cache ready'
                  : offline.swRegistered
                    ? 'Service worker registered'
                    : 'Local mode active'}
              </p>
              <p className="text-xs text-muted">
                {offline.isOnline ? 'Connected • All games execute locally' : 'Offline • Zero network needed'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleCheckUpdates()}
            disabled={!offline.isOnline || checkingUpdate}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-bold text-ink transition-colors hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Check Updates</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {offline.canInstall && !offline.isStandalone && (
            <button
              type="button"
              onClick={() => void handleInstallNow()}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-2.5 text-sm font-bold text-white transition-transform active:scale-[0.98]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Install App</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowInstallGuide(true)}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-border bg-elevated px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-subtle active:scale-[0.98]"
          >
            <Smartphone className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
            <span>Install Instructions</span>
          </button>
        </div>
      </section>

      {/* Data Management */}
      <section className="space-y-4 rounded-3xl border border-border bg-card p-4 oa-card-shadow">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted">Data Management</h2>
          <p className="mt-1 text-xs text-muted">
            Reset progress for an individual game or wipe all locally stored data.
          </p>
        </div>

        <SearchBar
          value={resetQuery}
          onChange={setResetQuery}
          placeholder="Search game to reset…"
          ariaLabel="Search game to reset"
        />

        {resettableGames.length > 0 ? (
          <ul className="max-h-56 divide-y divide-border overflow-y-auto rounded-2xl border border-border bg-primary/40">
            {resettableGames.map((meta) => {
              const s = summaries[meta.slug];
              return (
                <li
                  key={meta.slug}
                  className="flex items-center justify-between gap-2.5 px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg">
                      <GameIcon slug={meta.slug} className="h-full w-full" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-ink">{meta.title}</p>
                      <p className="text-[10px] text-muted tabular-nums">
                        {s ? `${s.totalPlays} plays • Best ${s.bestScore ?? '--'}` : 'No saved data'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setGameToReset(meta.slug)}
                    aria-label={`Reset ${meta.title} progress`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-bold text-danger transition-colors hover:bg-danger/10"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-2xl bg-primary/40 px-4 py-4 text-center text-xs text-muted">
            {resetQuery.trim()
              ? 'No games matched your filter.'
              : 'No games have saved progress yet.'}
          </p>
        )}

        <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-danger">Reset All Data</p>
            <p className="text-xs text-muted">
              Clears scores, saved games, favourites, streaks and preferences.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowResetAll(true)}
            data-testid="reset-all-data-btn"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-danger px-4 py-2.5 text-xs font-bold text-white transition-transform hover:bg-danger/90 active:scale-95"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Reset All Data</span>
          </button>
        </div>
      </section>

      {/* About */}
      <section className="rounded-3xl border border-border bg-card p-5 text-center oa-card-shadow">
        <div className="flex justify-center">
          <BrandLogo compact />
        </div>
        <p className="mt-3 text-xs font-bold text-accent-cyan tabular-nums">v{APP_VERSION}</p>
        <p className="mt-1 text-xs font-medium text-muted">
          {GAME_CATALOG.length} Games • 100% Local • Zero Tracking • No Ads
        </p>
      </section>

      {/* Modals */}
      <InstallGuideModal open={showInstallGuide} onClose={() => setShowInstallGuide(false)} />

      <ConfirmModal
        open={Boolean(gameToReset)}
        title={`Reset ${selectedResetMeta?.title ?? 'game'}?`}
        description="This clears this game's best score, saved progress and match history. Your favourites and daily streak remain untouched."
        confirmLabel="Reset Game"
        tone="danger"
        onConfirm={handleConfirmResetGame}
        onCancel={() => setGameToReset(null)}
      />

      <ConfirmModal
        open={showResetAll}
        title="Reset all arcade data?"
        description="This will erase all saved games, best scores, match history, favourites, daily streaks and settings stored on this device."
        confirmLabel="Continue"
        tone="danger"
        requireSecondStep
        secondStepTitle="Confirm permanent wipe"
        secondStepDescription="Last check: every score, save file and preference in OFFLINE ARCADE will be permanently deleted from this browser."
        secondStepConfirmLabel="Erase Everything"
        onConfirm={handleConfirmResetAll}
        onCancel={() => setShowResetAll(false)}
      />
    </div>
  );
}
