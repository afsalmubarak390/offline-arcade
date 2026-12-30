import { describe, expect, it } from 'vitest';
import { buildHash, isPlayRoute, parseHashRoute } from '../router';

describe('router', () => {
  it('parses top-level tabs and defaults empty hash to home', () => {
    expect(parseHashRoute('')).toEqual({ name: 'home' });
    expect(parseHashRoute('#')).toEqual({ name: 'home' });
    expect(parseHashRoute('#/')).toEqual({ name: 'home' });
    expect(parseHashRoute('#/categories')).toEqual({ name: 'categories' });
    expect(parseHashRoute('#/categories/board')).toEqual({ name: 'categories', category: 'board' });
    expect(parseHashRoute('#/favourites')).toEqual({ name: 'favourites' });
    expect(parseHashRoute('#/favorites')).toEqual({ name: 'favourites' });
    expect(parseHashRoute('#/stats')).toEqual({ name: 'stats' });
    expect(parseHashRoute('#/statistics')).toEqual({ name: 'stats' });
    expect(parseHashRoute('#/settings')).toEqual({ name: 'settings' });
  });

  it('parses valid play routes and rejects unknown slugs or categories', () => {
    const playRoute = parseHashRoute('#/play/2048');
    expect(playRoute).toEqual({ name: 'play', slug: '2048' });
    expect(isPlayRoute(playRoute)).toBe(true);

    expect(parseHashRoute('#/play/does-not-exist').name).toBe('not-found');
    expect(parseHashRoute('#/categories/invalid').name).toBe('not-found');
    expect(parseHashRoute('#/unknown/page').name).toBe('not-found');
    expect(isPlayRoute({ name: 'home' })).toBe(false);
  });

  it('returns not-found instead of throwing URIError on malformed hashes', () => {
    expect(parseHashRoute('#/play/%E0%A4%A')).toEqual({
      name: 'not-found',
      hash: '#/play/%E0%A4%A',
    });
    expect(parseHashRoute('#/categories/%ZZ')).toEqual({
      name: 'not-found',
      hash: '#/categories/%ZZ',
    });
    expect(parseHashRoute('#/play/%')).toEqual({
      name: 'not-found',
      hash: '#/play/%',
    });
  });

  it('strips query parameters and trailing slashes', () => {
    expect(parseHashRoute('#/play/chess/?ref=home')).toEqual({ name: 'play', slug: 'chess' });
    expect(parseHashRoute('#/categories/memory-word/')).toEqual({
      name: 'categories',
      category: 'memory-word',
    });
  });

  it('builds canonical hash strings', () => {
    expect(buildHash({ name: 'home' })).toBe('#/');
    expect(buildHash({ name: 'categories' })).toBe('#/categories');
    expect(buildHash({ name: 'categories', category: 'card' })).toBe('#/categories/card');
    expect(buildHash({ name: 'favourites' })).toBe('#/favourites');
    expect(buildHash({ name: 'stats' })).toBe('#/stats');
    expect(buildHash({ name: 'settings' })).toBe('#/settings');
    expect(buildHash({ name: 'play', slug: 'color-cards' })).toBe('#/play/color-cards');
  });
});
