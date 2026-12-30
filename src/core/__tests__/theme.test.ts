import { beforeEach, describe, expect, it } from 'vitest';
import {
  applyTheme,
  clearStoredTheme,
  DARK_THEME_COLOR,
  LIGHT_THEME_COLOR,
  readStoredTheme,
  THEME_STORAGE_KEY,
  toggleTheme,
} from '../theme';

describe('theme', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.className = 'dark';
    document.head.innerHTML = '<meta name="theme-color" content="#101114" />';
  });

  it('defaults to dark when storage is empty or invalid', () => {
    expect(readStoredTheme()).toBe('dark');
    window.localStorage.setItem(THEME_STORAGE_KEY, 'neon');
    expect(readStoredTheme()).toBe('dark');
  });

  it('applies light and dark classes, colorScheme, theme-color meta, and localStorage', () => {
    applyTheme('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe('light');
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe(
      LIGHT_THEME_COLOR
    );
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(readStoredTheme()).toBe('light');

    applyTheme('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe('dark');
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe(
      DARK_THEME_COLOR
    );
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('toggles and clears stored theme', () => {
    expect(toggleTheme('dark')).toBe('light');
    expect(readStoredTheme()).toBe('light');
    expect(toggleTheme('light')).toBe('dark');
    clearStoredTheme();
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });
});
