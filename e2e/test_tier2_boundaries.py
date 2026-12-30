"""Tier 2 opaque-box boundary, offline, viewport, routing, rule-probe & reset E2E tests."""

from __future__ import annotations

import re
import time
from typing import Any
from urllib.parse import urlparse

from playwright.sync_api import Locator, Page

from e2e.game_matrix import GAME_BY_SLUG, interact_game
from e2e.harness import (
    VIEWPORTS,
    TestCase,
    TestContext,
    assert_no_bad_values,
    assert_no_external_dom_urls,
    assert_no_overflow,
    assert_no_stubs,
    click_dialog_confirm,
    find_header_button,
    go_back,
    goto_tab,
    open_game,
    open_settings_reset_game,
    perform_pause_resume,
    perform_restart,
    press_escape_and_wait_closed,
    read_local_storage,
    select_game_mode,
    toggle_home_card_favourite,
    wait_for_sw_ready_and_active,
)

# ---------------------------------------------------------------------------
# Internal resilient opaque-box helpers
# ---------------------------------------------------------------------------

_CANONICAL_VIEWPORTS: dict[str, tuple[int, int]] = {
    "mobile_360": (360, 800),
    "mobile_390": (390, 844),
    "mobile_412": (412, 915),
    "tablet_768": (768, 1024),
    "desktop_1280": (1280, 800),
    "landscape_844": (844, 390),
}

_BAD_VALUE_RE = re.compile(r"\b(NaN|undefined|Infinity)\b|\[object Object\]")


def _viewport_size(vp_name: str) -> tuple[int, int]:
    spec = VIEWPORTS.get(vp_name)
    if isinstance(spec, dict):
        nested = spec.get("viewport")
        if isinstance(nested, dict) and "width" in nested and "height" in nested:
            return int(nested["width"]), int(nested["height"])
        if "width" in spec and "height" in spec:
            return int(spec["width"]), int(spec["height"])
    if isinstance(spec, (tuple, list)) and len(spec) == 2:
        return int(spec[0]), int(spec[1])
    return _CANONICAL_VIEWPORTS[vp_name]


def _get_origin(url: str) -> str:
    parsed = urlparse(url)
    return f"{parsed.scheme}://{parsed.netloc}"


def _server_hit_count(server: Any) -> int | None:
    if server is None:
        return None
    for attr in ("request_count", "hit_count"):
        val = getattr(server, attr, None)
        if isinstance(val, int):
            return val
        if callable(val):
            return int(val())
    for attr in ("get_requests", "requests_log"):
        val = getattr(server, attr, None)
        if callable(val):
            return len(val())
    for attr in ("requests", "request_log", "hits"):
        val = getattr(server, attr, None)
        if isinstance(val, (list, tuple)):
            return len(val)
    return None


def _find_search_input(page: Page) -> Locator:
    for loc in (
        page.get_by_role("searchbox"),
        page.locator('input[type="search"]'),
        page.get_by_placeholder(re.compile(r"search", re.I)),
        page.get_by_label(re.compile(r"search", re.I)),
        page.locator('main input[type="text"]'),
    ):
        if loc.count() > 0 and loc.first.is_visible():
            return loc.first
    raise AssertionError("Search input not found on Home screen")


def _catalog_slugs(page: Page) -> list[str]:
    """Return unique visible game slugs linked inside <main>."""
    hrefs = page.evaluate(
        """() => {
            const main = document.querySelector('main') || document.body;
            const anchors = Array.from(main.querySelectorAll('a[href^="#/play/"]'));
            const seen = new Set();
            const out = [];
            for (const a of anchors) {
                const r = a.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) continue;
                const href = a.getAttribute('href') || '';
                const slug = href.replace(/^#\\/play\\//, '').split('?')[0].split('/')[0];
                if (slug && !seen.has(slug)) {
                    seen.add(slug);
                    out.push(slug);
                }
            }
            return out;
        }"""
    )
    return list(hrefs)


def _wait_for_home_cards(page: Page, expected_min: int = 1, timeout_ms: int = 10000) -> list[str]:
    deadline = time.monotonic() + timeout_ms / 1000.0
    last: list[str] = []
    while time.monotonic() < deadline:
        last = _catalog_slugs(page)
        if len(last) >= expected_min:
            return last
        page.wait_for_timeout(150)
    return last


def _clear_search(page: Page, search_input: Locator) -> None:
    clear_btn = page.get_by_role("button", name=re.compile(r"clear(\s+search)?", re.I))
    if clear_btn.count() > 0 and clear_btn.first.is_visible():
        clear_btn.first.click()
    else:
        search_input.fill("")
    page.wait_for_timeout(200)


def _measure_catalog_grid(page: Page) -> dict[str, Any]:
    """Measure the main catalog grid (largest container of unique #/play/ links)."""
    return page.evaluate(
        """() => {
            const main = document.querySelector('main') || document.body;
            const anchors = Array.from(main.querySelectorAll('a[href^="#/play/"]'))
                .filter(a => {
                    const r = a.getBoundingClientRect();
                    return r.width > 0 && r.height > 0;
                });
            // Group anchors by nearest ancestor that holds >= 10 unique slugs (catalog grid).
            const counts = new Map();
            for (const a of anchors) {
                let p = a.parentElement;
                while (p && p !== main) {
                    const disp = getComputedStyle(p).display;
                    if (disp === 'grid' || disp === 'flex') {
                        const rect = p.getBoundingClientRect();
                        if (rect.width > 100) {
                            counts.set(p, (counts.get(p) || new Set()).add(a.getAttribute('href')));
                            if (disp === 'grid') break;
                        }
                    }
                    p = p.parentElement;
                }
            }
            let bestEl = null;
            let bestSize = 0;
            for (const [el, s] of counts.entries()) {
                if (s.size > bestSize) {
                    bestSize = s.size;
                    bestEl = el;
                }
            }
            const items = bestEl
                ? Array.from(bestEl.querySelectorAll(':scope > a[href^="#/play/"], :scope > * a[href^="#/play/"]'))
                : anchors;
            // Deduplicate by bounding rect center to avoid nested wrappers.
            const boxes = [];
            const seenHref = new Set();
            for (const a of items) {
                const href = a.getAttribute('href') || '';
                if (seenHref.has(href)) continue;
                const r = a.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) continue;
                seenHref.add(href);
                boxes.push({ x: r.left, y: r.top, w: r.width, h: r.height, href });
            }
            if (boxes.length === 0) {
                return { total: 0, row0Count: 0, minWidth: 0, boxes: [] };
            }
            boxes.sort((a, b) => (a.y - b.y) || (a.x - b.x));
            const topY = boxes[0].y;
            const row0 = boxes.filter(b => Math.abs(b.y - topY) <= 4);
            const minWidth = Math.min(...row0.map(b => b.w));
            return {
                total: boxes.length,
                row0Count: row0.length,
                minWidth,
                containerDisplay: bestEl ? getComputedStyle(bestEl).display : 'unknown',
            };
        }"""
    )


def _nav_geometry(page: Page) -> dict[str, Any] | None:
    return page.evaluate(
        """() => {
            const navs = Array.from(document.querySelectorAll('nav'))
                .filter(n => {
                    const r = n.getBoundingClientRect();
                    return r.width > 0 && r.height > 0 && getComputedStyle(n).visibility !== 'hidden';
                });
            if (navs.length === 0) return null;
            const r = navs[0].getBoundingClientRect();
            return {
                left: r.left,
                top: r.top,
                right: r.right,
                bottom: r.bottom,
                width: r.width,
                height: r.height,
                vw: window.innerWidth,
                vh: window.innerHeight,
            };
        }"""
    )


def _is_dialog_visible(page: Page) -> bool:
    for role in ("dialog", "alertdialog"):
        dialogs = page.get_by_role(role)
        for i in range(dialogs.count()):
            if dialogs.nth(i).is_visible():
                return True
    return False


def _click_dialog_cancel(page: Page, timeout_ms: int = 1500) -> bool:
    deadline = time.monotonic() + timeout_ms / 1000.0
    while time.monotonic() < deadline:
        dialogs = page.locator('[role="dialog"], [role="alertdialog"]')
        for i in range(dialogs.count()):
            dlg = dialogs.nth(i)
            if not dlg.is_visible():
                continue
            cancel_btn = dlg.get_by_role("button", name=re.compile(r"^(cancel|keep|close|no|go back)$", re.I))
            if cancel_btn.count() == 0:
                cancel_btn = dlg.get_by_role("button", name=re.compile(r"cancel|keep|close", re.I))
            if cancel_btn.count() > 0 and cancel_btn.first.is_visible():
                cancel_btn.first.click()
                page.wait_for_timeout(200)
                return True
        page.wait_for_timeout(100)
    return False


def _read_header_score(page: Page) -> int | None:
    """Read numeric Score value from the GameShell header (excluding Best score)."""
    val = page.evaluate(
        """() => {
            const header = document.querySelector('header');
            if (!header) return null;
            const text = header.innerText || '';
            const m = text.match(/score\\s*[:\\n]?\\s*([0-9][0-9,]*)/i);
            if (m) return parseInt(m[1].replace(/,/g, ''), 10);
            const candidates = Array.from(header.querySelectorAll('div, span')).filter(el => {
                const t = (el.textContent || '').trim();
                return /^score$/i.test(t);
            });
            for (const c of candidates) {
                const parent = c.parentElement;
                if (!parent) continue;
                const nums = (parent.textContent || '').match(/[0-9][0-9,]*/g);
                if (nums && nums.length > 0) return parseInt(nums[0].replace(/,/g, ''), 10);
            }
            return null;
        }"""
    )
    return int(val) if isinstance(val, int) else None


def _read_2048_board(page: Page) -> list[str]:
    """Read ordered tile values from the populated 2048 grid or positioned tile overlay."""
    return page.evaluate(
        """() => {
            const main = document.querySelector('main') || document.body;
            const pow2Re = /^(2|4|8|16|32|64|128|256|512|1024|2048|4096|8192)$/;
            const grids = Array.from(main.querySelectorAll('[role="grid"], div, section')).filter(el => {
                const style = getComputedStyle(el);
                if (style.display !== 'grid') return false;
                const ch = el.children.length;
                return ch === 16 || ch === 25;
            });
            let bestGrid = null;
            let bestCount = 0;
            for (const g of grids) {
                const vals = Array.from(g.children).map(c => (c.textContent || '').trim());
                const count = vals.filter(v => pow2Re.test(v)).length;
                if (count > bestCount) {
                    bestCount = count;
                    bestGrid = g;
                }
            }
            if (bestGrid && bestCount > 0) {
                return Array.from(bestGrid.children).map(c => (c.textContent || '').trim());
            }
            // Fallback: positioned tiles overlay (supports wrapper div > span tiles).
            const rawTiles = Array.from(main.querySelectorAll('div, span')).filter(el => {
                if (el.closest('header, button')) return false;
                const t = (el.textContent || '').trim();
                if (!pow2Re.test(t)) return false;
                const r = el.getBoundingClientRect();
                return r.width >= 20 && r.height >= 20;
            });
            const tileSet = new Set(rawTiles);
            // Keep innermost matching tile element per visual tile so wrapper+inner don't double-count.
            const tiles = rawTiles.filter(el => {
                for (const child of el.querySelectorAll('div, span')) {
                    if (tileSet.has(child)) return false;
                }
                return true;
            }).map(el => {
                const r = el.getBoundingClientRect();
                return `${Math.round(r.left)}:${Math.round(r.top)}:${(el.textContent || '').trim()}`;
            });
            tiles.sort();
            return tiles;
        }"""
    )


def _2048_tile_values(board: list[str]) -> list[int]:
    vals: list[int] = []
    for cell in board:
        if not cell:
            continue
        # Handle both plain "4" and positioned "x:y:4" formats
        token = cell.split(":")[-1].strip()
        if re.fullmatch(r"\d+", token):
            vals.append(int(token))
    return vals


def _2048_tile_count(board: list[str]) -> int:
    return len(_2048_tile_values(board))


def _find_sudoku_cells(page: Page) -> Locator:
    """Locate the 81 cells of the Sudoku 9x9 grid."""
    gridcells = page.locator('main [role="gridcell"]')
    if gridcells.count() == 81:
        return gridcells
    # Find a container holding exactly 81 buttons (or grid children).
    container_idx = page.evaluate(
        """() => {
            const main = document.querySelector('main') || document.body;
            const all = Array.from(main.querySelectorAll('*'));
            for (let i = 0; i < all.length; i++) {
                const el = all[i];
                const btns = el.querySelectorAll(':scope > button');
                if (btns.length === 81) {
                    el.setAttribute('data-oa-e2e-sudoku-grid', '1');
                    return 81;
                }
            }
            for (let i = 0; i < all.length; i++) {
                const el = all[i];
                if (getComputedStyle(el).display === 'grid' && el.querySelectorAll('button').length === 81) {
                    el.setAttribute('data-oa-e2e-sudoku-grid', '1');
                    return 81;
                }
            }
            return 0;
        }"""
    )
    if container_idx == 81:
        return page.locator('[data-oa-e2e-sudoku-grid="1"] button')
    return page.locator('main [role="grid"] button')


def _find_ttt_cells(page: Page) -> Locator:
    """Locate the 9 buttons of the Tic Tac Toe 3x3 board."""
    found = page.evaluate(
        """() => {
            const main = document.querySelector('main') || document.body;
            const all = Array.from(main.querySelectorAll('*'));
            for (const el of all) {
                const btns = Array.from(el.querySelectorAll(':scope > button'));
                if (btns.length === 9 && getComputedStyle(el).display === 'grid') {
                    el.setAttribute('data-oa-e2e-ttt-grid', '1');
                    return 9;
                }
            }
            for (const el of all) {
                const btns = el.querySelectorAll('button');
                if (btns.length === 9 && getComputedStyle(el).display === 'grid') {
                    el.setAttribute('data-oa-e2e-ttt-grid', '1');
                    return 9;
                }
            }
            return 0;
        }"""
    )
    if found == 9:
        return page.locator('[data-oa-e2e-ttt-grid="1"] button')
    return page.locator('main [role="gridcell"], main [role="grid"] button')


def _ttt_cell_mark(cell: Locator) -> str:
    txt = (cell.inner_text() or "").strip().upper()
    if txt in ("X", "O"):
        return txt
    aria = (cell.get_attribute("aria-label") or "").upper()
    if re.search(r"\bX\b", aria):
        return "X"
    if re.search(r"\bO\b", aria):
        return "O"
    svg_info = cell.evaluate(
        """el => {
            const svg = el.querySelector('svg');
            if (!svg) return '';
            const lines = svg.querySelectorAll('line, path').length;
            const circles = svg.querySelectorAll('circle, ellipse').length;
            if (circles > 0 && lines === 0) return 'O';
            if (lines >= 2) return 'X';
            return svg.outerHTML.slice(0, 60);
        }"""
    )
    return str(svg_info)


def _is_control_disabled(loc: Locator) -> bool:
    try:
        if loc.is_disabled():
            return True
    except Exception:
        pass
    aria_dis = (loc.get_attribute("aria-disabled") or "").lower()
    return aria_dis == "true"


def _snapshot_win_candidates(page: Page) -> list[str]:
    return list(
        page.evaluate(
            """() => {
                const norm = (s) => (s || '').replace(/\\s+/g, ' ').trim().toLowerCase();
                const out = new Set();
                for (const el of document.querySelectorAll('[role="dialog"], [role="alert"], [role="status"], main div, main section, main p, main h1, main h2, main h3, main h4')) {
                    if (el.closest('header')) continue;
                    const r = el.getBoundingClientRect();
                    if (r.width === 0 || r.height === 0) continue;
                    const t = norm(el.innerText);
                    if (t && t.length <= 240 && /(win|won|victory|winner|play again|rematch)/.test(t)) {
                        out.add(t);
                    }
                }
                return Array.from(out);
            }"""
        )
    )


def _assert_ttt_win_overlay(page: Page, before_texts: list[str]) -> Locator:
    """Strictly assert a new Tic Tac Toe win dialog/overlay appeared (ignores persistent HUD 'Wins: 0')."""
    info = page.evaluate(
        """(beforeList) => {
            const before = new Set(beforeList);
            const norm = (s) => (s || '').replace(/\\s+/g, ' ').trim().toLowerCase();
            const stripCounters = (s) => s.replace(/\\bwins?\\s*[:\\-]?\\s*\\d+\\b/gi, '');
            const winRe = /\\b(?:x|o|player\\s*[12]|you)\\s+(?:won|wins?)\\b|\\bvictory\\b|\\bwinner\\b/i;

            document.querySelectorAll('[data-oa-e2e-ttt-win]').forEach(el => el.removeAttribute('data-oa-e2e-ttt-win'));

            // 1) Prefer visible role="dialog"
            for (const dlg of document.querySelectorAll('[role="dialog"]')) {
                const r = dlg.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) continue;
                const cleaned = stripCounters(dlg.innerText || '');
                if (winRe.test(cleaned)) {
                    dlg.setAttribute('data-oa-e2e-ttt-win', '1');
                    return { found: true, kind: 'dialog', text: (dlg.innerText || '').trim().slice(0, 160) };
                }
            }

            // 2) Newly appearing visible overlay/banner outside <header>
            const cands = Array.from(document.querySelectorAll('[role="alert"], [role="status"], main div, main section, main p, main h1, main h2, main h3, main h4'))
                .filter(el => {
                    if (el.closest('header')) return false;
                    const r = el.getBoundingClientRect();
                    if (r.width === 0 || r.height === 0) return false;
                    const raw = norm(el.innerText);
                    if (!raw || raw.length > 240 || before.has(raw)) return false;
                    return winRe.test(stripCounters(el.innerText || ''));
                });
            // Prefer smallest matching container, or promote to parent if it holds a Play Again button.
            cands.sort((a, b) => (a.innerText || '').length - (b.innerText || '').length);
            if (cands.length > 0) {
                let target = cands[0];
                let p = target.parentElement;
                while (p && p !== document.body && !p.matches('header')) {
                    if ((p.innerText || '').length > 280) break;
                    const hasAction = Array.from(p.querySelectorAll('button')).some(b => /play\\s+again|rematch|new\\s+game/i.test((b.innerText || b.getAttribute('aria-label') || '')));
                    if (hasAction) {
                        target = p;
                        break;
                    }
                    p = p.parentElement;
                }
                target.setAttribute('data-oa-e2e-ttt-win', '1');
                return { found: true, kind: 'overlay', text: (target.innerText || '').trim().slice(0, 160) };
            }
            return { found: false, kind: 'none', text: '' };
        }""",
        before_texts,
    )
    assert info["found"], (
        "Expected Tic Tac Toe win dialog/overlay after 5-move win "
        "(persistent HUD 'Wins: 0' and header 'Restart' do not count)"
    )
    return page.locator('[data-oa-e2e-ttt-win="1"]').first


def _seed_ttt_win(page: Page, base_url: str, hold_sec: float = 0.0) -> None:
    open_game(page, base_url, "tic-tac-toe")
    switched = select_game_mode(page, re.compile(r"2\s*p|local|pass|friend|two\s*player", re.I))
    assert switched, "Could not switch Tic Tac Toe to 2P Local mode"
    page.wait_for_timeout(150)
    if hold_sec > 0:
        page.wait_for_timeout(int(hold_sec * 1000))
    cells = _find_ttt_cells(page)
    assert cells.count() == 9, f"Expected 9 Tic Tac Toe cells, found {cells.count()}"
    for idx in (0, 3, 1, 4):
        cells.nth(idx).click()
        page.wait_for_timeout(150)
    before_overlays = _snapshot_win_candidates(page)
    cells.nth(2).click()
    page.wait_for_timeout(200)
    _assert_ttt_win_overlay(page, before_overlays)


def _seed_2048_moves(page: Page, base_url: str, min_moves: int = 5) -> tuple[list[str], int]:
    open_game(page, base_url, "2048")
    page.wait_for_timeout(200)
    board_start = _read_2048_board(page)
    changed_moves = 0
    for key in ["ArrowLeft", "ArrowDown", "ArrowRight", "ArrowUp"] * 3:
        before = _read_2048_board(page)
        page.keyboard.press(key)
        page.wait_for_timeout(200)
        after = _read_2048_board(page)
        if after != before:
            changed_moves += 1
        if changed_moves >= min_moves and after != board_start:
            score = _read_header_score(page) or 0
            if score > 0:
                break
    assert changed_moves >= 1, "Could not execute any valid move in 2048"
    board_end = _read_2048_board(page)
    score_end = _read_header_score(page) or 0
    # Wait past 500ms debounce before flushing via Back.
    page.wait_for_timeout(850)
    return board_end, score_end


def _favourite_slugs(page: Page, base_url: str) -> list[str]:
    goto_tab(page, "favourites", base_url)
    page.wait_for_timeout(250)
    return _catalog_slugs(page)


def _ensure_favourite(page: Page, base_url: str, slug: str) -> None:
    if slug in _favourite_slugs(page, base_url):
        return
    goto_tab(page, "home", base_url)
    page.wait_for_timeout(200)
    toggled = False
    try:
        toggled = toggle_home_card_favourite(page, slug)
    except AssertionError:
        toggled = False
    if not toggled:
        # Fallback: toggle via GameShell header button only if not already favourited
        open_game(page, base_url, slug)
        fav_btn = find_header_button(page, re.compile(r"favou?rite|heart|star", re.I))
        pressed = (fav_btn.get_attribute("aria-pressed") or "").lower()
        aria = (fav_btn.get_attribute("aria-label") or "").lower()
        if pressed != "true" and not re.search(r"remove.*favou?rite|unfavou?rite", aria):
            fav_btn.click()
            page.wait_for_timeout(200)
        go_back(page)
    assert slug in _favourite_slugs(page, base_url), (
        f"Failed to mark {slug!r} as favourite (not present on #/favourites)"
    )


def _read_settings_toggle_state(page: Page, label_pattern: re.Pattern[str]) -> bool | None:
    """Locate a switch/checkbox toggle inside #/settings by accessible label or innermost row text."""
    switches = page.get_by_role("switch", name=label_pattern)
    if switches.count() > 0 and switches.first.is_visible():
        sw = switches.first
        checked = sw.get_attribute("aria-checked")
        if checked is not None:
            return checked == "true"
        return sw.is_checked()
    checks = page.get_by_role("checkbox", name=label_pattern)
    if checks.count() > 0 and checks.first.is_visible():
        return checks.first.is_checked()
    # Innermost row-level fallback: strictly 1 switch/checkbox inside row.
    return page.evaluate(
        """(patternStr) => {
            const re = new RegExp(patternStr, 'i');
            const rows = Array.from(document.querySelectorAll('main label, main div, main li, main tr, main section'));
            const matches = [];
            for (const row of rows) {
                const sws = row.querySelectorAll('[role="switch"], input[type="checkbox"]');
                if (sws.length !== 1) continue;
                const txt = (row.innerText || '').trim();
                if (!txt || txt.length > 180 || !re.test(txt)) continue;
                matches.push({ row, sw: sws[0], len: txt.length, nodes: row.querySelectorAll('*').length });
            }
            matches.sort((a, b) => (a.len - b.len) || (a.nodes - b.nodes));
            if (matches.length === 0) return null;
            const sw = matches[0].sw;
            const ac = sw.getAttribute('aria-checked');
            if (ac !== null) return ac === 'true';
            return Boolean(sw.checked);
        }""",
        label_pattern.pattern,
    )


def _shelf_has_slug(page: Page, heading_pattern: re.Pattern[str], slug: str) -> bool:
    return bool(
        page.evaluate(
            """([patternStr, slug]) => {
                const re = new RegExp(patternStr, 'i');
                const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4')).filter(h => {
                    if (h.closest('a[href^="#/play/"]')) return false;
                    return re.test((h.textContent || '').trim());
                });
                const hasOtherSectionHeading = (container, selfHeading) => {
                    const others = Array.from(container.querySelectorAll('h1, h2, h3, h4')).filter(o => {
                        if (o === selfHeading) return false;
                        if (o.closest('a[href^="#/play/"]')) return false;
                        const t = (o.textContent || '').trim();
                        return t.length > 0 && !re.test(t);
                    });
                    return others.length > 0;
                };
                for (const h of headings) {
                    let cur = h.parentElement;
                    while (cur && cur !== document.body) {
                        if (hasOtherSectionHeading(cur, h)) break;
                        const anyPlay = cur.querySelector('a[href^="#/play/"]');
                        if ((anyPlay && (cur.tagName === 'SECTION' || cur.tagName === 'DIV')) || cur.tagName === 'SECTION') {
                            const link = cur.querySelector(`a[href="#/play/${slug}"]`);
                            if (link) {
                                const r = link.getBoundingClientRect();
                                if (r.width > 0 && r.height > 0) return true;
                            }
                            return false;
                        }
                        cur = cur.parentElement;
                    }
                }
                return false;
            }""",
            [heading_pattern.pattern, slug],
        )
    )


def _find_minesweeper_cells(page: Page) -> dict[str, Any]:
    return page.evaluate(
        """() => {
            const main = document.querySelector('main') || document.body;
            const grids = Array.from(main.querySelectorAll('*')).filter(el => {
                if (getComputedStyle(el).display !== 'grid') return false;
                const btns = el.querySelectorAll(':scope > button');
                return btns.length >= 64;
            });
            if (grids.length === 0) return { count: 0, cols: 0 };
            const grid = grids[0];
            grid.setAttribute('data-oa-e2e-ms-grid', '1');
            const btns = Array.from(grid.querySelectorAll(':scope > button'));
            const firstTop = btns[0].getBoundingClientRect().top;
            const cols = btns.filter(b => Math.abs(b.getBoundingClientRect().top - firstTop) <= 3).length;
            return { count: btns.length, cols };
        }"""
    )


def _read_minesweeper_mine_count(page: Page) -> int | None:
    val = page.evaluate(
        """() => {
            const main = document.querySelector('main') || document.body;
            // Collect HUD text excluding buttons (avoids matching 'Flag' button + revealed cell '1').
            const clone = main.cloneNode(true);
            clone.querySelectorAll('button, [role="grid"]').forEach(el => el.remove());
            clone.querySelectorAll('div, p, li, tr, section, h1, h2, h3, h4, br').forEach(el => el.append('\\n'));
            clone.querySelectorAll('span, label, strong, b, em').forEach(el => el.append(' '));
            const body = clone.textContent || '';
            const patterns = [
                /mines?[ \\t]*(?:left|remaining)[ \\t]*[:\\-]?[ \\t]*(-?\\d+)/i,
                /flags?[ \\t]*(?:left|remaining)[ \\t]*[:\\-]?[ \\t]*(-?\\d+)/i,
                /mines?[ \\t]*[:\\-][ \\t]*(-?\\d+)/i,
                /flags?[ \\t]*[:\\-][ \\t]*(-?\\d+)/i,
                /\\b(?:left|remaining)[ \\t]*[:\\-]?[ \\t]*(-?\\d+)/i,
                /(-?\\d+)[ \\t]*(?:mines?|flags?[ \\t]*left|left|remaining)\\b/i,
                /💣[ \\t]*(-?\\d+)/,
                /🚩[ \\t]*\\d+[ \\t]*\\/[ \\t]*(\\d+)/,
            ];
            for (const p of patterns) {
                const m = body.match(p);
                if (m) return parseInt(m[1], 10);
            }
            // Fallback: number adjacent to a bomb/mine SVG icon
            for (const svg of main.querySelectorAll('svg')) {
                if (svg.closest('button, [role="grid"]')) continue;
                const meta = [
                    svg.getAttribute('aria-label') || '',
                    svg.getAttribute('class') || '',
                    svg.getAttribute('data-lucide') || '',
                    (svg.querySelector('title') || {}).textContent || '',
                ].join(' ');
                if (/mine|bomb/i.test(meta) && svg.parentElement) {
                    const m = (svg.parentElement.innerText || '').match(/(-?\\d+)/);
                    if (m) return parseInt(m[1], 10);
                }
            }
            return null;
        }"""
    )
    return int(val) if isinstance(val, int) else None


def _find_minesweeper_cell_states(page: Page) -> list[dict[str, Any]]:
    return page.evaluate(
        """() => {
            const grid = document.querySelector('[data-oa-e2e-ms-grid="1"]');
            if (!grid) return [];
            return Array.from(grid.querySelectorAll(':scope > button')).map((b, i) => {
                const txt = (b.textContent || '').trim();
                const aria = (b.getAttribute('aria-label') || '').toLowerCase();
                const cls = String(b.className || '').toLowerCase();
                const disabled = b.disabled || b.getAttribute('aria-disabled') === 'true';
                const dataFlagged = b.getAttribute('data-flagged') === 'true'
                    || b.getAttribute('data-state') === 'flagged'
                    || b.hasAttribute('data-flag');
                const flagSvg = Boolean(b.querySelector(
                    'svg[data-flag], svg[aria-label*="flag" i], svg[class*="flag" i], svg[data-lucide*="flag" i], svg.lucide-flag'
                )) || Array.from(b.querySelectorAll('svg title')).some(t => /flag/i.test(t.textContent || ''));
                const flagged = /flag/.test(aria)
                    || txt === '🚩'
                    || txt === 'F'
                    || dataFlagged
                    || /(^|[\\s_-])flag(ged)?([\\s_-]|$)/.test(cls)
                    || flagSvg;
                const revealed = disabled || /revealed|open|safe|empty|[0-8]\\s*adjacent/.test(aria) || (/^[1-8]$/.test(txt));
                return { i, txt, aria, disabled, flagged, revealed, bg: getComputedStyle(b).backgroundColor };
            });
        }"""
    )


def _trigger_reset_all_button(page: Page) -> None:
    btn = page.get_by_role(
        "button",
        name=re.compile(r"reset\s+all|delete\s+all|clear\s+all\s+data|factory\s+reset", re.I),
    )
    assert btn.count() > 0, "Reset All Data button not found in Settings"
    btn.first.scroll_into_view_if_needed()
    btn.first.click()
    page.wait_for_timeout(200)


# ---------------------------------------------------------------------------
# Tier 2 Test Functions
# ---------------------------------------------------------------------------


def t2_search_edge_cases(ctx: TestContext) -> None:
    """Empty, whitespace, non-matching, regex metachars, mixed case, punctuation, clear."""
    _context, page, telemetry = ctx.new_session("mobile_390")
    page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    initial = _wait_for_home_cards(page, expected_min=41)
    assert len(initial) == 41, f"Expected 41 initial games on Home, found {len(initial)}"

    search = _find_search_input(page)

    # Empty & whitespace return all 41
    search.fill("")
    page.wait_for_timeout(150)
    assert len(_catalog_slugs(page)) == 41, "Empty search did not return all 41 games"

    search.fill("   ")
    page.wait_for_timeout(150)
    assert len(_catalog_slugs(page)) == 41, "Whitespace search did not return all 41 games"

    # Non-matching + Clear search button
    search.fill("zzzzzzqx999")
    page.wait_for_timeout(200)
    assert len(_catalog_slugs(page)) == 0, "Non-matching search unexpectedly showed cards"
    clear_btn = page.get_by_role("button", name=re.compile(r"clear\s+search", re.I))
    assert clear_btn.count() > 0 and clear_btn.first.is_visible(), (
        "Expected 'Clear search' button for zero-match state"
    )
    clear_btn.first.click()
    page.wait_for_timeout(200)
    assert search.input_value() == "", "Clear search button did not empty input"
    assert len(_catalog_slugs(page)) == 41, "Clear search did not restore 41 cards"

    # Regex metacharacters must never throw or crash
    for probe in (".*", "[a-z]+", "(2048)", "\\", "^$", "zzz?", "zzz+"):
        search.fill(probe)
        page.wait_for_timeout(150)
        assert_no_bad_values(page)
        matches = _catalog_slugs(page)
        assert len(matches) == 0, (
            f"Regex metacharacter query {probe!r} unexpectedly matched {matches}"
        )

    # Mixed case & punctuation
    for query, expected_slug in (
        ("CHESS", "chess"),
        ("sUdOkU", "sudoku"),
        ("nuts & bolts", "nuts-and-bolts"),
        ("2048", "2048"),
    ):
        search.fill(query)
        page.wait_for_timeout(180)
        matches = _catalog_slugs(page)
        assert expected_slug in matches, (
            f"Search {query!r} missing expected slug {expected_slug!r}; got {matches}"
        )

    _clear_search(page, search)
    assert len(_catalog_slugs(page)) == 41, "Final clear did not restore all 41 games"
    telemetry.assert_clean()


def t2_offline_airplane_mode(ctx: TestContext) -> None:
    """Full Airplane Mode reload, 0 server hits, 5 tabs, and 1 game per category offline."""
    context, page, telemetry = ctx.new_session("mobile_390", service_workers="allow")
    page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    _wait_for_home_cards(page, expected_min=41)
    wait_for_sw_ready_and_active(page)

    telemetry.reset()
    hits_before = _server_hit_count(ctx.server)

    context.set_offline(True)
    page.reload(wait_until="domcontentloaded")
    page.wait_for_timeout(400)

    slugs = _wait_for_home_cards(page, expected_min=41, timeout_ms=10000)
    assert len(slugs) == 41, f"Offline reload did not render all 41 games (got {len(slugs)})"
    assert_no_bad_values(page)
    assert_no_stubs(page)

    # Navigate all 5 tabs offline
    for tab in ("home", "categories", "favourites", "stats", "settings"):
        goto_tab(page, tab, ctx.base_url)
        page.wait_for_timeout(200)
        assert_no_bad_values(page)
        assert_no_stubs(page)

    # Open & genuinely interact with 1 game per category offline
    sample_slugs = [
        "2048",              # puzzle
        "classic-solitaire", # card
        "tic-tac-toe",       # board
        "snake",             # arcade
        "word-guess",        # memory-word
    ]
    for slug in sample_slugs:
        spec = GAME_BY_SLUG[slug]
        open_game(page, ctx.base_url, slug)
        assert_no_stubs(page, game_slug=slug)
        assert_no_bad_values(page)
        proof = interact_game(page, spec)
        assert proof, f"Offline interaction produced no proof of mutation for {slug}"
        go_back(page)

    hits_after = _server_hit_count(ctx.server)
    if hits_before is not None and hits_after is not None:
        assert hits_after == hits_before, (
            f"Expected 0 server hits during offline airplane mode, got {hits_after - hits_before}"
        )

    telemetry.assert_clean(allow_offline_aborts=False)


def t2_viewports_overflow(ctx: TestContext) -> None:
    """6-viewport overflow audit + strict 4-col at 360px, 5-6 col tablet, >=6 col & rail desktop."""
    sample_routes = ["/#/", "/#/categories", "/#/stats", "/#/settings"]
    sample_games = ["2048", "sudoku", "chess", "snake", "word-guess"]

    for vp_name in ("mobile_360", "mobile_390", "mobile_412", "tablet_768", "desktop_1280", "landscape_844"):
        _context, page, telemetry = ctx.new_session(vp_name)
        vp_w, vp_h = _viewport_size(vp_name)
        page.set_viewport_size({"width": vp_w, "height": vp_h})

        for route in sample_routes:
            page.goto(f"{ctx.base_url}{route}", wait_until="domcontentloaded")
            page.wait_for_timeout(300)
            if route == "/#/":
                _wait_for_home_cards(page, expected_min=41)
                grid = _measure_catalog_grid(page)
                assert grid["total"] >= 41, (
                    f"{vp_name}: expected >=41 catalog cards, got {grid}"
                )
                nav = _nav_geometry(page)
                assert nav is not None, f"{vp_name}: navigation bar not visible on Home"

                if vp_name == "mobile_360":
                    assert grid["row0Count"] == 4, (
                        f"360x800 must show strictly 4 columns on row 0, got {grid}"
                    )
                    assert grid["minWidth"] >= 64, (
                        f"360x800 tile width must be >=64px, got {grid['minWidth']}"
                    )
                    assert nav["bottom"] >= vp_h - 16, (
                        f"360x800 nav should be docked at bottom, got {nav}"
                    )
                elif vp_name in ("mobile_390", "mobile_412"):
                    assert grid["row0Count"] == 4, (
                        f"{vp_name} expected 4 columns on row 0, got {grid}"
                    )
                elif vp_name == "tablet_768":
                    assert 5 <= grid["row0Count"] <= 6, (
                        f"768x1024 expected 5-6 columns, got {grid}"
                    )
                elif vp_name == "desktop_1280":
                    assert grid["row0Count"] >= 6, (
                        f"1280x800 expected >=6 columns, got {grid}"
                    )
                    assert nav["left"] <= 16 and nav["height"] >= vp_h * 0.5, (
                        f"1280x800 expected left side rail nav, got {nav}"
                    )
                elif vp_name == "landscape_844":
                    assert grid["row0Count"] >= 4, (
                        f"844x390 expected >=4 columns, got {grid}"
                    )

            assert_no_overflow(page, label=f"{vp_name}:{route}")
            assert_no_bad_values(page)

        for slug in sample_games:
            open_game(page, ctx.base_url, slug)
            page.wait_for_timeout(250)
            assert_no_overflow(page, label=f"{vp_name}:play/{slug}")
            assert_no_bad_values(page)
            if vp_name == "landscape_844":
                back_btn = find_header_button(page, re.compile(r"back|exit", re.I))
                box = back_btn.bounding_box()
                assert box is not None and box["x"] >= -1 and box["x"] + box["width"] <= vp_w + 2 and box["y"] >= -1 and box["y"] + box["height"] <= vp_h + 2, (
                    f"landscape_844 header Back button off-screen in {slug}: {box}"
                )

        telemetry.assert_clean()


def t2_invalid_routes(ctx: TestContext) -> None:
    """Invalid hash routes recover gracefully with zero uncaught errors or blank screens."""
    _context, page, telemetry = ctx.new_session("mobile_390")
    invalid_routes = [
        "#/play/nonexistent-game",
        "#/bogus",
        "#/completely/invalid/path",
        "#/categories/unknown-category",
    ]
    for route in invalid_routes:
        page.goto(f"{ctx.base_url}/{route}", wait_until="domcontentloaded")
        page.wait_for_timeout(350)
        body_text = (page.locator("body").inner_text() or "").strip()
        assert len(body_text) > 10, f"Blank screen rendered for invalid route {route}"
        assert_no_bad_values(page)
        assert_no_stubs(page)

        # Verify user has a recovery path inside <main> (outside persistent BottomNav <nav>)
        home_link = page.locator(
            'main a[href="#/"], main a[href="/#/"], main a[href="#/categories"], main button'
        ).filter(has_text=re.compile(r"home|back|browse|all\s+games|categor", re.I))
        is_on_home = len(_catalog_slugs(page)) == 41
        assert is_on_home or home_link.count() > 0, (
            f"Invalid route {route} has no in-content recovery action outside <nav>"
        )
        if not is_on_home and home_link.count() > 0:
            target_href = (home_link.first.get_attribute("href") or "").strip()
            home_link.first.click()
            page.wait_for_timeout(250)
            if route == "#/categories/unknown-category" and target_href == "#/categories":
                cat_links = page.locator('main a[href^="#/categories/"]')
                assert cat_links.count() > 0, (
                    f"Recovery action from {route} did not restore Categories view"
                )
            else:
                recovered = _wait_for_home_cards(page, expected_min=41, timeout_ms=5000)
                assert len(recovered) == 41, (
                    f"Recovery action from {route} did not return to Home catalog"
                )

    telemetry.assert_clean()


def t2_rapid_switching_and_escape(ctx: TestContext) -> None:
    """Rapid tab cycling, game open/back churn, pause/restart spam & Escape closes modals."""
    _context, page, telemetry = ctx.new_session("mobile_390")
    page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    _wait_for_home_cards(page, expected_min=41)

    # Rapid cycling across all 5 nav tabs twice
    tabs = ["home", "categories", "favourites", "stats", "settings"]
    for tab in tabs * 2:
        goto_tab(page, tab, ctx.base_url)
        page.wait_for_timeout(60)
    page.wait_for_timeout(250)
    assert "settings" in page.url.lower(), f"Expected final route #/settings, got {page.url}"
    assert_no_bad_values(page)

    # Rapid game open / back churn
    for slug in ("2048", "chess", "snake"):
        open_game(page, ctx.base_url, slug)
        page.wait_for_timeout(120)
        go_back(page)
        page.wait_for_timeout(100)
    assert not _is_dialog_visible(page), "Lingering dialog after rapid game open/back"
    assert _nav_geometry(page) is not None, "BottomNav missing after rapid game open/back"

    # Pause/Resume 5x spam & Restart 3x spam on snake and 2048
    for slug in ("snake", "2048"):
        open_game(page, ctx.base_url, slug)
        for _ in range(5):
            perform_pause_resume(page)
        assert not _is_dialog_visible(page), f"Overlay still visible after pause/resume spam in {slug}"

        for _ in range(3):
            restart_btn = find_header_button(page, re.compile(r"restart|new\s+game", re.I))
            restart_btn.click()
            click_dialog_confirm(page, timeout_ms=500)
            page.wait_for_timeout(120)
        assert_no_bad_values(page)

        # Escape closes Instructions modal
        help_btn = find_header_button(page, re.compile(r"help|instruction|how\s+to\s+play|rules|info", re.I))
        help_btn.click()
        page.wait_for_timeout(200)
        assert _is_dialog_visible(page), f"Instructions dialog did not open in {slug}"
        press_escape_and_wait_closed(page)
        assert not _is_dialog_visible(page), f"Escape did not close Instructions dialog in {slug}"

        # Escape closes Pause overlay
        pause_btn = find_header_button(page, re.compile(r"pause", re.I))
        pause_btn.click()
        page.wait_for_timeout(200)
        assert _is_dialog_visible(page), f"Pause overlay did not open in {slug}"
        press_escape_and_wait_closed(page)
        assert not _is_dialog_visible(page), f"Escape did not close Pause overlay in {slug}"

        go_back(page)

    # Escape closes Reset confirmation dialog
    goto_tab(page, "settings", ctx.base_url)
    _trigger_reset_all_button(page)
    assert _is_dialog_visible(page), "Reset confirmation dialog did not open"
    press_escape_and_wait_closed(page)
    assert not _is_dialog_visible(page), "Escape did not close Reset confirmation dialog"

    telemetry.assert_clean()


def t2_rule_2048_noop_and_score(ctx: TestContext) -> None:
    """2048: extra ArrowLeft when packed does not spawn or score; score deltas positive & even."""
    _context, page, telemetry = ctx.new_session("mobile_390")
    open_game(page, ctx.base_url, "2048")
    page.wait_for_timeout(250)

    # Pack tiles fully to the left wall
    prev = _read_2048_board(page)
    stable_hits = 0
    for _ in range(16):
        page.keyboard.press("ArrowLeft")
        page.wait_for_timeout(160)
        curr = _read_2048_board(page)
        if curr == prev:
            stable_hits += 1
            if stable_hits >= 2:
                break
        else:
            stable_hits = 0
            prev = curr

    assert stable_hits >= 2, "Failed to pack 2048 board left to confirm no-op state"
    board_before = _read_2048_board(page)
    score_before = _read_header_score(page) or 0
    tiles_before = _2048_tile_count(board_before)

    # Extra ArrowLeft must be a pure no-op
    page.keyboard.press("ArrowLeft")
    page.wait_for_timeout(300)
    board_after = _read_2048_board(page)
    score_after = _read_header_score(page) or 0
    tiles_after = _2048_tile_count(board_after)

    assert board_after == board_before, f"No-op ArrowLeft mutated 2048 board: {board_before} -> {board_after}"
    assert tiles_after == tiles_before, f"No-op ArrowLeft spawned a tile: {tiles_before} -> {tiles_after}"
    assert score_after == score_before, f"No-op ArrowLeft changed score: {score_before} -> {score_after}"

    # Verify positive even score deltas whenever tiles actually merge
    last_score = score_after
    moved_count = 0
    merge_count = 0
    for key in ["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"] * 10:
        b0 = _read_2048_board(page)
        vals0 = _2048_tile_values(b0)
        page.keyboard.press(key)
        page.wait_for_timeout(180)
        b1 = _read_2048_board(page)
        vals1 = _2048_tile_values(b1)
        if b1 != b0:
            moved_count += 1
            # A non-merge valid move spawns 1 new tile (2 or 4), so len increases by 1.
            # If len did NOT increase by 1 (or sum grew by > 4), tiles merged!
            merged = len(vals1) <= len(vals0) or (sum(vals1) - sum(vals0)) > 4
            cur_score = _read_header_score(page)
            assert cur_score is not None, "Could not read 2048 header score after valid move"
            if merged:
                merge_count += 1
                delta = cur_score - last_score
                assert delta > 0 and delta % 2 == 0, (
                    f"2048 tiles merged ({vals0} -> {vals1}) but score did not increase by a positive even delta: "
                    f"{last_score} -> {cur_score}"
                )
                last_score = cur_score
            elif cur_score != last_score:
                delta = cur_score - last_score
                assert delta > 0 and delta % 2 == 0, (
                    f"Invalid 2048 score delta {delta} ({last_score} -> {cur_score})"
                )
                last_score = cur_score
        if merge_count >= 1 and last_score > score_after and moved_count >= 4:
            break

    assert moved_count > 0, "Expected valid moves after packing 2048 left"
    assert merge_count > 0, "Expected at least one tile merge in 2048 to verify scoring"
    assert last_score > score_after, (
        f"Expected 2048 score to strictly increase after merges ({score_after} -> {last_score})"
    )
    telemetry.assert_clean()


def t2_rule_sudoku_givens_notes_erase(ctx: TestContext) -> None:
    """Sudoku: 81 cells; givens immutable; empty cell accepts digit, notes toggle, erase."""
    _context, page, telemetry = ctx.new_session("mobile_390")
    open_game(page, ctx.base_url, "sudoku")
    page.wait_for_timeout(300)

    cells = _find_sudoku_cells(page)
    assert cells.count() == 81, f"Expected 81 Sudoku cells, found {cells.count()}"

    given_idx = -1
    given_val = ""
    empty_indices: list[int] = []
    for i in range(81):
        txt = (cells.nth(i).inner_text() or "").strip()
        if re.fullmatch(r"[1-9]", txt) and given_idx == -1:
            given_idx = i
            given_val = txt
        elif txt == "":
            empty_indices.append(i)

    assert given_idx >= 0, "Sudoku board had no given (pre-filled) cells"
    assert len(empty_indices) >= 2, "Sudoku board had fewer than 2 empty cells"

    # Attempt to overwrite a given cell (if disabled, immutability is enforced at control level)
    alt_digit = "1" if given_val != "1" else "2"
    given_cell = cells.nth(given_idx)
    if not _is_control_disabled(given_cell):
        given_cell.click()
        page.keyboard.press(alt_digit)
        page.wait_for_timeout(150)
    assert (given_cell.inner_text() or "").strip() == given_val, (
        f"Given cell {given_idx} mutated from {given_val} after pressing {alt_digit}"
    )

    # Enter digit into empty cell
    target_idx = empty_indices[0]
    cells.nth(target_idx).click()
    page.keyboard.press("5")
    page.wait_for_timeout(150)
    if (cells.nth(target_idx).inner_text() or "").strip() != "5":
        pad_btn = page.locator("main button").filter(has_text=re.compile(r"^5$"))
        if pad_btn.count() > 0:
            pad_btn.last.click()
            page.wait_for_timeout(150)
    assert "5" in (cells.nth(target_idx).inner_text() or ""), (
        f"Empty Sudoku cell {target_idx} did not accept digit '5'"
    )

    # Erase user digit
    erase_btn = page.get_by_role("button", name=re.compile(r"erase|clear|delete", re.I))
    assert erase_btn.count() > 0, "Sudoku Erase button not found"
    cells.nth(target_idx).click()
    erase_btn.first.click()
    page.wait_for_timeout(150)
    assert (cells.nth(target_idx).inner_text() or "").strip() == "", (
        f"Erase did not clear user digit from cell {target_idx}"
    )

    # Erase must NOT remove a given cell
    if not _is_control_disabled(given_cell):
        given_cell.click()
        erase_btn.first.click()
        page.wait_for_timeout(150)
    assert (given_cell.inner_text() or "").strip() == given_val, (
        f"Erase mutated given cell {given_idx}"
    )

    # Toggle Notes mode and verify true pencil-note state (two simultaneous notes '3' & '4')
    notes_btn = page.get_by_role("button", name=re.compile(r"notes?|pencil", re.I))
    assert notes_btn.count() > 0, "Sudoku Notes toggle button not found"
    notes_btn.first.click()
    page.wait_for_timeout(150)
    notes_pressed = (notes_btn.first.get_attribute("aria-pressed") or notes_btn.first.get_attribute("aria-checked") or "").lower()
    if notes_pressed:
        assert notes_pressed == "true", f"Expected Notes toggle aria-pressed='true', got {notes_pressed!r}"

    note_idx = empty_indices[1]
    cells.nth(note_idx).click()
    for note_digit in ("3", "4"):
        page.keyboard.press(note_digit)
        page.wait_for_timeout(120)
        cur_txt = (cells.nth(note_idx).inner_text() or "").strip()
        cur_aria = (cells.nth(note_idx).get_attribute("aria-label") or "").lower()
        if note_digit not in cur_txt and note_digit not in cur_aria:
            pad_btn = page.locator("main button").filter(has_text=re.compile(rf"^{note_digit}$"))
            if pad_btn.count() > 0:
                pad_btn.last.click()
                page.wait_for_timeout(120)

    note_cell = cells.nth(note_idx)
    note_text = (note_cell.inner_text() or "").strip()
    note_aria = (note_cell.get_attribute("aria-label") or "").lower()
    has_3 = "3" in note_text or "3" in note_aria
    has_4 = "4" in note_text or "4" in note_aria
    assert has_3 and has_4, (
        f"Notes mode did not store multiple pencil notes ('3' and '4') simultaneously in cell {note_idx} "
        f"(text={note_text!r}, aria={note_aria!r}) — Notes toggle may be committing normal digits!"
    )

    # Toggle notes back off cleanly
    notes_btn.first.click()
    page.wait_for_timeout(100)
    telemetry.assert_clean()


def t2_rule_tic_tac_toe_occupied_and_win(ctx: TestContext) -> None:
    """Tic Tac Toe: occupied cell immutable; 2P Local 5-move win triggers overlay & Play Again clears."""
    _context, page, telemetry = ctx.new_session("mobile_390")
    open_game(page, ctx.base_url, "tic-tac-toe")
    switched = select_game_mode(page, re.compile(r"2\s*p|local|pass|friend|two\s*player", re.I))
    assert switched, "Could not switch Tic Tac Toe to 2P Local mode"
    page.wait_for_timeout(200)

    cells = _find_ttt_cells(page)
    assert cells.count() == 9, f"Expected 9 Tic Tac Toe cells, found {cells.count()}"

    # Place X at cell 0
    cells.nth(0).click()
    page.wait_for_timeout(150)
    mark0 = _ttt_cell_mark(cells.nth(0))
    assert mark0 == "X", f"Expected cell 0 to be X, got {mark0!r}"

    # Clicking occupied cell 0 must NOT overwrite or skip O's turn (disabled cell enforces this cleanly)
    if not _is_control_disabled(cells.nth(0)):
        cells.nth(0).click()
        page.wait_for_timeout(150)
    assert _ttt_cell_mark(cells.nth(0)) == "X", "Occupied cell 0 was overwritten!"

    # Play remaining 4 moves: O at 3, X at 1, O at 4, X at 2
    cells.nth(3).click()
    page.wait_for_timeout(150)
    assert _ttt_cell_mark(cells.nth(3)) == "O", (
        "Turn skipped after clicking occupied cell 0 (cell 3 did not become O)"
    )
    cells.nth(1).click()
    page.wait_for_timeout(150)
    cells.nth(4).click()
    page.wait_for_timeout(150)
    before_overlays = _snapshot_win_candidates(page)
    cells.nth(2).click()
    page.wait_for_timeout(250)

    win_overlay = _assert_ttt_win_overlay(page, before_overlays)

    play_again = win_overlay.get_by_role("button", name=re.compile(r"play\s+again|rematch|new\s+game|restart", re.I))
    if play_again.count() == 0:
        # Fallback: non-header action button explicitly labelled Play Again / Rematch / New Game
        play_again = page.locator("main").get_by_role("button", name=re.compile(r"play\s+again|rematch|new\s+game", re.I))
    assert play_again.count() > 0, "Play Again button missing on Win overlay (header Restart does not count)"
    play_again.first.click()
    page.wait_for_timeout(250)

    cells_after = _find_ttt_cells(page)
    for i in range(9):
        m = _ttt_cell_mark(cells_after.nth(i))
        assert m == "", f"Cell {i} not cleared after Play Again: {m!r}"

    telemetry.assert_clean()


def t2_rule_minesweeper_first_click_and_flag(ctx: TestContext) -> None:
    """Minesweeper: 3 fresh restarts never lose on first click; flag decrements mines; revealed un-flaggable."""
    _context, page, telemetry = ctx.new_session("mobile_390")
    open_game(page, ctx.base_url, "minesweeper")
    page.wait_for_timeout(250)

    loss_re = re.compile(r"game\s*over|you\s*lost|boom|hit\s*a\s*mine|defeat", re.I)

    for trial in range(3):
        if trial > 0:
            perform_restart(page)
            page.wait_for_timeout(200)
        info = _find_minesweeper_cells(page)
        assert info["count"] >= 64, f"Expected Minesweeper grid (>=64 cells), got {info}"
        click_idx = info["count"] // 2 if trial == 0 else 0 if trial == 1 else info["count"] // 2 + 1
        page.locator('[data-oa-e2e-ms-grid="1"] > button').nth(click_idx).click()
        page.wait_for_timeout(250)

        dlg = page.get_by_role("dialog")
        if dlg.count() > 0 and dlg.first.is_visible():
            assert not loss_re.search(dlg.first.inner_text() or ""), (
                f"Minesweeper first click caused immediate loss on trial {trial + 1}!"
            )
        states = _find_minesweeper_cell_states(page)
        revealed_count = sum(1 for s in states if s["revealed"])
        assert revealed_count >= 1, f"First click revealed 0 cells on trial {trial + 1}"

    # Flag mode check
    mines_before = _read_minesweeper_mine_count(page)
    assert mines_before is not None, "Could not read Minesweeper mine counter before flagging"
    flag_btn = page.get_by_role("button", name=re.compile(r"\bflag\b", re.I))
    assert flag_btn.count() > 0, "Minesweeper Flag mode toggle button not found"
    flag_btn.first.click()
    page.wait_for_timeout(150)

    states = _find_minesweeper_cell_states(page)
    unrevealed = [s for s in states if not s["revealed"] and not s["flagged"]]
    revealed = [s for s in states if s["revealed"]]
    assert unrevealed, "No unrevealed Minesweeper cell found to flag"
    assert revealed, "No revealed Minesweeper cell found to verify un-flaggable rule"

    target_idx = unrevealed[0]["i"]
    grid_btns = page.locator('[data-oa-e2e-ms-grid="1"] > button')
    grid_btns.nth(target_idx).click()
    page.wait_for_timeout(150)

    states_after = _find_minesweeper_cell_states(page)
    assert (
        states_after[target_idx]["flagged"]
        or states_after[target_idx]["aria"] != states[target_idx]["aria"]
        or states_after[target_idx]["bg"] != states[target_idx]["bg"]
    ), "Flagging unrevealed cell produced no visual/ARIA marker"
    mines_after = _read_minesweeper_mine_count(page)
    assert mines_after is not None, "Could not read Minesweeper mine counter after flagging"
    assert mines_after == mines_before - 1, (
        f"Expected remaining mines to decrement by 1 ({mines_before} -> {mines_before - 1}), got {mines_after}"
    )

    # Clicking revealed cell in Flag mode must NOT flag or mutate it (disabled button enforces this cleanly)
    rev_idx = revealed[0]["i"]
    rev_before = states_after[rev_idx]
    rev_btn = grid_btns.nth(rev_idx)
    if not _is_control_disabled(rev_btn):
        rev_btn.click()
        page.wait_for_timeout(150)
    states_after_rev = _find_minesweeper_cell_states(page)
    rev_after = states_after_rev[rev_idx]
    assert (
        not rev_after["flagged"]
        and rev_after["aria"] == rev_before["aria"]
        and rev_after["txt"] == rev_before["txt"]
    ), (
        f"Revealed Minesweeper cell {rev_idx} was mutated on Flag click: {rev_before} -> {rev_after}"
    )
    mines_after_rev = _read_minesweeper_mine_count(page)
    assert mines_after_rev is not None, "Could not read Minesweeper mine counter after clicking revealed cell"
    assert mines_after_rev == mines_after, (
        f"Clicking revealed cell in Flag mode changed mine count: {mines_after} -> {mines_after_rev}"
    )

    telemetry.assert_clean()


def t2_rule_word_guess_invalid_and_valid(ctx: TestContext) -> None:
    """Word Guess: QQQQQ rejected without consuming row 1; CRANE submits with 5 colored tiles."""
    _context, page, telemetry = ctx.new_session("mobile_390")
    open_game(page, ctx.base_url, "word-guess")
    page.wait_for_timeout(300)

    def _tile_snapshot() -> list[dict[str, str]]:
        return page.evaluate(
            """() => {
                const main = document.querySelector('main') || document.body;
                const raw = Array.from(main.querySelectorAll('div, span')).filter(el => {
                    const r = el.getBoundingClientRect();
                    if (r.width < 28 || r.width > 80 || r.height < 28 || r.height > 80) return false;
                    if (el.closest('button, header')) return false;
                    if (Math.abs(r.width - r.height) > 12) return false;
                    // Allow leaf or wrapped tile (e.g. <div><span>C</span></div>)
                    const t = (el.textContent || '').trim();
                    return t.length <= 1 && el.children.length <= 1;
                });
                const rawSet = new Set(raw);
                // Keep outer tile wrapper when both parent div and inner span match geometry
                const tiles = raw.filter(el => !rawSet.has(el.parentElement));
                tiles.sort((a, b) => {
                    const ra = a.getBoundingClientRect();
                    const rb = b.getBoundingClientRect();
                    if (Math.abs(ra.top - rb.top) > 10) return ra.top - rb.top;
                    return ra.left - rb.left;
                });
                return tiles.slice(0, 10).map(el => {
                    const p = el.parentElement;
                    const pr = p ? p.getBoundingClientRect() : null;
                    const compactParent = p && !p.matches('main, header, body') && pr && pr.width <= 84 && pr.height <= 84 ? p : null;
                    let bg = getComputedStyle(el).backgroundColor;
                    if ((!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') && compactParent) {
                        bg = getComputedStyle(compactParent).backgroundColor;
                    }
                    const aria = ((el.getAttribute('aria-label') || '') || (compactParent ? (compactParent.getAttribute('aria-label') || '') : '')).toLowerCase();
                    const state = ((el.getAttribute('data-state') || '') || (compactParent ? (compactParent.getAttribute('data-state') || '') : '')).toLowerCase();
                    return {
                        txt: (el.textContent || '').trim().toUpperCase(),
                        bg,
                        aria,
                        cls: String(el.className || ''),
                        state,
                    };
                });
            }"""
        )

    def _key_snapshot() -> dict[str, dict[str, str]]:
        return page.evaluate(
            """() => {
                const out = {};
                for (const btn of document.querySelectorAll('main button')) {
                    const t = (btn.textContent || '').trim().toUpperCase();
                    if (['C', 'R', 'A', 'N', 'E'].includes(t)) {
                        out[t] = {
                            bg: getComputedStyle(btn).backgroundColor,
                            cls: String(btn.className || ''),
                            aria: (btn.getAttribute('aria-label') || '').toLowerCase(),
                            state: (btn.getAttribute('data-state') || '').toLowerCase(),
                        };
                    }
                }
                return out;
            }"""
        )

    before_tiles = _tile_snapshot()
    assert len(before_tiles) >= 5, f"Expected >=5 Word Guess board tiles, found {len(before_tiles)}"
    default_bg = before_tiles[0]["bg"]
    default_keys = _key_snapshot()
    assert len(default_keys) >= 5, f"Expected on-screen QWERTY buttons for C,R,A,N,E; got {default_keys}"

    # Type invalid gibberish word QQQQQ + Enter
    for ch in "QQQQQ":
        page.keyboard.press(ch)
        page.wait_for_timeout(50)
    page.keyboard.press("Enter")
    page.wait_for_timeout(350)

    # Confirm row 1 was NOT evaluated as a submitted guess (neither aria/state nor tile colors!)
    after_invalid = _tile_snapshot()
    eval_keywords = ("correct", "present", "absent", "wrong", "miss", "exact", "in word", "not in word")
    evaluated_invalid = [
        t for t in after_invalid[:5]
        if any(k in t["aria"] for k in eval_keywords)
        or t["state"] in ("correct", "present", "absent", "wrong", "miss")
        or t["bg"] != default_bg
    ]
    assert not evaluated_invalid, (
        f"Invalid word QQQQQ should be rejected, but row 1 evaluated (default_bg={default_bg}): {evaluated_invalid}"
    )

    # Verify row 1 remained editable (not silently locked on invalid submit)
    row1_after_invalid_txt = "".join(t["txt"] for t in after_invalid[:5])
    if len(row1_after_invalid_txt) > 0:
        page.keyboard.press("Backspace")
        page.wait_for_timeout(80)
        after_bs = "".join(t["txt"] for t in _tile_snapshot()[:5])
        assert len(after_bs) < len(row1_after_invalid_txt), (
            f"Row 1 was locked after invalid word QQQQQ (Backspace had no effect: {row1_after_invalid_txt!r})"
        )

    # Clear remaining letters in row 1
    for _ in range(6):
        page.keyboard.press("Backspace")
        page.wait_for_timeout(40)

    # Submit valid common English word CRANE + Enter
    for ch in "CRANE":
        page.keyboard.press(ch)
        page.wait_for_timeout(50)
    page.keyboard.press("Enter")
    page.wait_for_timeout(700)

    after_valid = _tile_snapshot()
    row1 = after_valid[:5]
    assert "".join(t["txt"] for t in row1) == "CRANE", (
        f"Expected row 1 letters 'CRANE', got {row1}"
    )
    colored_row1 = [t for t in row1 if t["bg"] != default_bg]
    assert len(colored_row1) == 5, (
        f"Expected 5 evaluated colored tiles on row 1 after 'CRANE', got {row1} (default bg={default_bg})"
    )

    # Confirm on-screen keyboard keys actually changed color/style/state after CRANE evaluation
    after_keys = _key_snapshot()
    assert len(after_keys) >= 5, f"Expected on-screen QWERTY buttons for C,R,A,N,E; got {after_keys}"
    changed_bg_keys = [
        k for k in ("C", "R", "A", "N", "E")
        if after_keys.get(k, {}).get("bg") != default_keys.get(k, {}).get("bg")
    ]
    assert len(changed_bg_keys) >= 1, (
        f"Expected at least one keyboard key backgroundColor to change after 'CRANE', "
        f"before={default_keys}, after={after_keys}"
    )
    changed_keys = [
        k for k in ("C", "R", "A", "N", "E")
        if after_keys.get(k) != default_keys.get(k)
    ]
    assert len(changed_keys) == 5, (
        f"Expected all 5 keyboard keys (C,R,A,N,E) to update style/color/state after 'CRANE', "
        f"changed={changed_keys}, before={default_keys}, after={after_keys}"
    )

    telemetry.assert_clean()


def t2_reset_cancel_confirm(ctx: TestContext) -> None:
    """Seed state; verify Individual Reset & 2-step Full Reset cancel vs confirm semantics."""
    _context, page, telemetry = ctx.new_session("mobile_390")
    page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    _wait_for_home_cards(page, expected_min=41)

    # Seed tic-tac-toe win + 2048 moves + fav both
    _seed_ttt_win(page, ctx.base_url, hold_sec=0.5)
    go_back(page)
    _seed_2048_moves(page, ctx.base_url, min_moves=5)
    go_back(page)

    _ensure_favourite(page, ctx.base_url, "tic-tac-toe")
    _ensure_favourite(page, ctx.base_url, "2048")
    assert set(_favourite_slugs(page, ctx.base_url)) >= {"tic-tac-toe", "2048"}

    # Individual Reset 2048 -> Cancel preserves saved progress
    open_settings_reset_game(page, "2048")
    assert _click_dialog_cancel(page), "Cancel button missing on Individual Reset dialog"
    goto_tab(page, "home", ctx.base_url)
    page.reload(wait_until="domcontentloaded")
    cards = _wait_for_home_cards(page, expected_min=41)
    assert len(cards) == 41, f"Expected 41 Home cards after reload, got {len(cards)}"
    assert _shelf_has_slug(page, re.compile(r"continue\s+playing", re.I), "2048"), (
        "Individual Reset Cancel unexpectedly wiped 2048 progress"
    )

    # Individual Reset 2048 -> Confirm removes 2048 progress/recent, keeps ttt & 2048 fav
    open_settings_reset_game(page, "2048")
    assert click_dialog_confirm(page), "Confirm button missing on Individual Reset dialog"
    page.wait_for_timeout(300)
    goto_tab(page, "home", ctx.base_url)
    page.wait_for_timeout(250)
    assert not _shelf_has_slug(page, re.compile(r"continue\s+playing", re.I), "2048"), (
        "Individual Reset Confirm did not clear 2048 from Continue Playing"
    )
    favs = set(_favourite_slugs(page, ctx.base_url))
    assert {"2048", "tic-tac-toe"} <= favs, (
        f"Individual Reset should preserve favourites, got {favs}"
    )

    # Full Reset Step 1 -> Cancel preserves data
    goto_tab(page, "settings", ctx.base_url)
    _trigger_reset_all_button(page)
    assert _click_dialog_cancel(page), "Cancel button missing on Full Reset Step 1 dialog"
    assert {"2048", "tic-tac-toe"} <= set(_favourite_slugs(page, ctx.base_url)), (
        "Full Reset Step 1 Cancel wiped favourites"
    )

    # Full Reset Step 1 Confirm -> Step 2 Cancel preserves data
    goto_tab(page, "settings", ctx.base_url)
    _trigger_reset_all_button(page)
    assert click_dialog_confirm(page), "Confirm button missing on Full Reset Step 1 dialog"
    page.wait_for_timeout(200)
    assert _click_dialog_cancel(page), "Cancel button missing on Full Reset Step 2 dialog"
    assert {"2048", "tic-tac-toe"} <= set(_favourite_slugs(page, ctx.base_url)), (
        "Full Reset Step 2 Cancel wiped favourites"
    )

    # Full Reset Step 1 Confirm -> Step 2 Confirm wipes everything & restores defaults
    goto_tab(page, "settings", ctx.base_url)
    _trigger_reset_all_button(page)
    assert click_dialog_confirm(page), "Confirm button missing on Full Reset Step 1"
    page.wait_for_timeout(250)
    assert click_dialog_confirm(page), "Confirm button missing on Full Reset Step 2"
    page.wait_for_timeout(600)

    # Verify clean defaults
    is_dark = page.evaluate("() => document.documentElement.classList.contains('dark')")
    assert is_dark, "Full Reset did not restore Dark theme"
    theme_ls = read_local_storage(page, "oa:theme")
    assert theme_ls in (None, "dark"), f"Expected oa:theme dark/None after reset, got {theme_ls!r}"

    goto_tab(page, "settings", ctx.base_url)
    page.wait_for_timeout(200)
    sfx_state = _read_settings_toggle_state(page, re.compile(r"sound\s+effects|\bsfx\b", re.I))
    music_state = _read_settings_toggle_state(page, re.compile(r"\bmusic\b", re.I))
    assert sfx_state is True, f"Expected SFX default ON after Full Reset, got {sfx_state!r}"
    assert music_state is False, f"Expected Music default OFF after Full Reset, got {music_state!r}"

    assert len(_favourite_slugs(page, ctx.base_url)) == 0, "Favourites not empty after Full Reset"
    goto_tab(page, "home", ctx.base_url)
    page.wait_for_timeout(200)
    assert len(_catalog_slugs(page)) == 41, "Expected 41 games on Home after Full Reset"
    assert not _shelf_has_slug(page, re.compile(r"continue\s+playing", re.I), "2048")
    assert not _shelf_has_slug(page, re.compile(r"recently\s+played", re.I), "tic-tac-toe")

    telemetry.assert_clean()


def t2_external_url_audit(ctx: TestContext) -> None:
    """Audit live DOM & network across shell routes and 5 sample games for zero external URLs."""
    _context, page, telemetry = ctx.new_session("mobile_390")
    allowed_origin = _get_origin(ctx.base_url)

    for route in ("/#/", "/#/categories", "/#/stats", "/#/settings"):
        page.goto(f"{ctx.base_url}{route}", wait_until="domcontentloaded")
        page.wait_for_timeout(250)
        assert_no_external_dom_urls(page, allowed_origin)

    for slug in ("2048", "classic-solitaire", "tic-tac-toe", "snake", "word-guess"):
        open_game(page, ctx.base_url, slug)
        page.wait_for_timeout(250)
        assert_no_external_dom_urls(page, allowed_origin)

    assert len(telemetry.external_requests) == 0, (
        f"Unexpected external network requests: {telemetry.external_requests}"
    )
    telemetry.assert_clean()


def get_tests() -> list[TestCase]:
    return [
        TestCase(
            id="t2_search_edge_cases",
            tier=2,
            tags=["tier2", "search", "boundary"],
            fn=t2_search_edge_cases,
            description="Search edge cases: empty, whitespace, non-matching, regex metachars, mixed case, punctuation, clear.",
        ),
        TestCase(
            id="t2_offline_airplane_mode",
            tier=2,
            tags=["tier2", "offline", "pwa"],
            fn=t2_offline_airplane_mode,
            description="Offline airplane mode reload with 0 server hits, 5 tabs, and 5 category sample games.",
        ),
        TestCase(
            id="t2_viewports_overflow",
            tier=2,
            tags=["tier2", "responsive", "layout"],
            fn=t2_viewports_overflow,
            description="6-viewport overflow audit plus strict 4-col mobile, 5-6 col tablet, >=6 col & rail desktop.",
        ),
        TestCase(
            id="t2_invalid_routes",
            tier=2,
            tags=["tier2", "routing", "boundary"],
            fn=t2_invalid_routes,
            description="Invalid hash routes recover gracefully without uncaught errors or blank screens.",
        ),
        TestCase(
            id="t2_rapid_switching_and_escape",
            tier=2,
            tags=["tier2", "resilience", "modals"],
            fn=t2_rapid_switching_and_escape,
            description="Rapid tab switching, game open/back churn, pause/restart spam, Escape closes modals.",
        ),
        TestCase(
            id="t2_rule_2048_noop_and_score",
            tier=2,
            tags=["tier2", "rules", "2048"],
            fn=t2_rule_2048_noop_and_score,
            description="2048 rule probe: no-op ArrowLeft does not spawn/score; score deltas positive & even.",
        ),
        TestCase(
            id="t2_rule_sudoku_givens_notes_erase",
            tier=2,
            tags=["tier2", "rules", "sudoku"],
            fn=t2_rule_sudoku_givens_notes_erase,
            description="Sudoku rule probe: 81 cells, immutable givens, digit entry, notes toggle, erase.",
        ),
        TestCase(
            id="t2_rule_tic_tac_toe_occupied_and_win",
            tier=2,
            tags=["tier2", "rules", "tic-tac-toe"],
            fn=t2_rule_tic_tac_toe_occupied_and_win,
            description="Tic Tac Toe rule probe: occupied cell immutable, 2P 5-move win & Play Again reset.",
        ),
        TestCase(
            id="t2_rule_minesweeper_first_click_and_flag",
            tier=2,
            tags=["tier2", "rules", "minesweeper"],
            fn=t2_rule_minesweeper_first_click_and_flag,
            description="Minesweeper rule probe: 3 safe first clicks, flag toggle & counter, revealed un-flaggable.",
        ),
        TestCase(
            id="t2_rule_word_guess_invalid_and_valid",
            tier=2,
            tags=["tier2", "rules", "word-guess"],
            fn=t2_rule_word_guess_invalid_and_valid,
            description="Word Guess rule probe: QQQQQ rejected without consuming row 1, CRANE evaluates 5 tiles.",
        ),
        TestCase(
            id="t2_reset_cancel_confirm",
            tier=2,
            tags=["tier2", "reset", "storage"],
            fn=t2_reset_cancel_confirm,
            description="Individual reset & 2-step full reset cancel vs confirm semantics and default restoration.",
        ),
        TestCase(
            id="t2_external_url_audit",
            tier=2,
            tags=["tier2", "offline", "security"],
            fn=t2_external_url_audit,
            description="Zero external DOM URLs and zero non-local network requests across routes and sample games.",
        ),
    ]
