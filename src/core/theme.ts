import type { ThemeMode } from './types';

export const THEME_STORAGE_KEY = 'oa:theme';
export const DARK_THEME_COLOR = '#101114';
export const LIGHT_THEME_COLOR = '#F4F5F8';

export function readStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return raw === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function getThemeColor(theme: ThemeMode): string {
  return theme === 'light' ? LIGHT_THEME_COLOR : DARK_THEME_COLOR;
}

export function applyTheme(theme: ThemeMode, persist = true): void {
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    } else {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    }

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', getThemeColor(theme));
    }
  }

  if (persist && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage quota or private-browsing errors
    }
  }
}

export function clearStoredTheme(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(THEME_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function toggleTheme(current: ThemeMode): ThemeMode {
  const next: ThemeMode = current === 'dark' ? 'light' : 'dark';
  applyTheme(next, true);
  return next;
}
