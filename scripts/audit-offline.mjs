import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const SRC_DIR = resolve(ROOT, 'src');
const PUBLIC_DIR = resolve(ROOT, 'public');
const DIST_DIR = resolve(ROOT, 'dist');

const errors = [];
const warnings = [];
const infos = [];

const ALLOWED_URL_PREFIXES = [
  'http://www.w3.org/',
  'https://www.w3.org/',
];

function walkFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

const TEXT_EXTS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.mjs',
  '.cjs',
  '.css',
  '.html',
  '.svg',
  '.json',
  '.webmanifest',
]);

function getCssCommentRanges(content) {
  const ranges = [];
  const commentRe = /\/\*[\s\S]*?\*\//g;
  let m;
  while ((m = commentRe.exec(content)) !== null) {
    ranges.push([m.index, m.index + m[0].length]);
  }
  return ranges;
}

function checkExternalUrls(filePath, content, { distRel = null } = {}) {
  const rel = relative(ROOT, filePath);
  const isDistMainBundle = distRel !== null && /^assets\/index-[^/]+\.js$/.test(distRel);
  const isDistAssetCss = distRel !== null && /^assets\/.*\.css$/.test(distRel);
  const isDistWorkboxJs = distRel !== null && /^workbox-[^/]+\.js$/.test(distRel);
  const cssCommentRanges = isDistAssetCss ? getCssCommentRanges(content) : [];

  const isAllowedReactErrorHelper = (url, matchEndIndex) => {
    if (!isDistMainBundle || url !== 'https://react.dev/errors/') return false;
    const tail = content.slice(matchEndIndex, matchEndIndex + 80);
    return /^["'`]\s*\+\s*[a-zA-Z_$][\w$]*\s*;\s*if\s*\(\s*1\s*<\s*arguments\.length\s*\)/.test(tail);
  };

  const urlRe = /https?:\/\/[^\s"'`)<>`]+/g;
  let match;
  while ((match = urlRe.exec(content)) !== null) {
    const url = match[0];
    if (ALLOWED_URL_PREFIXES.some((prefix) => url.startsWith(prefix))) {
      continue;
    }
    if (isAllowedReactErrorHelper(url, match.index + url.length)) {
      infos.push(`[info] React error link helper in compiled bundle ${rel}: ${url}`);
      continue;
    }
    if (
      isDistAssetCss &&
      url === 'https://tailwindcss.com' &&
      cssCommentRanges.some(
        ([start, end]) => match.index >= start && match.index + url.length <= end
      )
    ) {
      infos.push(`[info] Tailwind CSS license comment link in ${rel}: ${url}`);
      continue;
    }
    if (isDistWorkboxJs && url === 'https://bit.ly/wb-precache') {
      infos.push(`[info] Workbox doc link in compiled bundle ${rel}: ${url}`);
      continue;
    }
    errors.push(`External URL found in ${rel}: ${url}`);
  }

  // Detect JSON/JS-escaped external URLs (e.g. https:\/\/example.com)
  const escapedUrlRe = /https?:\\\/\\\/[^\s"'`)<>`]+/g;
  let escMatch;
  while ((escMatch = escapedUrlRe.exec(content)) !== null) {
    const normalizedUrl = escMatch[0].replace(/\\\//g, '/');
    if (ALLOWED_URL_PREFIXES.some((prefix) => normalizedUrl.startsWith(prefix))) {
      continue;
    }
    errors.push(`Escaped external URL found in ${rel}: ${escMatch[0]}`);
  }

  const ext = extname(filePath).toLowerCase();
  if (ext === '.html' || ext === '.svg' || ext === '.tsx' || ext === '.jsx') {
    const protoAttrRe = /(?:href|src|action|data|poster|xlink:href)\s*=\s*["']\/\/[a-zA-Z0-9]/gi;
    if (protoAttrRe.test(content)) {
      errors.push(`Protocol-relative external URL found in ${rel}`);
    }
  }
  if (ext === '.css' || ext === '.html') {
    const protoCssRe = /(?:url\(\s*|@import\s+(?:url\(\s*)?)["']?\/\/[a-zA-Z0-9]/gi;
    if (protoCssRe.test(content)) {
      errors.push(`Protocol-relative CSS URL/@import found in ${rel}`);
    }
  }
  if (
    ext === '.js' ||
    ext === '.mjs' ||
    ext === '.cjs' ||
    ext === '.ts' ||
    ext === '.tsx' ||
    ext === '.jsx'
  ) {
    // Match protocol-relative URLs inside quoted string literals without flagging comments or regexes
    const protoStrRe =
      /(["'`])\/\/(?:[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+|localhost(?::\d+)?)(?:[/?#][^"'`\s]*)?\1/g;
    let protoMatch;
    while ((protoMatch = protoStrRe.exec(content)) !== null) {
      errors.push(`Protocol-relative URL string found in ${rel}: ${protoMatch[0]}`);
    }
  }
}

function checkNetworkApis(filePath, content) {
  const rel = relative(ROOT, filePath);
  if (rel.includes('__tests__') || rel.endsWith('.test.ts') || rel.endsWith('.test.tsx')) {
    return;
  }
  const patterns = [
    { re: /\bfetch\s*\(/, label: 'fetch(' },
    { re: /\bnew\s+XMLHttpRequest\b/, label: 'XMLHttpRequest' },
    { re: /\bnew\s+WebSocket\b/, label: 'WebSocket' },
    { re: /\bnew\s+EventSource\b/, label: 'EventSource' },
    { re: /\bnavigator\.sendBeacon\b/, label: 'navigator.sendBeacon' },
  ];
  for (const { re, label } of patterns) {
    if (re.test(content)) {
      errors.push(`Disallowed runtime network API (${label}) in ${rel}`);
    }
  }
}

function validatePngIhdr(filePath, expectedWidth, expectedHeight = expectedWidth) {
  const rel = relative(ROOT, filePath);
  if (!existsSync(filePath)) {
    errors.push(`Missing PNG icon: ${rel}`);
    return;
  }
  const buf = readFileSync(filePath);
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length < 24 || !buf.subarray(0, 8).equals(sig) || buf.subarray(12, 16).toString('ascii') !== 'IHDR') {
    errors.push(`Invalid PNG header: ${rel}`);
    return;
  }
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  if (w !== expectedWidth || h !== expectedHeight) {
    errors.push(`PNG dimension mismatch in ${rel}: expected ${expectedWidth}x${expectedHeight}, got ${w}x${h}`);
  }
}

function extractPrecacheEntries(swCode) {
  const marker = 'precacheAndRoute(';
  const idx = swCode.indexOf(marker);
  if (idx === -1) {
    errors.push('dist/sw.js does not contain precacheAndRoute(...)');
    return null;
  }
  const arrStart = swCode.indexOf('[', idx + marker.length);
  if (arrStart === -1) {
    errors.push('Could not locate precache array start in dist/sw.js');
    return null;
  }
  let depth = 0;
  let inString = false;
  let quote = '';
  let escaped = false;
  let arrEnd = -1;
  for (let i = arrStart; i < swCode.length; i++) {
    const ch = swCode[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === quote) {
        inString = false;
      }
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      inString = true;
      quote = ch;
    } else if (ch === '[') {
      depth++;
    } else if (ch === ']') {
      depth--;
      if (depth === 0) {
        arrEnd = i;
        break;
      }
    }
  }
  if (arrEnd === -1) {
    errors.push('Could not locate matching ] for precacheAndRoute array in dist/sw.js');
    return null;
  }
  const arrayBody = swCode.slice(arrStart, arrEnd + 1);
  const urlMatches = [];
  const entryRe = /url\s*:\s*["']([^"']+)["']/g;
  let m;
  while ((m = entryRe.exec(arrayBody)) !== null) {
    urlMatches.push(m[1].replace(/^\//, ''));
  }
  return urlMatches;
}

// 1. Scan src/, public/, index.html
const indexHtmlPath = resolve(ROOT, 'index.html');
if (existsSync(indexHtmlPath)) {
  checkExternalUrls(indexHtmlPath, readFileSync(indexHtmlPath, 'utf-8'));
}

for (const file of walkFiles(SRC_DIR)) {
  if (!TEXT_EXTS.has(extname(file).toLowerCase())) continue;
  const content = readFileSync(file, 'utf-8');
  checkExternalUrls(file, content);
  checkNetworkApis(file, content);
}

for (const file of walkFiles(PUBLIC_DIR)) {
  const ext = extname(file).toLowerCase();
  if (!TEXT_EXTS.has(ext)) continue;
  const content = readFileSync(file, 'utf-8');
  checkExternalUrls(file, content);
  if (ext === '.js' || ext === '.mjs' || ext === '.cjs' || ext === '.html') {
    checkNetworkApis(file, content);
  }
}

// 2. Validate dist/ output
if (!existsSync(DIST_DIR)) {
  errors.push('dist/ directory does not exist. Run `npm run build` first.');
} else {
  const requiredDistFiles = [
    'index.html',
    'offline.html',
    'theme-init.js',
    'sw.js',
    'manifest.webmanifest',
    'icons/icon.svg',
    'icons/favicon.svg',
    'icons/favicon-32x32.png',
    'icons/apple-touch-icon.png',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/icon-maskable-192.png',
    'icons/icon-maskable-512.png',
  ];
  for (const rel of requiredDistFiles) {
    const full = resolve(DIST_DIR, rel);
    if (!existsSync(full) || statSync(full).size === 0) {
      errors.push(`Missing or empty required dist file: dist/${rel}`);
    }
  }

  // Scan dist text files for external URLs
  for (const file of walkFiles(DIST_DIR)) {
    const ext = extname(file).toLowerCase();
    if (!TEXT_EXTS.has(ext)) continue;
    const distRel = relative(DIST_DIR, file).replace(/\\/g, '/');
    checkExternalUrls(file, readFileSync(file, 'utf-8'), { distRel });
  }

  // Check dist/index.html CSP & manifest link
  const distIndexPath = resolve(DIST_DIR, 'index.html');
  if (existsSync(distIndexPath)) {
    const html = readFileSync(distIndexPath, 'utf-8');
    const cspTagMatch = html.match(/<meta\b[^>]*http-equiv=["']Content-Security-Policy["'][^>]*>/i);
    const cspContentMatch = cspTagMatch?.[0].match(/\bcontent=(?:"([^"]+)"|'([^']+)')/i);
    const csp = cspContentMatch ? (cspContentMatch[1] ?? cspContentMatch[2] ?? '') : null;
    if (csp === null) {
      errors.push('dist/index.html is missing Content-Security-Policy meta tag');
    } else {
      if (!/default-src\s+'self'/.test(csp)) errors.push("CSP missing default-src 'self'");
      if (!/connect-src\s+'self'/.test(csp)) errors.push("CSP missing connect-src 'self'");
      const scriptSrc = csp.match(/script-src\s+([^;]+)/)?.[1] ?? '';
      if (!scriptSrc.includes("'self'")) errors.push("CSP missing script-src 'self'");
      if (scriptSrc.includes("'unsafe-inline'")) errors.push("CSP script-src must not allow 'unsafe-inline'");
      if (scriptSrc.includes("'unsafe-eval'")) errors.push("CSP script-src must not allow 'unsafe-eval'");
    }
    const manifestLinks = html.match(/<link[^>]*rel=["']manifest["'][^>]*>/gi) ?? [];
    if (manifestLinks.length !== 1) {
      errors.push(`dist/index.html must contain exactly 1 <link rel="manifest">, found ${manifestLinks.length}`);
    }
  }

  // Check manifest.webmanifest
  const manifestPath = resolve(DIST_DIR, 'manifest.webmanifest');
  if (existsSync(manifestPath)) {
    let manifest;
    try {
      manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
    } catch (err) {
      errors.push(`Invalid JSON in dist/manifest.webmanifest: ${String(err)}`);
      manifest = null;
    }
    if (manifest) {
      if (manifest.name !== 'OFFLINE ARCADE') errors.push(`manifest.name mismatch: ${manifest.name}`);
      if (!manifest.short_name) errors.push('manifest.short_name is missing');
      if (manifest.display !== 'standalone') errors.push(`manifest.display must be standalone, got ${manifest.display}`);
      if (manifest.start_url !== '/') errors.push(`manifest.start_url must be '/', got ${manifest.start_url}`);
      if (!Array.isArray(manifest.icons) || manifest.icons.length < 4) {
        errors.push('manifest.icons must declare at least 4 icons (192, 512, maskable-192, maskable-512)');
      } else {
        for (const icon of manifest.icons) {
          const iconRel = String(icon.src || '').replace(/^\//, '');
          const sizeMatch = String(icon.sizes || '').match(/^(\d+)x(\d+)$/i);
          if (!iconRel || !sizeMatch) {
            errors.push(`Invalid manifest icon entry: ${JSON.stringify(icon)}`);
            continue;
          }
          const expectedW = Number(sizeMatch[1]);
          const expectedH = Number(sizeMatch[2]);
          validatePngIhdr(resolve(DIST_DIR, iconRel), expectedW, expectedH);
        }
      }
    }
  }

  // Also check favicon & apple-touch PNG dimensions
  validatePngIhdr(resolve(DIST_DIR, 'icons/favicon-32x32.png'), 32);
  validatePngIhdr(resolve(DIST_DIR, 'icons/apple-touch-icon.png'), 180);

  // Check dist/sw.js precache manifest
  const swPath = resolve(DIST_DIR, 'sw.js');
  if (existsSync(swPath)) {
    const swCode = readFileSync(swPath, 'utf-8');
    const precached = extractPrecacheEntries(swCode);
    if (precached) {
      const seen = new Set();
      const dupes = [];
      for (const entry of precached) {
        if (seen.has(entry)) dupes.push(entry);
        seen.add(entry);
      }
      if (dupes.length > 0) {
        errors.push(`Duplicate precache entries in dist/sw.js: ${dupes.join(', ')}`);
      }

      const distAssetsDir = resolve(DIST_DIR, 'assets');
      for (const file of walkFiles(distAssetsDir)) {
        const rel = relative(DIST_DIR, file).replace(/\\/g, '/');
        if (!seen.has(rel)) {
          errors.push(`Built asset missing from SW precache: ${rel}`);
        }
      }

      for (const req of requiredDistFiles) {
        if (req === 'sw.js') continue;
        if (!seen.has(req)) {
          errors.push(`Required public/shell file missing from SW precache: ${req}`);
        }
      }

      console.log(`[OK] SW precache entries verified: ${seen.size} unique files`);
    }
  }
}

for (const info of infos) console.log(info);
for (const warn of warnings) console.warn(`[WARN] ${warn}`);

if (errors.length > 0) {
  console.error(`\n[FAIL] Offline audit failed with ${errors.length} error(s):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log('[OK] Offline audit passed: zero external URLs, strict CSP, valid manifest & PNGs, 100% SW precache coverage.');
