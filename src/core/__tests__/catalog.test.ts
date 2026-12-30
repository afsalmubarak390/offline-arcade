import { describe, expect, it } from 'vitest';
import {
  APP_VERSION,
  CATEGORY_DIR_MAP,
  CATEGORY_META,
  EXPECTED_GAME_SLUGS,
  GAME_CATALOG,
  getCategoryMeta,
  getGameMeta,
  getGamesByCategory,
  searchGames,
} from '../catalog';

describe('catalog', () => {
  it('defines exactly 41 canonical unique games matching EXPECTED_GAME_SLUGS', () => {
    expect(EXPECTED_GAME_SLUGS).toHaveLength(41);
    expect(GAME_CATALOG).toHaveLength(41);

    const uniqueSlugs = new Set(EXPECTED_GAME_SLUGS);
    expect(uniqueSlugs.size).toBe(41);

    GAME_CATALOG.forEach((game, idx) => {
      expect(game.slug).toBe(EXPECTED_GAME_SLUGS[idx]);
      expect(game.title.length).toBeGreaterThan(0);
      expect(game.description.length).toBeGreaterThan(10);
      expect(game.rules.length).toBeGreaterThanOrEqual(2);
      expect(game.controls.touch.length).toBeGreaterThan(0);
      expect(game.accentColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
    });
  });

  it('matches exact per-category counts (12 / 4 / 11 / 9 / 5)', () => {
    expect(getGamesByCategory('puzzle')).toHaveLength(12);
    expect(getGamesByCategory('card')).toHaveLength(4);
    expect(getGamesByCategory('board')).toHaveLength(11);
    expect(getGamesByCategory('arcade')).toHaveLength(9);
    expect(getGamesByCategory('memory-word')).toHaveLength(5);
  });

  it('maps card category to cards directory and exports APP_VERSION', () => {
    expect(CATEGORY_DIR_MAP.card).toBe('cards');
    expect(getCategoryMeta('card')?.dir).toBe('cards');
    expect(CATEGORY_META).toHaveLength(5);
    expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+/);
  });

  it('enforces key game metadata rules and zero Uno trademarks', () => {
    const colorCards = getGameMeta('color-cards');
    expect(colorCards).toBeDefined();
    expect(colorCards?.supportedModes).toBe('both');
    const serialized = JSON.stringify(colorCards);
    expect(serialized).not.toMatch(/\buno\b/i);
    expect(serialized).not.toMatch(/\bmattel\b/i);

    expect(getGameMeta('hearts')?.lowerIsBetter).toBe(true);
    expect(getGameMeta('archery')?.supportedModes).toBe('single');
    expect(getGameMeta('color-lines')?.description.toLowerCase()).toContain('connect');
    expect(getGameMeta('pointers')?.tags).toContain('arrows');
    expect(getGameMeta('block-burst')?.tags).toContain('8x8');
    expect(getGameMeta('wooden-blocks')?.tags).toContain('9x9');
    expect(getGameMeta('number-merge')?.tags).toContain('5x7');
  });

  it('searches across titles, tags, descriptions and filters by category', () => {
    expect(searchGames('')).toHaveLength(41);
    expect(searchGames('sudoku').map((g) => g.slug)).toContain('sudoku');
    expect(searchGames('sudoku').map((g) => g.slug)).toContain('petdoku');
    expect(searchGames('arrows', 'puzzle').map((g) => g.slug)).toEqual(['pointers']);
    expect(searchGames('chess', 'arcade')).toHaveLength(0);
    expect(searchGames('nonexistent-xyz-game')).toHaveLength(0);
  });
});
