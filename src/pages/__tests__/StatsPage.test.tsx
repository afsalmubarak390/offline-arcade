import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { AppProvider } from '@/core/context/AppContext';
import { resetDbForTests } from '@/core/storage';
import { StatsPage } from '../StatsPage';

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

describe('StatsPage', () => {
  beforeEach(async () => {
    await resetDbForTests();
  });

  it('renders clean empty state with 41 available, 0 played, and zero NaN/Infinity values', async () => {
    const { container } = render(
      <AppProvider>
        <StatsPage />
      </AppProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('41')).toBeTruthy();
    });
    expect(screen.getByText(/\/ 41/)).toBeTruthy();
    expect(screen.getByText('Start building your arcade stats')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Play Your First Game/i })).toBeTruthy();

    // Verify zero NaN or Infinity in visible text
    const text = container.textContent ?? '';
    expect(text).not.toMatch(/\bNaN\b/);
    expect(text).not.toMatch(/\bInfinity\b/);

    // Verify zero NaN or Infinity inside any SVG attribute
    const svgs = container.querySelectorAll('svg');
    expect(svgs.length).toBeGreaterThanOrEqual(3);
    for (const svg of svgs) {
      const html = svg.outerHTML;
      expect(html).not.toContain('NaN');
      expect(html).not.toContain('Infinity');
    }
  });
});
