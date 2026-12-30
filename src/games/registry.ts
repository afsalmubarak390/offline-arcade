import type { ComponentType } from 'react';
import { CATEGORY_DIR_MAP, EXPECTED_GAME_SLUG_SET, GAME_CATALOG } from '../core/catalog';
import type { GameProps } from '../core/types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type GameComponent = ComponentType<GameProps<any>>;
export type GameModuleLoader = () => Promise<{ default: GameComponent }>;

const EXPECTED_CATEGORY_DIR_BY_SLUG: ReadonlyMap<string, string> = new Map(
  GAME_CATALOG.map((game) => [game.slug, CATEGORY_DIR_MAP[game.category]])
);

/**
 * Extracts a canonical game slug from a Vite glob path such as
 * './puzzle/2048/index.tsx' or './cards/color-cards/index.tsx'.
 * Ignores '_shared' / leading '_' directories, non-canonical slugs,
 * and slugs placed under the wrong category directory.
 */
export function extractSlugFromModulePath(modulePath: string): string | null {
  const match = modulePath.match(/^\.\/([^/]+)\/([^/]+)\/index\.tsx$/);
  if (!match) return null;
  const [, categoryDir, slug] = match;
  if (categoryDir.startsWith('_') || slug.startsWith('_')) {
    return null;
  }
  if (!EXPECTED_GAME_SLUG_SET.has(slug)) {
    return null;
  }
  if (EXPECTED_CATEGORY_DIR_BY_SLUG.get(slug) !== categoryDir) {
    return null;
  }
  return slug;
}

const rawModules = import.meta.glob<{ default: GameComponent }>('./*/*/index.tsx');

const moduleMap = new Map<string, GameModuleLoader>();
for (const [path, loader] of Object.entries(rawModules)) {
  const slug = extractSlugFromModulePath(path);
  if (slug) {
    moduleMap.set(slug, loader);
  }
}

export function hasGameModule(slug: string): boolean {
  return moduleMap.has(slug);
}

export function getLoadedModuleSlugs(): string[] {
  return [...moduleMap.keys()].sort();
}

export async function loadGameModule(slug: string): Promise<GameComponent | null> {
  const loader = moduleMap.get(slug);
  if (!loader) return null;
  const mod = await loader();
  return mod.default;
}
