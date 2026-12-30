import { describe, expect, it } from 'vitest';
import {
  extractSlugFromModulePath,
  getLoadedModuleSlugs,
  hasGameModule,
  loadGameModule,
} from '../../games/registry';

describe('games registry', () => {
  it('extracts valid canonical game slugs from category module paths', () => {
    expect(extractSlugFromModulePath('./puzzle/2048/index.tsx')).toBe('2048');
    expect(extractSlugFromModulePath('./cards/color-cards/index.tsx')).toBe('color-cards');
    expect(extractSlugFromModulePath('./board/tic-tac-toe/index.tsx')).toBe('tic-tac-toe');
    expect(extractSlugFromModulePath('./arcade/soccer-pool/index.tsx')).toBe('soccer-pool');
    expect(extractSlugFromModulePath('./memory-word/word-guess/index.tsx')).toBe('word-guess');
  });

  it('ignores _shared directories, nested files, and unknown slugs', () => {
    expect(extractSlugFromModulePath('./puzzle/_shared/index.tsx')).toBeNull();
    expect(extractSlugFromModulePath('./_shared/demo/index.tsx')).toBeNull();
    expect(extractSlugFromModulePath('./puzzle/2048/engine.ts')).toBeNull();
    expect(extractSlugFromModulePath('./puzzle/2048/sub/index.tsx')).toBeNull();
    expect(extractSlugFromModulePath('./puzzle/not-a-real-game/index.tsx')).toBeNull();
    expect(extractSlugFromModulePath('./registry.ts')).toBeNull();
  });

  it('rejects canonical slugs placed under mismatched category directories', () => {
    expect(extractSlugFromModulePath('./cards/2048/index.tsx')).toBeNull();
    expect(extractSlugFromModulePath('./bogus-dir/chess/index.tsx')).toBeNull();
    expect(extractSlugFromModulePath('./card/color-cards/index.tsx')).toBeNull();
  });

  it('returns null when loading a slug without a module yet', async () => {
    const slugs = getLoadedModuleSlugs();
    expect(Array.isArray(slugs)).toBe(true);
    expect(hasGameModule('nonexistent-slug')).toBe(false);
    expect(await loadGameModule('nonexistent-slug')).toBeNull();
  });
});
