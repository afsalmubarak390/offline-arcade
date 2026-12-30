import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GAME_CATALOG } from '@/core/catalog';
import { AppProvider } from '@/core/context/AppContext';
import { resetDbForTests } from '@/core/storage';
import { HomePage } from '../HomePage';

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

function renderHome() {
  return render(
    <AppProvider>
      <HomePage />
    </AppProvider>
  );
}

describe('HomePage', () => {
  beforeEach(async () => {
    window.location.hash = '#/';
    await resetDbForTests();
  });

  it('renders all 41 games from the catalog', async () => {
    renderHome();
    await waitFor(() => {
      const cards = screen.getAllByTestId(/^game-card-/);
      expect(cards).toHaveLength(41);
    });
    expect(GAME_CATALOG).toHaveLength(41);
  });

  it('filters games with live search and handles empty results with Clear search', async () => {
    renderHome();
    const input = screen.getByRole('searchbox', { name: 'Search games' });

    fireEvent.change(input, { target: { value: 'chess' } });
    await waitFor(() => {
      expect(screen.getAllByTestId(/^game-card-/)).toHaveLength(1);
    });
    expect(screen.getByTestId('game-card-chess')).toBeTruthy();

    fireEvent.change(input, { target: { value: 'zzznomatch' } });
    await waitFor(() => {
      expect(screen.getByText('No matching games found')).toBeTruthy();
    });
    expect(screen.queryAllByTestId(/^game-card-/)).toHaveLength(0);

    const clearButtons = screen.getAllByRole('button', { name: 'Clear search' });
    expect(clearButtons.length).toBeGreaterThanOrEqual(2);
    fireEvent.click(clearButtons[clearButtons.length - 1]);
    await waitFor(() => {
      expect(screen.getAllByTestId(/^game-card-/)).toHaveLength(41);
    });
  });

  it('filters games by category pill (Cards -> 4)', async () => {
    renderHome();
    const cardPill = screen.getByRole('button', { name: /Cards \(4\)/i });
    fireEvent.click(cardPill);

    await waitFor(() => {
      expect(screen.getAllByTestId(/^game-card-/)).toHaveLength(4);
    });
    expect(cardPill.getAttribute('aria-pressed')).toBe('true');
  });

  it('toggles favourite via heart button without navigating to #/play/...', async () => {
    renderHome();
    const favButton = await screen.findByTestId('fav-toggle-2048');
    expect(favButton.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(favButton);

    await waitFor(() => {
      expect(screen.getAllByTestId('fav-toggle-2048')[0].getAttribute('aria-pressed')).toBe('true');
    });
    expect(window.location.hash).toBe('#/');
    expect(screen.getByText('Favourite Games')).toBeTruthy();
  });
});
