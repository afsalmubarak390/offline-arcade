import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const CATALOG_PATH = resolve(ROOT, 'src/core/catalog.ts');
const ICONS_DIR = resolve(ROOT, 'src/components/icons');
const GAMES_DIR = resolve(ROOT, 'src/games');

const catalogOnly = process.argv.includes('--catalog-only');

const CANONICAL_GAMES = [
  // A. Puzzle (12)
  ['2048', 'puzzle'],
  ['sudoku', 'puzzle'],
  ['water-sort', 'puzzle'],
  ['cross-sums', 'puzzle'],
  ['minesweeper', 'puzzle'],
  ['block-burst', 'puzzle'],
  ['wooden-blocks', 'puzzle'],
  ['color-lines', 'puzzle'],
  ['nuts-and-bolts', 'puzzle'],
  ['petdoku', 'puzzle'],
  ['pointers', 'puzzle'],
  ['number-match', 'puzzle'],
  // B. Card (4)
  ['classic-solitaire', 'card'],
  ['spades', 'card'],
  ['hearts', 'card'],
  ['color-cards', 'card'],
  // C. Board (11)
  ['chess', 'board'],
  ['checkers', 'board'],
  ['backgammon', 'board'],
  ['ludo', 'board'],
  ['mancala', 'board'],
  ['tic-tac-toe', 'board'],
  ['connect-four', 'board'],
  ['dots-and-boxes', 'board'],
  ['ship-battle', 'board'],
  ['mystery-face', 'board'],
  ['dominoes', 'board'],
  // D. Arcade (9)
  ['snake', 'arcade'],
  ['fruit-merge', 'arcade'],
  ['number-merge', 'arcade'],
  ['sand-fall', 'arcade'],
  ['hoop-flyer', 'arcade'],
  ['soccer-pool', 'arcade'],
  ['pool', 'arcade'],
  ['darts', 'arcade'],
  ['archery', 'arcade'],
  // E. Memory & Word (5)
  ['memory-match', 'memory-word'],
  ['sound-memory', 'memory-word'],
  ['word-guess', 'memory-word'],
  ['word-connect', 'memory-word'],
  ['word-search', 'memory-word'],
];

const CATEGORY_DIR_MAP = {
  puzzle: 'puzzle',
  card: 'cards',
  board: 'board',
  arcade: 'arcade',
  'memory-word': 'memory-word',
};

const errors = [];

function checkCatalog() {
  if (!existsSync(CATALOG_PATH)) {
    errors.push('Missing src/core/catalog.ts');
    return;
  }
  const src = readFileSync(CATALOG_PATH, 'utf-8');

  const expectedBlock = src.match(/export\s+const\s+EXPECTED_GAME_SLUGS\s*=\s*\[([\s\S]*?)\]\s*as\s*const/);
  if (!expectedBlock) {
    errors.push('EXPECTED_GAME_SLUGS array not found in src/core/catalog.ts');
  } else {
    const parsedSlugs = [...expectedBlock[1].matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]);
    const canonicalSlugs = CANONICAL_GAMES.map(([slug]) => slug);
    if (parsedSlugs.length !== canonicalSlugs.length) {
      errors.push(`EXPECTED_GAME_SLUGS length mismatch: expected ${canonicalSlugs.length}, got ${parsedSlugs.length}`);
    } else {
      for (let i = 0; i < canonicalSlugs.length; i++) {
        if (parsedSlugs[i] !== canonicalSlugs[i]) {
          errors.push(`EXPECTED_GAME_SLUGS[${i}] mismatch: expected '${canonicalSlugs[i]}', got '${parsedSlugs[i]}'`);
        }
      }
    }
  }

  for (const [slug, cat] of CANONICAL_GAMES) {
    const entryRe = new RegExp(`slug:\\s*['"]${slug}['"][\\s\\S]{0,200}?category:\\s*['"]${cat}['"]`);
    if (!entryRe.test(src)) {
      errors.push(`Catalog entry missing or wrong category for '${slug}' (expected '${cat}')`);
    }
  }

  // Ensure zero Uno/Mattel trademark references in color-cards metadata
  const colorCardsMatch = src.match(/slug:\s*['"]color-cards['"][\s\S]*?\n\s*\},/);
  if (colorCardsMatch) {
    const block = colorCardsMatch[0];
    if (/\buno\b/i.test(block) || /\bmattel\b/i.test(block)) {
      errors.push("color-cards metadata contains disallowed trademark text ('uno'/'mattel')");
    }
  }
}

function checkIcons() {
  if (!existsSync(ICONS_DIR)) {
    errors.push('Missing src/components/icons directory');
    return;
  }
  const hashes = new Map();

  for (const [slug] of CANONICAL_GAMES) {
    const iconFile = resolve(ICONS_DIR, `${slug}.tsx`);
    if (!existsSync(iconFile)) {
      errors.push(`Missing icon component: src/components/icons/${slug}.tsx`);
      continue;
    }
    const code = readFileSync(iconFile, 'utf-8');
    if (!code.includes('viewBox="0 0 120 120"') && !code.includes("viewBox='0 0 120 120'")) {
      errors.push(`Icon ${slug}.tsx missing viewBox="0 0 120 120"`);
    }
    if (/<image\b/i.test(code)) {
      errors.push(`Icon ${slug}.tsx contains disallowed <image> element`);
    }
    if (/<foreignObject\b/i.test(code)) {
      errors.push(`Icon ${slug}.tsx contains disallowed <foreignObject> element`);
    }
    const urlMatches = code.match(/https?:\/\/[^\s"'`)<>]+/g) ?? [];
    for (const url of urlMatches) {
      if (!url.startsWith('http://www.w3.org/') && !url.startsWith('https://www.w3.org/')) {
        errors.push(`Icon ${slug}.tsx contains external URL: ${url}`);
      }
    }

    const prefix = `oa-${slug}-`;
    const idDefs = [...code.matchAll(/\bid=["']([^"']+)["']/g)].map((m) => m[1]);
    const idSet = new Set(idDefs);
    for (const id of idDefs) {
      if (!id.startsWith(prefix)) {
        errors.push(`Icon ${slug}.tsx has non-prefixed SVG id '${id}' (must start with '${prefix}')`);
      }
    }
    const urlRefs = [...code.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]);
    for (const ref of urlRefs) {
      if (!idSet.has(ref)) {
        errors.push(`Icon ${slug}.tsx references undeclared SVG id 'url(#${ref})'`);
      }
    }

    const normalized = code.replaceAll(prefix, 'oa-SLUG-').replace(/\s+/g, ' ').trim();
    const hash = createHash('sha256').update(normalized).digest('hex');
    if (hashes.has(hash)) {
      errors.push(`Icon ${slug}.tsx appears duplicate of ${hashes.get(hash)}.tsx`);
    } else {
      hashes.set(hash, slug);
    }
  }
}

function checkNoPrematureGameFiles() {
  if (!existsSync(GAMES_DIR)) return;
  for (const catDir of readdirSync(GAMES_DIR, { withFileTypes: true })) {
    if (!catDir.isDirectory() || catDir.name.startsWith('_')) continue;
    const catPath = join(GAMES_DIR, catDir.name);
    for (const entry of readdirSync(catPath, { withFileTypes: true })) {
      if (entry.name.startsWith('_')) continue;
      if (entry.isDirectory()) {
        const gamePath = join(catPath, entry.name);
        const contents = readdirSync(gamePath);
        if (contents.length > 0) {
          errors.push(`Unexpected game files found in --catalog-only mode: ${relative(ROOT, gamePath)}`);
        }
      }
    }
  }
}

function checkNoStubMarkers(filePath, code) {
  const rel = relative(ROOT, filePath);
  const stubPatterns = [
    { re: /\bcoming\s+soon\b/i, label: 'coming soon' },
    { re: /\bunder\s+construction\b/i, label: 'under construction' },
    { re: /\btodo\s*:\s*implement\b/i, label: 'TODO: implement' },
    { re: /\bnot\s+implemented\b/i, label: 'not implemented' },
    { re: /placeholder\s+(?:game|screen|implementation|component)/i, label: 'placeholder game/screen' },
  ];
  for (const { re, label } of stubPatterns) {
    if (re.test(code)) {
      errors.push(`Stub marker (${label}) detected in ${rel}`);
    }
  }
}

function checkAllGamesImplemented() {
  for (const [slug, cat] of CANONICAL_GAMES) {
    const dirName = CATEGORY_DIR_MAP[cat];
    const gameDir = resolve(GAMES_DIR, dirName, slug);
    const indexPath = resolve(gameDir, 'index.tsx');
    const enginePath = resolve(gameDir, 'engine.ts');

    if (!existsSync(indexPath)) {
      errors.push(`Missing game component: src/games/${dirName}/${slug}/index.tsx`);
    } else {
      const size = statSync(indexPath).size;
      const code = readFileSync(indexPath, 'utf-8');
      const nonEmptyLines = code.split(/\r?\n/).filter((l) => l.trim().length > 0).length;
      if (size < 400 || nonEmptyLines < 15) {
        errors.push(`Game component appears trivial: src/games/${dirName}/${slug}/index.tsx (${size} bytes, ${nonEmptyLines} lines)`);
      }
      if (!/export\s+default\b/.test(code)) {
        errors.push(`Game component missing default export: src/games/${dirName}/${slug}/index.tsx`);
      }
      checkNoStubMarkers(indexPath, code);
    }

    if (!existsSync(enginePath)) {
      errors.push(`Missing game engine: src/games/${dirName}/${slug}/engine.ts`);
    } else {
      const size = statSync(enginePath).size;
      const code = readFileSync(enginePath, 'utf-8');
      const nonEmptyLines = code.split(/\r?\n/).filter((l) => l.trim().length > 0).length;
      if (size < 400 || nonEmptyLines < 15) {
        errors.push(`Game engine appears trivial: src/games/${dirName}/${slug}/engine.ts (${size} bytes, ${nonEmptyLines} lines)`);
      }
      if (!/\bexport\s+(?:function|const|class|type|interface)\b/.test(code)) {
        errors.push(`Game engine has no exports: src/games/${dirName}/${slug}/engine.ts`);
      }
      checkNoStubMarkers(enginePath, code);
    }
  }
}

checkCatalog();
checkIcons();
if (catalogOnly) {
  checkNoPrematureGameFiles();
} else {
  checkAllGamesImplemented();
}

if (errors.length > 0) {
  console.error(`\n[FAIL] verify-games (${catalogOnly ? 'catalog-only' : 'full'}) failed with ${errors.length} error(s):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `[OK] verify-games (${catalogOnly ? 'catalog-only' : 'full'}) passed: ${CANONICAL_GAMES.length} canonical games & unique SVG icons verified.`
);
