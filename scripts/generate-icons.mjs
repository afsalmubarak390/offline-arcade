import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const ICONS_DIR = resolve(ROOT, 'public/icons');
const ICON_SVG_PATH = resolve(ICONS_DIR, 'icon.svg');
const FAVICON_SVG_PATH = resolve(ICONS_DIR, 'favicon.svg');

mkdirSync(ICONS_DIR, { recursive: true });

if (!existsSync(ICON_SVG_PATH) || !existsSync(FAVICON_SVG_PATH)) {
  console.error('Missing source SVG icons in public/icons/');
  process.exit(1);
}

const iconSvg = readFileSync(ICON_SVG_PATH, 'utf-8');
const faviconSvg = readFileSync(FAVICON_SVG_PATH, 'utf-8');

const iconDataUri = `data:image/svg+xml;base64,${Buffer.from(iconSvg).toString('base64')}`;
const faviconDataUri = `data:image/svg+xml;base64,${Buffer.from(faviconSvg).toString('base64')}`;

const jobs = [
  {
    name: 'favicon-32x32.png',
    out: resolve(ICONS_DIR, 'favicon-32x32.png'),
    size: 32,
    transparent: true,
    background: null,
    scale: 1,
    src: faviconDataUri,
  },
  {
    name: 'apple-touch-icon.png',
    out: resolve(ICONS_DIR, 'apple-touch-icon.png'),
    size: 180,
    transparent: false,
    background: '#101114',
    scale: 0.84,
    src: iconDataUri,
  },
  {
    name: 'icon-192.png',
    out: resolve(ICONS_DIR, 'icon-192.png'),
    size: 192,
    transparent: true,
    background: null,
    scale: 1,
    src: iconDataUri,
  },
  {
    name: 'icon-512.png',
    out: resolve(ICONS_DIR, 'icon-512.png'),
    size: 512,
    transparent: true,
    background: null,
    scale: 1,
    src: iconDataUri,
  },
  {
    name: 'icon-maskable-192.png',
    out: resolve(ICONS_DIR, 'icon-maskable-192.png'),
    size: 192,
    transparent: false,
    background: '#101114',
    scale: 0.75,
    src: iconDataUri,
  },
  {
    name: 'icon-maskable-512.png',
    out: resolve(ICONS_DIR, 'icon-maskable-512.png'),
    size: 512,
    transparent: false,
    background: '#101114',
    scale: 0.75,
    src: iconDataUri,
  },
];

const CHROME_CANDIDATES = [
  '/opt/ms-playwright/chromium-1255/chrome-linux64/chrome',
  '/usr/bin/google-chrome',
];
const executablePath = CHROME_CANDIDATES.find((p) => existsSync(p)) ?? null;

const pyScript = `
import json, sys, html
from playwright.sync_api import sync_playwright

payload = json.loads(sys.stdin.read())
jobs = payload["jobs"]
executable_path = payload.get("executablePath")

with sync_playwright() as p:
    launch_kwargs = {"headless": True}
    if executable_path:
        launch_kwargs["executable_path"] = executable_path
    browser = p.chromium.launch(**launch_kwargs)
    try:
        for job in jobs:
            size = int(job["size"])
            bg = job["background"]
            scale = float(job["scale"])
            transparent = bool(job["transparent"])
            src = html.escape(job["src"], quote=True)
            inner_px = int(round(size * scale))
            body_bg = "transparent" if transparent else bg
            doc = f"""<!doctype html>
<html>
<head><meta charset="utf-8"><style>
html, body {{
  margin: 0;
  padding: 0;
  width: {size}px;
  height: {size}px;
  overflow: hidden;
  background: {body_bg};
  display: flex;
  align-items: center;
  justify-content: center;
}}
img {{
  width: {inner_px}px;
  height: {inner_px}px;
  display: block;
}}
</style></head>
<body><img src="{src}" alt="" /></body>
</html>"""
            context = browser.new_context(
                viewport={"width": size, "height": size},
                device_scale_factor=1,
            )
            page = context.new_page()
            def route_handler(route):
                url = route.request.url
                if url.startswith("data:") or url.startswith("about:"):
                    route.continue_()
                else:
                    route.abort()
            page.route("**/*", route_handler)
            page.set_content(doc, wait_until="load")
            page.wait_for_function("() => { const img = document.querySelector('img'); return img && img.complete && img.naturalWidth > 0; }")
            page.screenshot(path=job["out"], omit_background=transparent, type="png")
            context.close()
    finally:
        browser.close()
`;

const result = spawnSync('python3', ['-c', pyScript], {
  input: JSON.stringify({ jobs, executablePath }),
  encoding: 'utf-8',
  maxBuffer: 10 * 1024 * 1024,
});

if (result.status !== 0) {
  console.error('Icon generation failed:', result.stderr || result.stdout);
  process.exit(result.status ?? 1);
}

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
let failed = false;

for (const job of jobs) {
  if (!existsSync(job.out)) {
    console.error(`[FAIL] Missing output: ${job.name}`);
    failed = true;
    continue;
  }
  const buf = readFileSync(job.out);
  if (buf.length < 24 || !buf.subarray(0, 8).equals(PNG_SIG)) {
    console.error(`[FAIL] Invalid PNG signature: ${job.name}`);
    failed = true;
    continue;
  }
  const ihdrType = buf.subarray(12, 16).toString('ascii');
  if (ihdrType !== 'IHDR') {
    console.error(`[FAIL] Missing IHDR chunk: ${job.name}`);
    failed = true;
    continue;
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (width !== job.size || height !== job.size) {
    console.error(`[FAIL] Wrong dimensions for ${job.name}: expected ${job.size}x${job.size}, got ${width}x${height}`);
    failed = true;
    continue;
  }
  console.log(`[OK] ${job.name} (${width}x${height}, ${buf.length} bytes)`);
}

if (failed) {
  process.exit(1);
}
console.log('All 6 PNG icons generated and verified.');
