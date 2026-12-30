"""Tier 1 platform, shell, PWA, security, navigation, Home, Favourites, Settings & Stats tests."""

from __future__ import annotations

import json
import re
import time
import urllib.parse
from pathlib import Path
from typing import Any

from .game_matrix import EXPECTED_CATEGORY_COUNTS, GAMES
from .harness import (
    ALLOWED_XML_NAMESPACES,
    TestCase,
    TestContext,
    assert_no_bad_values,
    assert_no_external_dom_urls,
    assert_no_overflow,
    assert_no_stubs,
    find_header_button,
    get_sw_precache_urls,
    goto_tab,
    open_game,
    parse_png_dimensions,
    press_escape_and_wait_closed,
    read_local_storage,
    toggle_home_card_favourite,
    wait_for_sw_ready_and_active,
)


def _fetch_bytes(page: Any, url: str) -> tuple[int, str, bytes]:
    resp = page.request.get(url)
    return resp.status, resp.headers.get("content-type", ""), resp.body()


def _parse_rgb(color_str: str) -> tuple[int, int, int] | None:
    m = re.match(r"rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)", color_str.strip())
    if not m:
        return None
    return int(round(float(m.group(1)))), int(round(float(m.group(2)))), int(round(float(m.group(3))))


def _resolve_bg_rgb(page: Any) -> tuple[tuple[int, int, int] | None, str]:
    """Walk [main, #root > *, body, documentElement] for the first non-transparent background
    and resolve any CSS color (including oklch(), oklab(), color(srgb ...), hex, rgb/rgba) via a 1x1 canvas."""
    result = page.evaluate(
        """() => {
            const parseViaCanvas = (cssColor) => {
                const c = document.createElement('canvas');
                c.width = 1;
                c.height = 1;
                const ctx = c.getContext('2d');
                if (!ctx) return null;
                ctx.clearRect(0, 0, 1, 1);
                ctx.fillStyle = cssColor;
                ctx.fillRect(0, 0, 1, 1);
                const d = ctx.getImageData(0, 0, 1, 1).data;
                return [d[0], d[1], d[2], d[3]];
            };
            const ordered = [];
            const seen = new Set();
            const add = (el) => {
                if (el && !seen.has(el)) {
                    seen.add(el);
                    ordered.push(el);
                }
            };
            add(document.querySelector('main'));
            for (const child of Array.from(document.querySelectorAll('#root > *'))) {
                add(child);
            }
            add(document.body);
            add(document.documentElement);

            const candidates = [];
            for (const el of ordered) {
                const bg = getComputedStyle(el).backgroundColor;
                if (bg && bg !== 'transparent') {
                    const rgba = parseViaCanvas(bg);
                    candidates.push({ tag: el.tagName.toLowerCase(), bg, rgba });
                    if (rgba && rgba[3] > 0) {
                        return { rgb: [rgba[0], rgba[1], rgba[2]], raw: bg, alpha: rgba[3], source: el.tagName.toLowerCase() };
                    }
                }
            }
            const first = candidates[0] || { bg: 'transparent', rgba: null };
            return { rgb: null, raw: first.bg, alpha: 0, source: 'none' };
        }"""
    )
    raw = str(result.get("raw", ""))
    rgb_list = result.get("rgb")
    if isinstance(rgb_list, list) and len(rgb_list) == 3:
        return (int(rgb_list[0]), int(rgb_list[1]), int(rgb_list[2])), raw
    return _parse_rgb(raw), raw


def _luminance(rgb: tuple[int, int, int]) -> float:
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]


def _assert_no_bottom_nav_visible(page: Any, context_label: str) -> None:
    hits = page.evaluate(
        """() => {
            const found = [];
            const navs = document.querySelectorAll('nav');
            for (const nav of navs) {
                const style = getComputedStyle(nav);
                const rect = nav.getBoundingClientRect();
                if (style.display === 'none' || style.visibility === 'hidden' || rect.width === 0 || rect.height === 0) {
                    continue;
                }
                const tokens = [(nav.innerText || '').toLowerCase()];
                for (const el of nav.querySelectorAll('a, button, [aria-label], [title]')) {
                    const aria = (el.getAttribute('aria-label') || '').toLowerCase();
                    const title = (el.getAttribute('title') || '').toLowerCase();
                    const href = (el.getAttribute('href') || '').toLowerCase();
                    if (aria) tokens.push(aria);
                    if (title) tokens.push(title);
                    if (href) tokens.push(href);
                }
                const joined = tokens.join(' ');
                const navTabMatches = new Set();
                for (const [key, rx] of [
                    ['home', /\\bhome\\b|#\\/($|\\s|\\?)/],
                    ['categories', /\\bcategories\\b|#\\/categories/],
                    ['favourites', /\\bfavou?rites\\b|#\\/favourites/],
                    ['statistics', /\\bstatistics\\b|\\bstats\\b|#\\/stats/],
                    ['settings', /\\bsettings\\b|#\\/settings/],
                ]) {
                    if (rx.test(joined)) navTabMatches.add(key);
                }
                const tabCount = nav.querySelectorAll('a, button').length;
                if (navTabMatches.size >= 2 || tabCount >= 4) {
                    found.push({ tabCount, matched: Array.from(navTabMatches), sample: joined.slice(0, 120) });
                }
            }
            return found;
        }"""
    )
    assert not hits, f"BottomNav must be hidden inside {context_label}: {hits}"


def _parse_csp_directives(csp: str) -> dict[str, list[str]]:
    directives: dict[str, list[str]] = {}
    for raw in csp.split(";"):
        part = raw.strip()
        if not part:
            continue
        tokens = part.split()
        directives[tokens[0].lower()] = tokens[1:]
    return directives


def t1_shell_identity_and_theme(ctx: TestContext) -> None:
    _, page, telemetry = ctx.new_session(viewport="mobile_390")
    page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    page.wait_for_selector("body", state="visible")
    page.wait_for_timeout(300)

    title = page.title()
    assert "offline arcade" in title.lower(), f"Unexpected <title>: {title!r}"

    body_text = page.locator("body").inner_text()
    assert re.search(r"offline arcade", body_text, re.I), "Missing 'OFFLINE ARCADE' branding"
    assert re.search(r"play anywhere\.\s*no wi-?fi needed\.?", body_text, re.I), (
        "Missing tagline 'Play Anywhere. No Wi-Fi Needed.'"
    )

    has_dark = page.evaluate("() => document.documentElement.classList.contains('dark')")
    assert has_dark, "Expected <html class='dark'> by default"

    rgb, body_bg = _resolve_bg_rgb(page)
    assert rgb == (16, 17, 20), f"Expected dark background #101114 rgb(16, 17, 20), got {body_bg!r} (resolved={rgb})"

    theme_color = page.locator('meta[name="theme-color"]').get_attribute("content")
    assert theme_color and theme_color.lower() == "#101114", (
        f"Expected meta theme-color '#101114', got {theme_color!r}"
    )

    has_brand_svg = page.evaluate(
        """() => {
            const header = document.querySelector('header');
            const scope = header || document.body;
            for (const svg of Array.from(scope.querySelectorAll('svg'))) {
                if (svg.closest('a[href^="#/play/"]')) continue;
                const r = svg.getBoundingClientRect();
                if (!header && r.top > 160) continue;
                const style = getComputedStyle(svg);
                if (style.display === 'none' || style.visibility === 'hidden') continue;
                if (r.width >= 16 && r.height >= 16) {
                    return { ok: true, w: r.width, h: r.height };
                }
            }
            return { ok: false };
        }"""
    )
    assert has_brand_svg.get("ok"), f"Expected visible inline SVG brand logo mark on Home header: {has_brand_svg}"

    assert_no_stubs(page)
    assert_no_bad_values(page)
    assert_no_overflow(page, "home mobile_390")
    telemetry.assert_clean()


def t1_csp_and_security(ctx: TestContext) -> None:
    _, page, telemetry = ctx.new_session(viewport="mobile_390")
    page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    page.wait_for_timeout(300)

    csp_loc = page.locator('meta[http-equiv="Content-Security-Policy"]')
    assert csp_loc.count() > 0, "Missing <meta http-equiv='Content-Security-Policy'>"
    csp = csp_loc.first.get_attribute("content") or ""
    directives = _parse_csp_directives(csp)

    assert "'self'" in directives.get("default-src", []), f"default-src missing 'self': {csp}"
    assert "'self'" in directives.get("connect-src", []), f"connect-src missing 'self': {csp}"
    script_src = directives.get("script-src", [])
    assert "'self'" in script_src, f"script-src missing 'self': {csp}"
    assert "'unsafe-inline'" not in script_src, f"script-src must not allow 'unsafe-inline': {csp}"
    assert "'unsafe-eval'" not in script_src, f"script-src must not allow 'unsafe-eval': {csp}"

    assert_no_external_dom_urls(page, ctx.base_url)
    assert_no_stubs(page)
    assert_no_bad_values(page)
    telemetry.assert_clean()


def t1_navigation_responsive(ctx: TestContext) -> None:
    expected_tabs = [
        ("home", r"home"),
        ("categories", r"categor"),
        ("favourites", r"favou?rite"),
        ("stats", r"stat"),
        ("settings", r"setting"),
    ]

    # Mobile: fixed bottom nav
    _, page_m, tel_m = ctx.new_session(viewport="mobile_390")
    page_m.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    page_m.wait_for_timeout(300)
    nav = page_m.locator("nav").first
    assert nav.is_visible(), "Expected visible <nav> on mobile"
    nav_box = nav.bounding_box()
    assert nav_box is not None and nav_box["y"] + nav_box["height"] >= 820, (
        f"Expected bottom nav near y=844 on mobile_390, got box={nav_box}"
    )
    for label, pat in expected_tabs:
        link = nav.get_by_role("link", name=re.compile(pat, re.I))
        if link.count() == 0:
            link = nav.get_by_role("button", name=re.compile(pat, re.I))
        assert link.count() > 0 and link.first.is_visible(), f"Missing nav tab '{label}' on mobile"

    # Hidden inside gameplay (including icon-only <nav>)
    open_game(page_m, ctx.base_url, "2048")
    _assert_no_bottom_nav_visible(page_m, "#/play/:slug")
    tel_m.assert_clean()

    # Tablet: bottom nav
    _, page_t, tel_t = ctx.new_session(viewport="tablet_768")
    page_t.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    page_t.wait_for_timeout(300)
    t_nav = page_t.locator("nav").first
    assert t_nav.is_visible(), "Expected visible <nav> on tablet"
    t_box = t_nav.bounding_box()
    assert t_box is not None and t_box["y"] + t_box["height"] >= 990, (
        f"Expected bottom nav near bottom of tablet_768, got box={t_box}"
    )
    tel_t.assert_clean()

    # Desktop: left side rail
    _, page_d, tel_d = ctx.new_session(viewport="desktop_1280")
    page_d.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    page_d.wait_for_timeout(300)
    d_nav = page_d.locator("nav").first
    assert d_nav.is_visible(), "Expected visible <nav> on desktop"
    d_box = d_nav.bounding_box()
    assert d_box is not None and d_box["x"] <= 8 and d_box["height"] >= 500, (
        f"Expected left side rail nav on desktop_1280, got box={d_box}"
    )
    tel_d.assert_clean()


def t1_manifest_and_png_icons(ctx: TestContext) -> None:
    _, page, telemetry = ctx.new_session(viewport="mobile_390")
    page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    page.wait_for_timeout(200)

    status, ctype, raw = _fetch_bytes(page, f"{ctx.base_url}/manifest.webmanifest")
    assert status == 200, f"GET /manifest.webmanifest returned {status}"
    assert "json" in ctype.lower(), f"Expected manifest JSON Content-Type, got {ctype!r}"
    manifest = json.loads(raw.decode("utf-8"))

    assert manifest.get("name") == "OFFLINE ARCADE", f"Unexpected manifest.name: {manifest.get('name')!r}"
    assert bool(manifest.get("short_name")), "manifest.short_name must be non-empty"
    assert manifest.get("display") == "standalone", f"Unexpected display: {manifest.get('display')!r}"
    assert str(manifest.get("background_color", "")).lower() == "#101114"
    assert str(manifest.get("theme_color", "")).lower() == "#101114"
    assert str(manifest.get("lang", "")).lower().startswith("en"), f"Unexpected lang: {manifest.get('lang')!r}"

    icons = manifest.get("icons", [])
    assert isinstance(icons, list) and len(icons) >= 4, f"Expected >=4 manifest icons, got {icons}"

    found_purposes: set[tuple[str, str]] = set()
    png_checks: list[tuple[str, str]] = []
    for icon in icons:
        src = str(icon.get("src", ""))
        sizes = str(icon.get("sizes", ""))
        purpose = str(icon.get("purpose", "any")).lower()
        for p in ("any", "maskable"):
            if p in purpose.split():
                found_purposes.add((sizes, p))
        if src.lower().endswith(".png") or icon.get("type") == "image/png":
            png_checks.append((src, sizes))

    for required in (("192x192", "any"), ("512x512", "any"), ("192x192", "maskable"), ("512x512", "maskable")):
        assert required in found_purposes, f"Missing manifest icon {required}; found={sorted(found_purposes)}"

    # Also check <link rel="icon"> and <link rel="apple-touch-icon"> PNGs
    link_icons = page.evaluate(
        """() => Array.from(document.querySelectorAll('link[rel*="icon"]')).map(el => ({
            href: el.getAttribute('href') || '',
            sizes: el.getAttribute('sizes') || '',
            type: el.getAttribute('type') || '',
        }))"""
    )
    for link in link_icons:
        href = link["href"]
        if href.lower().endswith(".png") or link["type"] == "image/png":
            png_checks.append((href, link["sizes"]))

    assert len(png_checks) >= 4, f"Too few PNG icons to validate: {png_checks}"
    for src, sizes in png_checks:
        full_url = urllib.parse.urljoin(f"{ctx.base_url}/", src)
        i_status, _, data = _fetch_bytes(page, full_url)
        assert i_status == 200, f"Icon {full_url} returned HTTP {i_status}"
        assert len(data) > 100, f"Icon {full_url} unexpectedly small ({len(data)} bytes)"
        w, h = parse_png_dimensions(data)
        if re.fullmatch(r"\d+x\d+", sizes):
            ew, eh = (int(x) for x in sizes.split("x"))
            assert (w, h) == (ew, eh), f"Icon {src} IHDR {(w, h)} != declared {(ew, eh)}"

    telemetry.assert_clean()


def t1_sw_precache_completeness(ctx: TestContext) -> None:
    _, page, telemetry = ctx.new_session(viewport="mobile_390")
    page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")

    sw_state = wait_for_sw_ready_and_active(page, timeout_ms=25000)
    assert sw_state.get("activeState") == "activated", f"SW not activated: {sw_state}"
    assert sw_state.get("hasController"), f"SW not controlling page: {sw_state}"

    status, _, sw_bytes = _fetch_bytes(page, f"{ctx.base_url}/sw.js")
    assert status == 200, f"GET /sw.js returned {status}"
    sw_text = sw_bytes.decode("utf-8", errors="replace")
    precached = get_sw_precache_urls(sw_text)
    assert len(precached) > 0, "Could not find any precacheAndRoute entries in /sw.js"

    required_shell = {"index.html", "offline.html", "theme-init.js", "manifest.webmanifest"}
    missing_shell = sorted(required_shell - precached)
    assert not missing_shell, f"Shell files missing from SW precache: {missing_shell}"

    if ctx.dist_dir is not None and ctx.dist_dir.is_dir():
        precache_exts = {
            ".js",
            ".mjs",
            ".css",
            ".svg",
            ".png",
            ".jpg",
            ".jpeg",
            ".webp",
            ".ico",
            ".woff2",
            ".woff",
            ".json",
            ".webmanifest",
            ".html",
        }
        dist_files: set[str] = set()
        for path in ctx.dist_dir.rglob("*"):
            if not path.is_file():
                continue
            name_low = path.name.lower()
            if name_low.endswith(".map"):
                continue
            if name_low in {"sw.js", "registersw.js"} or re.fullmatch(r"workbox-.*\.js", name_low):
                continue
            if path.suffix.lower() in precache_exts:
                dist_files.add(path.relative_to(ctx.dist_dir).as_posix())
        missing = sorted(dist_files - precached)
        assert not missing, (
            f"SW precache missing {len(missing)} emitted dist files (sample: {missing[:12]})"
        )

    telemetry.assert_clean()


def t1_offline_fallback_page(ctx: TestContext) -> None:
    _, page, telemetry = ctx.new_session(viewport="mobile_390")
    page.goto(f"{ctx.base_url}/offline.html", wait_until="domcontentloaded")
    page.wait_for_timeout(150)

    status, _, raw = _fetch_bytes(page, f"{ctx.base_url}/offline.html")
    assert status == 200, f"GET /offline.html returned {status}"
    html = raw.decode("utf-8", errors="replace")

    body_text = page.locator("body").inner_text()
    assert re.search(r"offline", body_text, re.I), "offline.html missing offline messaging"
    assert re.search(r"arcade", body_text, re.I), "offline.html missing arcade branding"
    ret_link = page.locator('a[href="/"], a[href="./"], a[href="#/"]')
    assert ret_link.count() > 0, "offline.html missing return link to Arcade"

    for m in re.finditer(r"https?://[^\s\"'<>)]+", html, re.I):
        url = m.group(0)
        assert url in ALLOWED_XML_NAMESPACES, f"External URL found in offline.html: {url}"

    assert_no_external_dom_urls(page, ctx.base_url)
    telemetry.assert_clean()


def t1_home_catalog_and_search(ctx: TestContext) -> None:
    _, page, telemetry = ctx.new_session(viewport="mobile_390")
    page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    page.wait_for_timeout(350)

    body_text = page.locator("body").inner_text()
    # Empty shelves should be hidden on fresh boot
    for shelf in ("Continue Playing", "Favourite Games", "Recently Played"):
        assert shelf.lower() not in body_text.lower(), (
            f"Empty shelf '{shelf}' should be hidden on fresh boot"
        )

    card_links = page.locator('a[href^="#/play/"]')
    assert card_links.count() == 41, f"Expected 41 game cards on Home, found {card_links.count()}"

    # Category chips filter exact counts
    chip_checks = [
        ("puzzle", EXPECTED_CATEGORY_COUNTS["puzzle"]),
        ("card", EXPECTED_CATEGORY_COUNTS["card"]),
        ("board", EXPECTED_CATEGORY_COUNTS["board"]),
        ("arcade", EXPECTED_CATEGORY_COUNTS["arcade"]),
        ("memory", EXPECTED_CATEGORY_COUNTS["memory-word"]),
        ("all", 41),
    ]
    # Scope category chip clicks strictly inside the category chip strip container
    # so we never accidentally match a game card favourite button.
    marked_strip = page.evaluate(
        """() => {
            const existing = document.querySelector('[data-oa-test-chip-strip]');
            if (existing) existing.removeAttribute('data-oa-test-chip-strip');
            const candidates = [];
            for (const el of document.querySelectorAll('div, section, nav, [role="tablist"], [role="group"]')) {
                if (el.querySelector('a[href^="#/play/"]')) continue;
                const style = getComputedStyle(el);
                if (style.display === 'none' || style.visibility === 'hidden') continue;
                const items = Array.from(el.querySelectorAll('button, [role="tab"]'));
                if (items.length < 5) continue;
                const labels = items.map(b => ((b.getAttribute('aria-label') || b.innerText || '').trim().toLowerCase()));
                const hasAll = labels.some(t => /^all\\b/.test(t));
                const hasPuzzle = labels.some(t => /\\bpuzzle\\b/.test(t));
                const hasCard = labels.some(t => /\\bcard/.test(t));
                const hasBoard = labels.some(t => /\\bboard/.test(t));
                const hasArcade = labels.some(t => /\\barcade\\b/.test(t));
                if (hasAll && hasPuzzle && hasCard && hasBoard && hasArcade) {
                    candidates.push({ el, count: items.length, depth: el.querySelectorAll('*').length });
                }
            }
            if (candidates.length === 0) return false;
            candidates.sort((a, b) => a.depth - b.depth);
            candidates[0].el.setAttribute('data-oa-test-chip-strip', 'true');
            return true;
        }"""
    )
    assert marked_strip, "Category chip strip container not found on Home"
    chip_strip = page.locator('[data-oa-test-chip-strip="true"]').first
    fav_exclude_re = re.compile(r"favou?rite|heart|pin|star", re.I)
    for pat, expected_count in chip_checks:
        rx = re.compile(rf"\b{pat}", re.I)
        candidates = chip_strip.locator('button, [role="tab"]')
        target_chip = None
        for i in range(candidates.count()):
            cand = candidates.nth(i)
            name = (cand.get_attribute("aria-label") or cand.inner_text() or "").strip()
            if fav_exclude_re.search(name):
                continue
            if rx.search(name):
                target_chip = cand
                break
        assert target_chip is not None, f"Category chip matching '{pat}' not found inside chip strip"
        target_chip.click(timeout=2000)
        page.wait_for_timeout(200)
        actual = page.locator('a[href^="#/play/"]').count()
        assert actual == expected_count, (
            f"Category '{pat}' filtered to {actual} cards, expected {expected_count}"
        )

    # Search bar filters live & clear restores 41
    search = page.locator('input[type="search"], input[placeholder*="search" i]').first
    assert search.is_visible(), "Search input not visible on Home"
    search.fill("chess")
    page.wait_for_timeout(250)
    filtered = page.locator('a[href^="#/play/"]')
    assert 1 <= filtered.count() < 41, f"Expected filtered count for 'chess', got {filtered.count()}"
    assert page.locator('a[href="#/play/chess"]').count() == 1, "Chess card missing in search results"

    clear_btn = page.get_by_role("button", name=re.compile(r"clear", re.I))
    if clear_btn.count() > 0 and clear_btn.first.is_visible():
        clear_btn.first.click(timeout=2000)
    else:
        search.fill("")
    page.wait_for_timeout(200)
    assert page.locator('a[href^="#/play/"]').count() == 41, "Clearing search did not restore 41 cards"

    assert_no_stubs(page)
    assert_no_bad_values(page)
    telemetry.assert_clean()


def t1_home_41_svg_icons(ctx: TestContext) -> None:
    _, page, telemetry = ctx.new_session(viewport="mobile_390")
    page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    page.wait_for_timeout(350)

    slugs_seen = page.evaluate(
        """() => Array.from(document.querySelectorAll('a[href^="#/play/"]'))
            .map(a => (a.getAttribute('href') || '').replace('#/play/', ''))"""
    )
    expected_slugs = {g.slug for g in GAMES}
    assert set(slugs_seen) == expected_slugs, (
        f"Home card slugs mismatch. missing={sorted(expected_slugs - set(slugs_seen))}, "
        f"extra={sorted(set(slugs_seen) - expected_slugs)}"
    )

    audit = page.evaluate(
        """() => {
            const cards = Array.from(document.querySelectorAll('a[href^="#/play/"]'));
            const missingSvg = [];
            const badViewBox = [];
            const tinySvg = [];
            const brokenImgs = [];
            const idCounts = {};

            for (const card of cards) {
                const slug = (card.getAttribute('href') || '').replace('#/play/', '');
                const imgs = card.querySelectorAll('img');
                for (const img of imgs) {
                    if (!img.complete || img.naturalWidth === 0) {
                        brokenImgs.push({ slug, src: img.getAttribute('src') });
                    }
                }
                const svg = card.querySelector('svg[viewBox="0 0 120 120"]') || card.querySelector('svg');
                if (!svg) {
                    missingSvg.push(slug);
                    continue;
                }
                const vb = svg.getAttribute('viewBox') || '';
                if (vb !== '0 0 120 120') {
                    badViewBox.push({ slug, vb });
                }
                const rect = svg.getBoundingClientRect();
                if (rect.width < 40 || rect.height < 40) {
                    tinySvg.push({ slug, w: rect.width, h: rect.height });
                }
                for (const el of svg.querySelectorAll('[id]')) {
                    const id = el.getAttribute('id');
                    if (id) idCounts[id] = (idCounts[id] || 0) + 1;
                }
            }
            const duplicateIds = Object.entries(idCounts).filter(([, n]) => n > 1);
            return { missingSvg, badViewBox, tinySvg, brokenImgs, duplicateIds };
        }"""
    )

    assert not audit["missingSvg"], f"Cards missing inline <svg>: {audit['missingSvg']}"
    assert not audit["brokenImgs"], f"Broken <img> tags in cards: {audit['brokenImgs']}"
    assert not audit["badViewBox"], f"Card SVGs without viewBox='0 0 120 120': {audit['badViewBox']}"
    assert not audit["tinySvg"], f"Card SVGs smaller than 40x40px: {audit['tinySvg']}"
    assert not audit["duplicateIds"], f"Duplicate SVG IDs across 41 icons: {audit['duplicateIds']}"

    telemetry.assert_clean()


def t1_favourites_persistence(ctx: TestContext) -> None:
    _, page, telemetry = ctx.new_session(viewport="mobile_390")
    page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    page.wait_for_timeout(350)

    # Toggle Chess on Home without navigating
    toggle_home_card_favourite(page, "chess")
    page.wait_for_timeout(300)
    assert "favourite" in page.locator("body").inner_text().lower(), (
        "Favourite Games shelf did not appear on Home after pinning Chess"
    )

    goto_tab(page, "favourites", ctx.base_url)
    page.wait_for_timeout(250)
    assert page.locator('a[href="#/play/chess"]').count() >= 1, (
        "Chess missing from #/favourites after pinning on Home"
    )

    # Toggle 2048 inside GameShell header
    open_game(page, ctx.base_url, "2048")
    fav_btn = find_header_button(page, r"favou?rite|heart|star")
    fav_btn.click(timeout=2000)
    page.wait_for_timeout(400)

    # Reload and verify both persist
    page.goto(f"{ctx.base_url}/#/favourites", wait_until="domcontentloaded")
    page.reload(wait_until="domcontentloaded")
    page.wait_for_timeout(450)
    assert page.locator('a[href="#/play/chess"]').count() >= 1, "Chess lost after reload"
    assert page.locator('a[href="#/play/2048"]').count() >= 1, "2048 lost after reload"

    # Unfavourite Chess from Home and verify removal persists
    goto_tab(page, "home", ctx.base_url)
    page.wait_for_timeout(250)
    toggle_home_card_favourite(page, "chess")
    page.wait_for_timeout(350)
    page.goto(f"{ctx.base_url}/#/favourites", wait_until="domcontentloaded")
    page.reload(wait_until="domcontentloaded")
    page.wait_for_timeout(400)
    assert page.locator('a[href="#/play/chess"]').count() == 0, "Chess should be removed after unfavouriting"
    assert page.locator('a[href="#/play/2048"]').count() >= 1, "2048 should still be favourited"

    telemetry.assert_clean()


def t1_settings_controls(ctx: TestContext) -> None:
    _, page, telemetry = ctx.new_session(viewport="mobile_390")
    page.goto(f"{ctx.base_url}/#/settings", wait_until="domcontentloaded")
    page.wait_for_timeout(350)

    body_text = page.locator("body").inner_text()
    # Check key Settings sections/controls exist
    for label, pattern in (
        ("Theme", r"theme|dark|light"),
        ("Sound Effects", r"sound|sfx"),
        ("Music", r"music"),
        ("Vibration", r"vibration|haptic"),
        ("Default Difficulty", r"difficulty"),
        ("Language", r"language|english"),
        ("Offline status", r"offline|cache|ready|update"),
        ("Reset", r"reset"),
    ):
        assert re.search(pattern, body_text, re.I), f"Settings page missing '{label}' control"

    # App version matches package.json when available
    expected_version = "1.0.0"
    if ctx.dist_dir is not None:
        pkg_path = ctx.dist_dir.parent / "package.json"
        if pkg_path.is_file():
            try:
                expected_version = json.loads(pkg_path.read_text(encoding="utf-8")).get("version", expected_version)
            except Exception:
                pass
    assert expected_version in body_text, (
        f"Expected app version '{expected_version}' on Settings page"
    )

    # Toggle Dark -> Light and verify theme-init localStorage + luminance shift
    dark_rgb, dark_bg = _resolve_bg_rgb(page)
    assert dark_rgb is not None, f"Could not resolve dark theme background color: {dark_bg!r}"
    theme_btn = page.get_by_role("switch", name=re.compile(r"dark|light|theme", re.I))
    if theme_btn.count() == 0:
        theme_btn = page.get_by_role("button", name=re.compile(r"^light$|light\s*(mode|theme)|switch to light|dark\s*mode", re.I))
    assert theme_btn.count() > 0, "Theme toggle button/switch not found in Settings"
    theme_btn.first.click(timeout=2000)
    page.wait_for_timeout(250)

    is_dark_after = page.evaluate("() => document.documentElement.classList.contains('dark')")
    assert not is_dark_after, "Expected <html> to drop 'dark' class after switching to Light theme"
    assert read_local_storage(page, "oa:theme") == "light", "Expected localStorage['oa:theme'] == 'light'"
    light_rgb, light_bg = _resolve_bg_rgb(page)
    assert light_rgb is not None, f"Could not resolve light theme background color: {light_bg!r}"
    assert _luminance(light_rgb) > _luminance(dark_rgb) + 80, (
        f"Light bg {light_rgb} (raw={light_bg!r}) not clearly brighter than dark bg {dark_rgb} (raw={dark_bg!r})"
    )

    # Install PWA Guide modal (must open visibly — no silent skip)
    install_btn = page.get_by_role("button", name=re.compile(r"install|add to home|how to install", re.I))
    assert install_btn.count() > 0, "Install PWA guide button not found in Settings"
    install_btn.first.click(timeout=2000)
    dialog = page.get_by_role("dialog")
    deadline = time.monotonic() + 2.0
    opened = False
    while time.monotonic() < deadline:
        if dialog.count() > 0 and dialog.last.is_visible():
            opened = True
            break
        page.wait_for_timeout(100)
    assert opened, "Install PWA guide button did not open a visible role='dialog' modal"
    d_text = dialog.last.inner_text()
    assert re.search(r"android|chrome", d_text, re.I), "Install guide missing Android/Chrome steps"
    assert re.search(r"ios|safari|share", d_text, re.I), "Install guide missing iOS/Safari steps"
    press_escape_and_wait_closed(page)

    assert_no_stubs(page)
    assert_no_bad_values(page)
    assert_no_overflow(page, "settings mobile_390")
    telemetry.assert_clean()


def t1_statistics_dashboard(ctx: TestContext) -> None:
    _, page, telemetry = ctx.new_session(viewport="mobile_390")
    page.goto(f"{ctx.base_url}/#/stats", wait_until="domcontentloaded")
    page.wait_for_timeout(350)

    body_text = page.locator("body").inner_text()
    assert re.search(r"\b41\b", body_text), "Statistics page should display '41' total games available"
    assert re.search(r"played", body_text, re.I), "Statistics page missing games played KPI"
    assert re.search(r"streak", body_text, re.I), "Statistics page missing daily streak KPI"

    # Native SVG charts rendered & zero NaN/undefined/Infinity in SVG geometry
    svg_audit = page.evaluate(
        """() => {
            const main = document.querySelector('main') || document.body;
            const svgs = Array.from(main.querySelectorAll('svg'));
            const bad = [];
            let chartSvgs = 0;
            for (const svg of svgs) {
                const r = svg.getBoundingClientRect();
                if (r.width >= 80 && r.height >= 40) chartSvgs++;
                const nodes = [svg, ...svg.querySelectorAll('*')];
                for (const el of nodes) {
                    for (const attr of [
                        'd', 'height', 'width', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-width',
                        'x', 'y', 'x1', 'y1', 'x2', 'y2', 'r', 'rx', 'ry',
                        'cx', 'cy', 'points', 'viewBox', 'transform'
                    ]) {
                        const val = el.getAttribute(attr);
                        if (val && /(NaN|undefined|Infinity)/i.test(val)) {
                            bad.push({ tag: el.tagName, attr, val });
                        }
                    }
                }
            }
            return { totalSvgs: svgs.length, chartSvgs, bad };
        }"""
    )
    assert not svg_audit["bad"], f"Invalid SVG geometry values in Statistics: {svg_audit['bad']}"
    assert svg_audit["chartSvgs"] >= 1, f"Expected native SVG chart(s) on Statistics, got {svg_audit}"

    assert_no_stubs(page)
    assert_no_bad_values(page)
    assert_no_overflow(page, "stats mobile_390")
    telemetry.assert_clean()


def get_tests() -> list[TestCase]:
    return [
        TestCase("t1_shell_identity_and_theme", 1, ["shell", "theme", "branding"], t1_shell_identity_and_theme, "Identity, dark #101114 theme, tagline, theme-color"),
        TestCase("t1_csp_and_security", 1, ["shell", "security", "csp"], t1_csp_and_security, "Strict CSP meta and zero external DOM URLs"),
        TestCase("t1_navigation_responsive", 1, ["shell", "nav", "responsive"], t1_navigation_responsive, "5-tab bottom bar (mobile/tablet), side rail (desktop), hidden in-game"),
        TestCase("t1_manifest_and_png_icons", 1, ["pwa", "manifest", "icons"], t1_manifest_and_png_icons, "Manifest fields and binary PNG IHDR dimensions"),
        TestCase("t1_sw_precache_completeness", 1, ["pwa", "sw", "offline"], t1_sw_precache_completeness, "SW activated+controlling and 100% precache of dist assets"),
        TestCase("t1_offline_fallback_page", 1, ["pwa", "offline"], t1_offline_fallback_page, "Self-contained offline.html with zero external URLs"),
        TestCase("t1_home_catalog_and_search", 1, ["home", "catalog", "search"], t1_home_catalog_and_search, "Fresh shelves hidden, 41 cards, category chips, live search"),
        TestCase("t1_home_41_svg_icons", 1, ["home", "icons", "svg"], t1_home_41_svg_icons, "All 41 inline SVG icons viewBox=120x120 and zero duplicate IDs"),
        TestCase("t1_favourites_persistence", 1, ["favourites", "storage"], t1_favourites_persistence, "Toggle fav on Home & GameShell, reload persistence, remove"),
        TestCase("t1_settings_controls", 1, ["settings", "theme", "pwa"], t1_settings_controls, "Settings controls, Light theme toggle, Install guide, version"),
        TestCase("t1_statistics_dashboard", 1, ["stats", "charts"], t1_statistics_dashboard, "Stats KPIs, native SVG charts, zero NaN/Infinity"),
    ]
