import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { getGameMeta } from '@/core/catalog';
import { AppProvider } from '@/core/context/AppContext';
import * as AppContextModule from '@/core/context/AppContext';
import {
  hydrateAllData,
  resetDbForTests,
  saveGameState,
  type RecordCompletionResult,
} from '@/core/storage';
import type { GameProps, GameSaveState } from '@/core/types';
import { PlayPage } from '@/pages/PlayPage';
import { GameShell } from '../GameShell';

vi.mock('@/games/registry', () => ({
  hasGameModule: (slug: string) => slug === 'chess',
  loadGameModule: async (slug: string) => (slug === 'chess' ? HarnessGame : null),
  getLoadedModuleSlugs: () => ['chess'],
}));

vi.mock('@/core/offline', () => ({
  createOfflineManager: () => {
    const state = {
      isOnline: true,
      isStandalone: false,
      swRegistered: false,
      offlineReady: false,
      updateAvailable: false,
      canInstall: false,
      lastUpdateCheckAt: null,
      installOutcome: null,
    };
    return {
      getState: () => state,
      subscribe: (listener: (s: typeof state) => void) => {
        listener(state);
        return () => {};
      },
      start: () => () => {},
      checkForUpdates: async () => false,
      applyUpdate: async () => {},
      promptInstall: async () => 'unavailable' as const,
    };
  },
}));

// Test-only harness game component (never placed inside src/games/)
function HarnessGame({
  paused,
  difficulty,
  initialSaveState,
  onScoreChange,
  onSaveState,
  onGameEnd,
}: GameProps<{ step: number }>) {
  return (
    <div>
      <span data-testid="harness-paused">{paused ? 'paused' : 'playing'}</span>
      <span data-testid="harness-diff">{difficulty}</span>
      <span data-testid="harness-initial-step">
        {initialSaveState ? String(initialSaveState.state.step) : 'none'}
      </span>
      <button
        type="button"
        onClick={() => {
          onScoreChange(120, { moves: 3 });
          onSaveState({ step: 3 }, { score: 120, moves: 3 });
        }}
      >
        SaveProgress
      </button>
      <button
        type="button"
        onClick={() => {
          onGameEnd({ outcome: 'won', score: 250, moves: 5 });
          onGameEnd({ outcome: 'won', score: 999, moves: 9 });
        }}
      >
        DoubleEnd
      </button>
    </div>
  );
}

const CHESS_META = getGameMeta('chess')!;

function renderShell() {
  return render(
    <AppProvider>
      <GameShell meta={CHESS_META} GameComponent={HarnessGame} />
    </AppProvider>
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe('GameShell', () => {
  beforeEach(async () => {
    window.location.hash = '#/play/chess';
    await resetDbForTests();
  });

  it('debounces onSaveState by 500ms before persisting', async () => {
    renderShell();
    await waitFor(() => expect(screen.getByTestId('harness-paused')).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'SaveProgress' }));

    // Before 500ms debounce window: save must NOT be persisted yet
    await sleep(150);
    let data = await hydrateAllData();
    expect(data.summaries.find((s) => s.slug === 'chess')?.saveState ?? null).toBeNull();

    // After 500ms debounce window: save MUST be persisted
    await waitFor(
      async () => {
        data = await hydrateAllData();
        expect(data.summaries.find((s) => s.slug === 'chess')?.saveState?.state).toEqual({
          step: 3,
        });
      },
      { timeout: 1500 }
    );
  });

  it('flushes pending debounced save immediately on Back click', async () => {
    renderShell();
    await waitFor(() => expect(screen.getByTestId('harness-paused')).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'SaveProgress' }));
    // Click Back immediately before the 500ms debounce fires
    fireEvent.click(screen.getByRole('button', { name: 'Back to arcade' }));

    expect(window.location.hash).toBe('#/');
    await waitFor(
      async () => {
        const data = await hydrateAllData();
        expect(data.summaries.find((s) => s.slug === 'chess')?.saveState?.state).toEqual({
          step: 3,
        });
      },
      { timeout: 400 }
    );
  });

  it('flushes pending debounced save immediately on unmount', async () => {
    const view = renderShell();
    await waitFor(() => expect(screen.getByTestId('harness-paused')).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'SaveProgress' }));
    // Unmount immediately before the 500ms debounce fires
    view.unmount();

    await waitFor(
      async () => {
        const data = await hydrateAllData();
        expect(data.summaries.find((s) => s.slug === 'chess')?.saveState?.state).toEqual({
          step: 3,
        });
      },
      { timeout: 400 }
    );
  });

  it('toggles pause prop and overlay cleanly', async () => {
    renderShell();
    await waitFor(() => expect(screen.getByTestId('harness-paused').textContent).toBe('playing'));
    expect(screen.queryByTestId('pause-overlay')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Pause game' }));
    expect(screen.getByTestId('harness-paused').textContent).toBe('paused');
    expect(screen.getByTestId('pause-overlay')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
    expect(screen.getByTestId('harness-paused').textContent).toBe('playing');
    expect(screen.queryByTestId('pause-overlay')).toBeNull();
  });

  it('guards double onGameEnd so only one history row is recorded and savedState is cleared', async () => {
    renderShell();
    await waitFor(() => expect(screen.getByTestId('harness-paused')).toBeTruthy());

    // Create a persisted save first
    fireEvent.click(screen.getByRole('button', { name: 'SaveProgress' }));
    await waitFor(
      async () => {
        const d = await hydrateAllData();
        expect(d.summaries.find((s) => s.slug === 'chess')?.saveState?.state).toEqual({ step: 3 });
      },
      { timeout: 1500 }
    );

    // Fire double onGameEnd
    fireEvent.click(screen.getByRole('button', { name: 'DoubleEnd' }));
    expect(screen.getByTestId('game-end-overlay')).toBeTruthy();

    await waitFor(async () => {
      const data = await hydrateAllData();
      const chessHistory = data.history.filter((h) => h.slug === 'chess');
      expect(chessHistory).toHaveLength(1);
      expect(chessHistory[0].score).toBe(250);
      expect(data.summaries.find((s) => s.slug === 'chess')?.saveState).toBeNull();
    });
  });

  it('prompts ConfirmModal when switching difficulty with active progress', async () => {
    renderShell();
    await waitFor(() => expect(screen.getByTestId('harness-diff').textContent).toBe('medium'));

    fireEvent.click(screen.getByRole('button', { name: 'SaveProgress' }));

    fireEvent.click(screen.getByRole('button', { name: 'Hard difficulty' }));
    expect(screen.getByRole('alertdialog')).toBeTruthy();
    expect(screen.getByText('Start a new round?')).toBeTruthy();

    // Cancel keeps current difficulty
    fireEvent.click(screen.getByRole('button', { name: 'Keep Playing' }));
    expect(screen.getByTestId('harness-diff').textContent).toBe('medium');

    // Confirm switches difficulty
    fireEvent.click(screen.getByRole('button', { name: 'Hard difficulty' }));
    fireEvent.click(screen.getByTestId('confirm-modal-primary'));
    await waitFor(() => {
      expect(screen.getByTestId('harness-diff').textContent).toBe('hard');
    });
  });

  it('PlayPage waits for hydration before mounting GameShell and restores saved state on cold load', async () => {
    const saved: GameSaveState<{ step: number }> = {
      version: 1,
      savedAt: Date.now(),
      score: 77,
      moves: 4,
      difficulty: 'hard',
      mode: 'vs-ai',
      state: { step: 9 },
    };
    await saveGameState('chess', saved);

    render(
      <AppProvider>
        <PlayPage slug="chess" />
      </AppProvider>
    );

    // Must eventually hydrate and pass saved state into GameComponent (never mount with null!)
    await waitFor(() => {
      expect(screen.getByTestId('harness-initial-step').textContent).toBe('9');
      expect(screen.getByTestId('harness-diff').textContent).toBe('hard');
    });
  });

  it('ignores stale recordCompletion resolution after Play Again is clicked', async () => {
    let resolveCompletion!: (value: RecordCompletionResult) => void;
    const pendingCompletion = new Promise<RecordCompletionResult>((resolve) => {
      resolveCompletion = resolve;
    });

    const realUseApp = AppContextModule.useApp;
    const spy = vi.spyOn(AppContextModule, 'useApp').mockImplementation(() => {
      const ctx = realUseApp();
      return {
        ...ctx,
        recordCompletion: () => pendingCompletion,
      };
    });

    try {
      renderShell();
      await waitFor(() => expect(screen.getByTestId('harness-paused')).toBeTruthy());

      // Finish round 1 -> end overlay shows immediately while recordCompletion is pending
      fireEvent.click(screen.getByRole('button', { name: 'DoubleEnd' }));
      expect(screen.getByTestId('game-end-overlay')).toBeTruthy();

      // Player starts a new round BEFORE IndexedDB resolves
      fireEvent.click(screen.getByRole('button', { name: 'Play Again' }));
      expect(screen.queryByTestId('game-end-overlay')).toBeNull();

      // Now stale round 1 completion resolves
      const now = Date.now();
      await act(async () => {
        resolveCompletion({
          isNewBest: true,
          summary: {
            slug: 'chess',
            bestScore: 250,
            lastScore: 250,
            totalPlays: 1,
            totalWins: 1,
            totalLosses: 0,
            totalDraws: 0,
            totalPlaytimeSec: 10,
            highestUnlockedLevel: 1,
            lastPlayedAt: now,
            lastDifficulty: 'medium',
            lastMode: 'vs-ai',
            saveState: null,
          },
          historyEntry: {
            slug: 'chess',
            category: 'board',
            outcome: 'won',
            score: 250,
            durationSec: 10,
            difficulty: 'medium',
            mode: 'vs-ai',
            playedAt: now,
          },
          dailyActivity: {
            dateKey: '2026-12-29',
            plays: 1,
            wins: 1,
            playtimeSec: 10,
            gamesPlayed: ['chess'],
          },
          recent: {
            slug: 'chess',
            lastPlayedAt: now,
          },
        });
        await Promise.resolve();
      });

      // Stale end overlay MUST NOT reopen over the fresh round
      expect(screen.queryByTestId('game-end-overlay')).toBeNull();
    } finally {
      spy.mockRestore();
    }
  });
});
