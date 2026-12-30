import { getCategoryMeta, getGameMeta } from './catalog';
import type { AppRoute, GameCategory } from './types';

const VALID_CATEGORIES = new Set<string>(['puzzle', 'card', 'board', 'arcade', 'memory-word']);

function safeDecodeURIComponent(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

export function parseHashRoute(rawHash: string): AppRoute {
  const cleaned = rawHash.replace(/^#/, '').trim();
  if (!cleaned || cleaned === '/') {
    return { name: 'home' };
  }

  const normalized = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
  const pathOnly = normalized.split('?')[0].replace(/\/+$/, '') || '/';

  if (pathOnly === '/') {
    return { name: 'home' };
  }
  if (pathOnly === '/categories') {
    return { name: 'categories' };
  }
  if (pathOnly.startsWith('/categories/')) {
    const category = safeDecodeURIComponent(pathOnly.slice('/categories/'.length));
    if (category !== null && VALID_CATEGORIES.has(category) && getCategoryMeta(category as GameCategory)) {
      return { name: 'categories', category: category as GameCategory };
    }
    return { name: 'not-found', hash: rawHash };
  }
  if (pathOnly === '/favourites' || pathOnly === '/favorites') {
    return { name: 'favourites' };
  }
  if (pathOnly === '/stats' || pathOnly === '/statistics') {
    return { name: 'stats' };
  }
  if (pathOnly === '/settings') {
    return { name: 'settings' };
  }
  if (pathOnly.startsWith('/play/')) {
    const slug = safeDecodeURIComponent(pathOnly.slice('/play/'.length));
    if (slug && getGameMeta(slug)) {
      return { name: 'play', slug };
    }
    return { name: 'not-found', hash: rawHash };
  }

  return { name: 'not-found', hash: rawHash };
}

export function buildHash(route: Exclude<AppRoute, { name: 'not-found' }>): string {
  switch (route.name) {
    case 'home':
      return '#/';
    case 'categories':
      return route.category ? `#/categories/${encodeURIComponent(route.category)}` : '#/categories';
    case 'favourites':
      return '#/favourites';
    case 'stats':
      return '#/stats';
    case 'settings':
      return '#/settings';
    case 'play':
      return `#/play/${encodeURIComponent(route.slug)}`;
  }
}

export function navigateTo(route: Exclude<AppRoute, { name: 'not-found' }>, replace = false): void {
  if (typeof window === 'undefined') return;
  const nextHash = buildHash(route);
  if (window.location.hash === nextHash) return;
  if (replace) {
    window.location.replace(nextHash);
  } else {
    window.location.hash = nextHash;
  }
}

export function isPlayRoute(route: AppRoute): route is { name: 'play'; slug: string } {
  return route.name === 'play';
}

export function subscribeToHashRoute(listener: (route: AppRoute) => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  const handler = () => {
    listener(parseHashRoute(window.location.hash));
  };
  window.addEventListener('hashchange', handler);
  return () => {
    window.removeEventListener('hashchange', handler);
  };
}
