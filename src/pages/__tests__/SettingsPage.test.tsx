import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AppProvider } from '@/core/context/AppContext';
import {
  hydrateAllData,
  recordCompletion,
  resetDbForTests,
  toggleFavourite,
} from '@/core/storage';
import { THEME_STORAGE_KEY } from '@/core/theme';
import { SettingsPage } from '../SettingsPage';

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

function renderSettings() {
  return render(
    <AppProvider>
      <SettingsPage />
    </AppProvider>
  );
}

describe('SettingsPage', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    document.documentElement.classList.add('dark');
    await resetDbForTests();
  });

  it('flips .dark class and oa:theme localStorage when toggling theme', async () => {
    renderSettings();

    const lightBtn = screen.getByRole('button', { name: 'Light' });
    fireEvent.click(lightBtn);

    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(false);
      expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    });

    const darkBtn = screen.getByRole('button', { name: 'Dark' });
    fireEvent.click(darkBtn);

    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(true);
      expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    });
  });

  it('protects Reset All Data with 2-step confirmation (cancel step 1 preserves, confirm step 2 wipes)', async () => {
    await toggleFavourite('chess');
    await recordCompletion({
      slug: '2048',
      payload: { outcome: 'won', score: 2048 },
      difficulty: 'medium',
      mode: 'single',
      level: 1,
      durationSec: 120,
    });

    renderSettings();

    // Open Reset All modal and verify step 1
    fireEvent.click(screen.getByTestId('reset-all-data-btn'));
    expect(screen.getByRole('alertdialog')).toBeTruthy();
    expect(screen.getByText('Reset all arcade data?')).toBeTruthy();

    // Cancel on step 1 -> data MUST remain intact
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    let data = await hydrateAllData();
    expect(data.favourites).toHaveLength(1);
    expect(data.history).toHaveLength(1);

    // Reopen -> advance to step 2 -> confirm permanent wipe
    fireEvent.click(screen.getByTestId('reset-all-data-btn'));
    fireEvent.click(screen.getByTestId('confirm-modal-primary')); // "Continue"

    await waitFor(() => {
      expect(screen.getByText('Confirm permanent wipe')).toBeTruthy();
    });

    fireEvent.click(screen.getByTestId('confirm-modal-primary')); // "Erase Everything"

    await waitFor(async () => {
      data = await hydrateAllData();
      expect(data.favourites).toHaveLength(0);
      expect(data.history).toHaveLength(0);
      expect(data.summaries).toHaveLength(0);
      expect(data.preferences.theme).toBe('dark');
    });
  });
});
