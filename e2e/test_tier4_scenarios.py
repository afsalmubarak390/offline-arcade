"""Tier 4 real-world end-to-end user scenario tests (S-1 through S-6)."""

from __future__ import annotations

import json
import re
import time
from typing import Any

from playwright.sync_api import Locator, Page

from e2e.game_matrix import GAMES, interact_game
from e2e.harness import (
    VIEWPORTS,
    TestCase,
    TestContext,
    assert_no_bad_values,
    assert_no_overflow,
    assert_no_stubs,
    click_dialog_confirm,
    find_header_button,
    get_playfield_snapshot,
    go_back,
    goto_tab,
    open_game,
    open_settings_reset_game,
    perform_pause_resume,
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
    "mobile_390": (390, 844),
    "tablet_768": (768, 1024),
    "landscape_844": (844, 390),
}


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


def _catalog_slugs(page: Page) -> list[str]:
    return list(
        page.evaluate(
            """() => {
                const main = document.querySelector('main') || document.body;
                const seen = new Set();
                const out = [];
                for (const a of main.querySelectorAll('a[href^="#/play/"]')) {
                    const r = a.getBoundingClientRect();
                    if (r.width === 0 || r.height === 0) continue;
                    const slug = (a.getAttribute('href') || '')
                        .replace(/^#\\/play\\//, '')
                        .split('?')[0]
                        .split('/')[0];
                    if (slug && !seen.has(slug)) {
                        seen.add(slug);
                        out.push(slug);
                    }
                }
                return out;
            }"""
        )
    )


def _wait_for_home_cards(page: Page, expected_min: int = 1, timeout_ms: int = 10000) -> list[str]:
    deadline = time.monotonic() + timeout_ms / 1000.0
    last: list[str] = []
    while time.monotonic() < deadline:
        last = _catalog_slugs(page)
        if len(last) >= expected_min:
            return last
        page.wait_for_timeout(150)
    return last


def _measure_row0_cols(page: Page) -> int:
    return int(
        page.evaluate(
            """() => {
                const main = document.querySelector('main') || document.body;
                const anchors = Array.from(main.querySelectorAll('a[href^="#/play/"]')).filter(a => {
                    const r = a.getBoundingClientRect();
                    return r.width > 0 && r.height > 0;
                });
                const counts = new Map();
                for (const a of anchors) {
                    let p = a.parentElement;
                    while (p && p !== main) {
                        const disp = getComputedStyle(p).display;
                        if (disp === 'grid' || disp === 'flex') {
                            counts.set(p, (counts.get(p) || new Set()).add(a.getAttribute('href')));
                            if (disp === 'grid') break;
                        }
                        p = p.parentElement;
                    }
                }
                let best = null, bestN = 0;
                for (const [el, s] of counts.entries()) {
                    if (s.size > bestN) { bestN = s.size; best = el; }
                }
                const list = best ? Array.from(best.querySelectorAll('a[href^="#/play/"]')) : anchors;
                const seen = new Set();
                const boxes = [];
                for (const a of list) {
                    const h = a.getAttribute('href') || '';
                    if (seen.has(h)) continue;
                    const r = a.getBoundingClientRect();
                    if (r.width === 0 || r.height === 0) continue;
                    seen.add(h);
                    boxes.push({ x: r.left, y: r.top });
                }
                if (!boxes.length) return 0;
                boxes.sort((a, b) => (a.y - b.y) || (a.x - b.x));
                const topY = boxes[0].y;
                return boxes.filter(b => Math.abs(b.y - topY) <= 4).length;
            }"""
        )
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
                    return Array.from(container.querySelectorAll('h1, h2, h3, h4')).some(o => {
                        if (o === selfHeading) return false;
                        if (o.closest('a[href^="#/play/"]')) return false;
                        const t = (o.textContent || '').trim();
                        return t.length > 0 && !re.test(t);
                    });
                };
                for (const h of headings) {
                    let cur = h.parentElement;
                    while (cur && cur !== document.body) {
                        if (hasOtherSectionHeading(cur, h)) break;
                        if ((cur.querySelector('a[href^="#/play/"]') && (cur.tagName === 'SECTION' || cur.tagName === 'DIV')) || cur.tagName === 'SECTION') {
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


def _click_shelf_card(page: Page, heading_pattern: re.Pattern[str], slug: str) -> bool:
    clicked = page.evaluate(
        """([patternStr, slug]) => {
            const re = new RegExp(patternStr, 'i');
            const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4')).filter(h => {
                if (h.closest('a[href^="#/play/"]')) return false;
                return re.test((h.textContent || '').trim());
            });
            const hasOtherSectionHeading = (container, selfHeading) => {
                return Array.from(container.querySelectorAll('h1, h2, h3, h4')).some(o => {
                    if (o === selfHeading) return false;
                    if (o.closest('a[href^="#/play/"]')) return false;
                    const t = (o.textContent || '').trim();
                    return t.length > 0 && !re.test(t);
                });
            };
            for (const h of headings) {
                let cur = h.parentElement;
                while (cur && cur !== document.body) {
                    if (hasOtherSectionHeading(cur, h)) break;
                    if ((cur.querySelector('a[href^="#/play/"]') && (cur.tagName === 'SECTION' || cur.tagName === 'DIV')) || cur.tagName === 'SECTION') {
                        const link = cur.querySelector(`a[href="#/play/${slug}"]`);
                        if (link) {
                            const r = link.getBoundingClientRect();
                            if (r.width > 0 && r.height > 0) { link.click(); return true; }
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
    if clicked:
        page.wait_for_timeout(400)
    return bool(clicked)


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


def _favourite_slugs(page: Page, base_url: str) -> list[str]:
    goto_tab(page, "favourites", base_url)
    page.wait_for_timeout(250)
    return _catalog_slugs(page)


def _read_header_score(page: Page) -> int | None:
    val = page.evaluate(
        """() => {
            const header = document.querySelector('header');
            if (!header) return null;
            const m = (header.innerText || '').match(/score\\s*[:\\n]?\\s*([0-9][0-9,]*)/i);
            return m ? parseInt(m[1].replace(/,/g, ''), 10) : null;
        }"""
    )
    return int(val) if isinstance(val, int) else None


def _read_2048_board(page: Page) -> list[str]:
    return page.evaluate(
        """() => {
            const main = document.querySelector('main') || document.body;
            const pow2Re = /^(2|4|8|16|32|64|128|256|512|1024|2048|4096|8192)$/;
            const grids = Array.from(main.querySelectorAll('[role="grid"], div, section')).filter(el => {
                if (getComputedStyle(el).display !== 'grid') return false;
                return el.children.length === 16 || el.children.length === 25;
            });
            let bestGrid = null;
            let bestCount = 0;
            for (const g of grids) {
                const count = Array.from(g.children).filter(c => pow2Re.test((c.textContent || '').trim())).length;
                if (count > bestCount) {
                    bestCount = count;
                    bestGrid = g;
                }
            }
            if (bestGrid && bestCount > 0) {
                return Array.from(bestGrid.children).map(c => (c.textContent || '').trim());
            }
            const rawTiles = Array.from(main.querySelectorAll('div, span')).filter(el => {
                if (el.closest('header, button')) return false;
                const t = (el.textContent || '').trim();
                if (!pow2Re.test(t)) return false;
                const r = el.getBoundingClientRect();
                return r.width >= 20 && r.height >= 20;
            });
            const tileSet = new Set(rawTiles);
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


def _find_sudoku_cells(page: Page) -> Locator:
    gridcells = page.locator('main [role="gridcell"]')
    if gridcells.count() == 81:
        return gridcells
    found = page.evaluate(
        """() => {
            const main = document.querySelector('main') || document.body;
            for (const el of main.querySelectorAll('*')) {
                if (el.querySelectorAll(':scope > button').length === 81) {
                    el.setAttribute('data-oa-e2e-sudoku-grid', '1');
                    return 81;
                }
            }
            for (const el of main.querySelectorAll('*')) {
                if (getComputedStyle(el).display === 'grid' && el.querySelectorAll('button').length === 81) {
                    el.setAttribute('data-oa-e2e-sudoku-grid', '1');
                    return 81;
                }
            }
            return 0;
        }"""
    )
    if found == 81:
        return page.locator('[data-oa-e2e-sudoku-grid="1"] button')
    return page.locator('main [role="grid"] button')


def _find_ttt_cells(page: Page) -> Locator:
    found = page.evaluate(
        """() => {
            const main = document.querySelector('main') || document.body;
            for (const el of main.querySelectorAll('*')) {
                if (el.querySelectorAll(':scope > button').length === 9 && getComputedStyle(el).display === 'grid') {
                    el.setAttribute('data-oa-e2e-ttt-grid', '1');
                    return 9;
                }
            }
            for (const el of main.querySelectorAll('*')) {
                if (el.querySelectorAll('button').length === 9 && getComputedStyle(el).display === 'grid') {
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


def _is_control_disabled(loc: Locator) -> bool:
    try:
        if loc.is_disabled():
            return True
    except Exception:
        pass
    return (loc.get_attribute("aria-disabled") or "").lower() == "true"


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
    info = page.evaluate(
        """(beforeList) => {
            const before = new Set(beforeList);
            const norm = (s) => (s || '').replace(/\\s+/g, ' ').trim().toLowerCase();
            const stripCounters = (s) => s.replace(/\\bwins?\\s*[:\\-]?\\s*\\d+\\b/gi, '');
            const winRe = /\\b(?:x|o|player\\s*[12]|you)\\s+(?:won|wins?)\\b|\\bvictory\\b|\\bwinner\\b/i;
            document.querySelectorAll('[data-oa-e2e-ttt-win]').forEach(el => el.removeAttribute('data-oa-e2e-ttt-win'));
            for (const dlg of document.querySelectorAll('[role="dialog"]')) {
                const r = dlg.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) continue;
                if (winRe.test(stripCounters(dlg.innerText || ''))) {
                    dlg.setAttribute('data-oa-e2e-ttt-win', '1');
                    return true;
                }
            }
            const cands = Array.from(document.querySelectorAll('[role="alert"], [role="status"], main div, main section, main p, main h1, main h2, main h3, main h4'))
                .filter(el => {
                    if (el.closest('header')) return false;
                    const r = el.getBoundingClientRect();
                    if (r.width === 0 || r.height === 0) return false;
                    const raw = norm(el.innerText);
                    if (!raw || raw.length > 240 || before.has(raw)) return false;
                    return winRe.test(stripCounters(el.innerText || ''));
                });
            cands.sort((a, b) => (a.innerText || '').length - (b.innerText || '').length);
            if (cands.length > 0) {
                let target = cands[0];
                let p = target.parentElement;
                while (p && p !== document.body && !p.matches('header')) {
                    if ((p.innerText || '').length > 280) break;
                    if (Array.from(p.querySelectorAll('button')).some(b => /play\\s+again|rematch|new\\s+game/i.test((b.innerText || b.getAttribute('aria-label') || '')))) {
                        target = p;
                        break;
                    }
                    p = p.parentElement;
                }
                target.setAttribute('data-oa-e2e-ttt-win', '1');
                return true;
            }
            return false;
        }""",
        before_texts,
    )
    assert info, "Expected new Tic Tac Toe win dialog/overlay (ignores persistent 'Wins: 0' HUD)"
    return page.locator('[data-oa-e2e-ttt-win="1"]').first


def _play_ttt_win(page: Page, base_url: str, hold_sec: float = 0.0) -> Locator:
    open_game(page, base_url, "tic-tac-toe")
    assert select_game_mode(page, re.compile(r"2\s*p|local|pass|friend|two\s*player", re.I)), (
        "Could not switch Tic Tac Toe to 2P Local"
    )
    if hold_sec > 0:
        page.wait_for_timeout(int(hold_sec * 1000))
    cells = _find_ttt_cells(page)
    assert cells.count() == 9
    for idx in (0, 3, 1, 4):
        cells.nth(idx).click()
        page.wait_for_timeout(150)
    before_overlays = _snapshot_win_candidates(page)
    cells.nth(2).click()
    page.wait_for_timeout(200)
    return _assert_ttt_win_overlay(page, before_overlays)


def _find_settings_toggle(page: Page, label_pattern: re.Pattern[str]) -> dict[str, Any] | None:
    tag = "oa-s4-" + re.sub(r"[^a-z0-9]", "", label_pattern.pattern, flags=re.I)[:12]
    for role in ("switch", "checkbox"):
        loc = page.get_by_role(role, name=label_pattern)
        if loc.count() > 0 and loc.first.is_visible():
            el = loc.first
            el.evaluate("(node, t) => node.setAttribute('data-oa-e2e-sw', t)", tag)
            ac = el.get_attribute("aria-checked")
            return {
                "tag": tag,
                "checked": (ac == "true") if ac is not None else el.is_checked(),
                "disabled": _is_control_disabled(el),
            }
    return page.evaluate(
        """([patternStr, tag]) => {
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
            sw.setAttribute('data-oa-e2e-sw', tag);
            const ac = sw.getAttribute('aria-checked');
            return {
                tag,
                checked: ac !== null ? ac === 'true' : Boolean(sw.checked),
                disabled: Boolean(sw.disabled) || sw.getAttribute('aria-disabled') === 'true',
            };
        }""",
        [label_pattern.pattern, tag],
    )


def _set_settings_toggle(page: Page, label_pattern: re.Pattern[str], desired: bool) -> bool:
    info = _find_settings_toggle(page, label_pattern)
    if info is None or info["disabled"]:
        return False
    if info["checked"] != desired:
        page.locator(f'[data-oa-e2e-sw="{info["tag"]}"]').first.click()
        page.wait_for_timeout(150)
    return True


def _switch_to_light_theme(page: Page, base_url: str) -> None:
    goto_tab(page, "settings", base_url)
    page.wait_for_timeout(200)
    if not page.evaluate("() => document.documentElement.classList.contains('dark')"):
        return
    light_btn = page.locator("main").get_by_role("button", name=re.compile(r"\blight\b", re.I))
    if light_btn.count() > 0 and light_btn.first.is_visible():
        light_btn.first.click()
    else:
        _set_settings_toggle(page, re.compile(r"dark\s*theme|dark\s*mode|theme", re.I), False)
    page.wait_for_timeout(200)
    assert not page.evaluate("() => document.documentElement.classList.contains('dark')"), (
        "Failed to switch to Light theme"
    )


def _bg_luminance(page: Page) -> float:
    return float(
        page.evaluate(
            """() => {
                const resolveRgba = (colorStr) => {
                    if (!colorStr || colorStr === 'transparent') return [0, 0, 0, 0];
                    const canvas = document.createElement('canvas');
                    canvas.width = 1;
                    canvas.height = 1;
                    const ctx = canvas.getContext('2d');
                    if (!ctx) return null;
                    ctx.clearRect(0, 0, 1, 1);
                    ctx.fillStyle = 'rgba(0, 0, 0, 0)';
                    ctx.fillStyle = colorStr;
                    ctx.fillRect(0, 0, 1, 1);
                    const d = ctx.getImageData(0, 0, 1, 1).data;
                    return [d[0], d[1], d[2], d[3] / 255];
                };
                const candidates = [
                    document.querySelector('main'),
                    document.querySelector('#root > *'),
                    document.getElementById('root'),
                    document.body,
                    document.documentElement,
                ].filter(Boolean);
                for (const el of candidates) {
                    const bg = getComputedStyle(el).backgroundColor || '';
                    const rgba = resolveRgba(bg);
                    if (rgba && rgba[3] > 0) {
                        return (rgba[0] + rgba[1] + rgba[2]) / 3;
                    }
                }
                return 0;
            }"""
        )
    )


def _click_dialog_cancel(page: Page, timeout_ms: int = 1500) -> bool:
    deadline = time.monotonic() + timeout_ms / 1000.0
    while time.monotonic() < deadline:
        dialogs = page.locator('[role="dialog"], [role="alertdialog"]')
        for i in range(dialogs.count()):
            dlg = dialogs.nth(i)
            if not dlg.is_visible():
                continue
            btn = dlg.get_by_role("button", name=re.compile(r"^(cancel|keep|close|no|go back)$", re.I))
            if btn.count() == 0:
                btn = dlg.get_by_role("button", name=re.compile(r"cancel|keep|close", re.I))
            if btn.count() > 0 and btn.first.is_visible():
                btn.first.click()
                page.wait_for_timeout(200)
                return True
        page.wait_for_timeout(100)
    return False


def _trigger_reset_all_button(page: Page) -> None:
    btn = page.get_by_role(
        "button",
        name=re.compile(r"reset\s+all|delete\s+all|clear\s+all\s+data|factory\s+reset", re.I),
    )
    assert btn.count() > 0, "Reset All Data button not found in Settings"
    btn.first.scroll_into_view_if_needed()
    btn.first.click()
    page.wait_for_timeout(200)


def _extract_stats_number(page: Page, label_pattern: re.Pattern[str]) -> int | None:
    val = page.evaluate(
        """(patternStr) => {
            const re = new RegExp(patternStr, 'i');
            const kpiLabels = [
                /total\\s+games/i,
                /games?\\s+played/i,
                /daily\\s+streak|\\bstreak\\b/i,
                /playtime/i,
                /favou?rite/i,
                /recently\\s+played/i,
            ];
            const candidates = [];
            for (const n of document.querySelectorAll('main div, main section, main li, main article')) {
                const txt = (n.innerText || '').trim();
                if (!txt || txt.length > 120) continue;
                if (!re.test(txt)) continue;
                const nums = txt.match(/\\d+/g);
                if (!nums || nums.length === 0) continue;
                const matchedKpis = kpiLabels.filter(k => k.test(txt)).length;
                candidates.push({ n, txt, nums, matchedKpis, len: txt.length, nodes: n.querySelectorAll('*').length });
            }
            if (candidates.length === 0) return null;
            candidates.sort((a, b) => (a.matchedKpis - b.matchedKpis) || (a.len - b.len) || (a.nodes - b.nodes));
            const best = candidates[0];
            if (best.matchedKpis > 1) return null;
            return parseInt(best.nums[0], 10);
        }""",
        label_pattern.pattern,
    )
    return int(val) if isinstance(val, int) else None


def _read_turn_indicator(page: Page) -> str:
    return str(
        page.evaluate(
            """() => {
                const txt = (document.querySelector('main') || document.body).innerText || '';
                for (const p of [
                    /(?:player\\s*[12]|p[12]|white|black|red|yellow|blue|x|o)(?:'s)?\\s*turn/i,
                    /turn\\s*[:\\-]?\\s*(?:player\\s*[12]|p[12]|white|black|red|yellow|x|o)/i,
                    /player\\s*[12]\\s*(?:\\([XO]\\))?/i,
                ]) {
                    const m = txt.match(p);
                    if (m) return m[0].trim();
                }
                return '';
            }"""
        )
    )


def _find_connect_four_columns(page: Page) -> list[Locator]:
    info = page.evaluate(
        """() => {
            const main = document.querySelector('main') || document.body;
            for (const el of main.querySelectorAll('*')) {
                const btns = Array.from(el.querySelectorAll(':scope > button'));
                if (btns.length === 7) {
                    const tops = btns.map(b => b.getBoundingClientRect().top);
                    if (Math.max(...tops) - Math.min(...tops) <= 6) {
                        el.setAttribute('data-oa-e2e-c4-cols', '1');
                        return 7;
                    }
                }
            }
            for (const el of main.querySelectorAll('*')) {
                if (el.querySelectorAll(':scope > button').length === 42 && getComputedStyle(el).display === 'grid') {
                    el.setAttribute('data-oa-e2e-c4-grid', '1');
                    return 42;
                }
            }
            return 0;
        }"""
    )
    if info == 7:
        return [page.locator('[data-oa-e2e-c4-cols="1"] > button').nth(i) for i in range(7)]
    if info == 42:
        return [page.locator('[data-oa-e2e-c4-grid="1"] > button').nth(i) for i in range(7)]
    return []


def _make_checkers_legal_move(page: Page) -> bool:
    found = page.evaluate(
        """() => {
            const main = document.querySelector('main') || document.body;
            for (const el of main.querySelectorAll('*')) {
                if (el.querySelectorAll(':scope > button').length === 64 && getComputedStyle(el).display === 'grid') {
                    el.setAttribute('data-oa-e2e-checkers', '1');
                    return 64;
                }
            }
            return 0;
        }"""
    )
    if found != 64:
        return False
    squares = page.locator('[data-oa-e2e-checkers="1"] > button')

    def _snap() -> list[str]:
        return list(
            page.evaluate(
                """() => Array.from(document.querySelectorAll('[data-oa-e2e-checkers="1"] > button'))
                    .map(b => (b.getAttribute('aria-label') || '') + '|' + b.innerHTML.slice(0, 120))"""
            )
        )

    before = _snap()
    for src in list(range(40, 64)) + list(range(0, 24)):
        sq = squares.nth(src)
        if not sq.evaluate("el => Boolean(el.querySelector('svg, div, span'))"):
            continue
        sq.click()
        page.wait_for_timeout(120)
        for dst in range(64):
            if dst == src:
                continue
            is_dst = squares.nth(dst).evaluate(
                """el => /move|legal|target|destination|highlight/.test((el.getAttribute('aria-label') || '').toLowerCase())
                    || /ring|pulse|legal|highlight|target/.test((el.className || '').toLowerCase())"""
            )
            if is_dst:
                squares.nth(dst).click()
                page.wait_for_timeout(200)
                if _snap() != before:
                    return True
        r, c = divmod(src, 8)
        for dr, dc in ((-1, -1), (-1, 1), (1, -1), (1, 1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < 8 and 0 <= nc < 8:
                sq.click()
                page.wait_for_timeout(60)
                squares.nth(nr * 8 + nc).click()
                page.wait_for_timeout(120)
                if _snap() != before:
                    return True
    return False


# ---------------------------------------------------------------------------
# Tier 4 Scenario Functions (S-1 .. S-6)
# ---------------------------------------------------------------------------


def t4_s1_android_install_airplane_mode(ctx: TestContext) -> None:
    """S-1: First-time Android install guide, manifest check, SW activation & Airplane Mode Minesweeper."""
    context, page, telemetry = ctx.new_session("mobile_390", service_workers="allow")
    page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    _wait_for_home_cards(page, expected_min=41)

    body = page.locator("body").inner_text() or ""
    assert re.search(r"OFFLINE\s+ARCADE", body, re.I), "Missing OFFLINE ARCADE branding"
    assert re.search(r"Play\s+Anywhere\.?\s*No\s+Wi-?Fi\s+Needed", body, re.I), "Missing tagline"

    # Verify manifest.webmanifest is valid & declares required icons
    manifest_resp = page.evaluate(
        """async () => {
            const r = await fetch('/manifest.webmanifest');
            return { ok: r.ok, status: r.status, text: await r.text() };
        }"""
    )
    assert manifest_resp["ok"] and manifest_resp["status"] == 200, (
        f"Manifest fetch failed: {manifest_resp['status']}"
    )
    manifest = json.loads(manifest_resp["text"])
    assert manifest.get("display") == "standalone", f"Expected standalone display, got {manifest.get('display')}"
    sizes = {ic.get("sizes") for ic in manifest.get("icons", [])}
    assert "192x192" in sizes and "512x512" in sizes, f"Manifest missing 192/512 icons: {sizes}"

    wait_for_sw_ready_and_active(page)

    # Open Settings -> Install Guide modal
    goto_tab(page, "settings", ctx.base_url)
    page.wait_for_timeout(200)
    install_btn = page.get_by_role(
        "button",
        name=re.compile(r"install\s*(pwa|app|guide|instruction)?|how\s+to\s+install|add\s+to\s+home", re.I),
    )
    assert install_btn.count() > 0, "Install PWA Guide button not found in Settings"
    install_btn.first.click()
    page.wait_for_timeout(250)

    dlg = page.get_by_role("dialog")
    assert dlg.count() > 0 and dlg.first.is_visible(), "Install Guide modal did not open"
    dlg_text = dlg.first.inner_text() or ""
    assert re.search(r"install\s+app|add\s+to\s+home\s*screen", dlg_text, re.I), (
        f"Install Guide missing Android install steps: {dlg_text[:250]!r}"
    )
    press_escape_and_wait_closed(page)

    # Navigate back to Home before Airplane Mode reload & assert 41 cards
    goto_tab(page, "home", ctx.base_url)
    telemetry.reset()
    context.set_offline(True)
    page.reload(wait_until="domcontentloaded")
    slugs = _wait_for_home_cards(page, expected_min=41, timeout_ms=10000)
    assert len(slugs) == 41, f"Offline reload did not render all 41 Home cards (got {len(slugs)})"
    assert_no_bad_values(page)

    # Browse Categories -> Puzzle (12)
    goto_tab(page, "categories", ctx.base_url)
    page.wait_for_timeout(250)
    puzzle_chip = page.locator("main").get_by_role("button", name=re.compile(r"puzzle", re.I))
    puzzle_link = page.locator('main a[href="#/categories/puzzle"]')
    if puzzle_link.count() > 0:
        puzzle_link.first.click()
    elif puzzle_chip.count() > 0:
        puzzle_chip.first.click()
    page.wait_for_timeout(250)
    puzzle_slugs = _catalog_slugs(page)
    assert len(puzzle_slugs) == 12, f"Expected 12 Puzzle games offline, got {len(puzzle_slugs)}"

    # Launch & play Minesweeper safely offline
    open_game(page, ctx.base_url, "minesweeper")
    page.wait_for_timeout(250)
    assert_no_stubs(page, "minesweeper")
    ms_grid = page.evaluate(
        """() => {
            const main = document.querySelector('main') || document.body;
            for (const el of main.querySelectorAll('*')) {
                if (getComputedStyle(el).display === 'grid' && el.querySelectorAll(':scope > button').length >= 64) {
                    el.setAttribute('data-oa-e2e-s1-ms', '1');
                    return el.querySelectorAll(':scope > button').length;
                }
            }
            return 0;
        }"""
    )
    assert ms_grid >= 64, "Minesweeper grid not rendered offline"
    page.locator('[data-oa-e2e-s1-ms="1"] > button').nth(ms_grid // 2).click()
    page.wait_for_timeout(250)
    assert_no_bad_values(page)
    go_back(page)

    telemetry.assert_clean(allow_offline_aborts=False)


def t4_s2_mid_session_interruption(ctx: TestContext) -> None:
    """S-2: Play 2048 & Sudoku, trigger visibilitychange, reload offline, resume both from Continue Playing."""
    context, page, telemetry = ctx.new_session("mobile_390", service_workers="allow")
    page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    _wait_for_home_cards(page, expected_min=41)
    wait_for_sw_ready_and_active(page)

    # Play 2048 (5+ moves)
    open_game(page, ctx.base_url, "2048")
    page.wait_for_timeout(200)
    moved = 0
    for key in ["ArrowLeft", "ArrowDown", "ArrowRight", "ArrowUp"] * 3:
        b0 = _read_2048_board(page)
        page.keyboard.press(key)
        page.wait_for_timeout(180)
        if _read_2048_board(page) != b0:
            moved += 1
        if moved >= 5:
            break
    assert moved >= 4, f"Expected >=4 moves in 2048, got {moved}"
    board_2048 = _read_2048_board(page)
    score_2048 = _read_header_score(page)
    page.wait_for_timeout(850)
    go_back(page)

    # Play Sudoku: digit + note, then simulate app interruption via visibilitychange
    open_game(page, ctx.base_url, "sudoku")
    page.wait_for_timeout(250)
    cells = _find_sudoku_cells(page)
    assert cells.count() == 81
    empties = [i for i in range(81) if (cells.nth(i).inner_text() or "").strip() == ""]
    assert len(empties) >= 2
    val_idx, note_idx = empties[0], empties[1]

    cells.nth(val_idx).click()
    page.keyboard.press("7")
    page.wait_for_timeout(150)
    assert "7" in (cells.nth(val_idx).inner_text() or ""), "Failed to enter Sudoku digit 7 before interruption"

    notes_btn = page.get_by_role("button", name=re.compile(r"notes?|pencil", re.I))
    assert notes_btn.count() > 0, "Sudoku Notes button not found"
    notes_btn.first.click()
    page.wait_for_timeout(120)
    cells.nth(note_idx).click()
    page.keyboard.press("4")
    page.wait_for_timeout(150)
    assert "4" in (cells.nth(note_idx).inner_text() or "") or "4" in (cells.nth(note_idx).get_attribute("aria-label") or ""), (
        "Failed to enter Sudoku note 4 before interruption"
    )

    # Dispatch visibilitychange (hidden) + pagehide to flush save state
    page.evaluate(
        """() => {
            Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
            document.dispatchEvent(new Event('visibilitychange'));
            window.dispatchEvent(new Event('pagehide'));
        }"""
    )
    page.wait_for_timeout(750)

    telemetry.reset()
    context.set_offline(True)
    page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    page.reload(wait_until="domcontentloaded")
    _wait_for_home_cards(page, expected_min=41, timeout_ms=10000)

    cont_re = re.compile(r"continue\s+playing", re.I)
    assert _shelf_has_slug(page, cont_re, "2048"), "2048 missing from Continue Playing after offline interruption"
    assert _shelf_has_slug(page, cont_re, "sudoku"), "Sudoku missing from Continue Playing after offline interruption"

    # Resume 2048 from Continue Playing
    assert _click_shelf_card(page, cont_re, "2048")
    page.wait_for_timeout(350)
    assert _read_2048_board(page) == board_2048, "2048 board did not survive interruption & offline reload"
    assert score_2048 is not None, "Could not read 2048 header score before interruption"
    assert _read_header_score(page) == score_2048, "2048 score did not survive interruption"
    go_back(page)

    # Resume Sudoku from Continue Playing
    assert _click_shelf_card(page, cont_re, "sudoku")
    page.wait_for_timeout(350)
    rcells = _find_sudoku_cells(page)
    assert "7" in (rcells.nth(val_idx).inner_text() or ""), "Sudoku digit 7 lost after interruption"
    assert "4" in (rcells.nth(note_idx).inner_text() or "") or "4" in (rcells.nth(note_idx).get_attribute("aria-label") or ""), (
        "Sudoku note 4 lost after interruption"
    )
    telemetry.assert_clean(allow_offline_aborts=False)


def t4_s3_multi_game_stats_light_tablet(ctx: TestContext) -> None:
    """S-3: Tablet (768x1024), Light mode, fav 2 games, play ttt/memory-match/2048, verify Stats."""
    _context, page, telemetry = ctx.new_session("tablet_768")
    w, h = _viewport_size("tablet_768")
    page.set_viewport_size({"width": w, "height": h})

    _switch_to_light_theme(page, ctx.base_url)
    goto_tab(page, "home", ctx.base_url)
    _wait_for_home_cards(page, expected_min=41)

    assert _bg_luminance(page) > 150, f"Tablet Light theme bg luminance too dark: {_bg_luminance(page)}"
    cols = _measure_row0_cols(page)
    assert 5 <= cols <= 6, f"Tablet 768x1024 expected 5-6 columns on Home, got {cols}"

    _ensure_favourite(page, ctx.base_url, "chess")
    _ensure_favourite(page, ctx.base_url, "word-guess")

    # Play 3 games
    _play_ttt_win(page, ctx.base_url, hold_sec=4.3)
    go_back(page)

    open_game(page, ctx.base_url, "memory-match")
    page.wait_for_timeout(250)
    mem_btns = page.locator("main button").filter(
        has_not_text=re.compile(r"easy|medium|hard|2\s*p|ai|hint|restart|pass|play|score|new\s+game|pause|back|help|sound", re.I)
    )
    flipped = 0
    for i in range(min(mem_btns.count(), 12)):
        b = mem_btns.nth(i)
        box = b.bounding_box()
        if box and box["width"] >= 40 and box["height"] >= 40:
            b.click()
            page.wait_for_timeout(150)
            flipped += 1
            if flipped >= 2:
                break
    assert flipped == 2, "Could not flip 2 cards in memory-match"
    go_back(page)

    open_game(page, ctx.base_url, "2048")
    page.wait_for_timeout(200)
    for key in ["ArrowLeft", "ArrowDown", "ArrowRight", "ArrowUp"] * 2:
        page.keyboard.press(key)
        page.wait_for_timeout(160)
    page.wait_for_timeout(750)
    go_back(page)

    # Verify Stats dashboard
    goto_tab(page, "stats", ctx.base_url)
    page.wait_for_timeout(400)
    assert_no_overflow(page, "s3_tablet_stats")
    assert_no_bad_values(page)

    body = page.locator("main").inner_text() or ""
    played = _extract_stats_number(page, re.compile(r"games?\s+played", re.I))
    streak = _extract_stats_number(page, re.compile(r"streak", re.I))
    assert played is not None and played >= 1, f"Expected Games Played >= 1 on Stats, got {played}"
    assert streak is not None and streak >= 1, f"Expected Streak >= 1 on Stats, got {streak}"
    assert re.search(r"playtime[\s\S]{0,40}?([1-9]\d*)\s*(h|m|min|s|sec)\b", body, re.I), (
        "Expected positive playtime on Stats"
    )
    assert re.search(r"chess", body, re.I) and re.search(r"word\s+guess", body, re.I), (
        "Expected both favourites (Chess, Word Guess) listed in Stats"
    )
    assert re.search(r"tic\s+tac\s+toe", body, re.I), "Expected Tic Tac Toe in Personal Bests"

    telemetry.assert_clean()


def t4_s4_full_reset_fresh_start(ctx: TestContext) -> None:
    """S-4: Full partial + 2-step reset lifecycle back to clean factory defaults."""
    _context, page, telemetry = ctx.new_session("mobile_390")
    page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    _wait_for_home_cards(page, expected_min=41)

    _switch_to_light_theme(page, ctx.base_url)
    _set_settings_toggle(page, re.compile(r"sound\s+effects|\bsfx\b", re.I), False)
    _ensure_favourite(page, ctx.base_url, "chess")
    _ensure_favourite(page, ctx.base_url, "2048")

    _play_ttt_win(page, ctx.base_url, hold_sec=4.2)
    go_back(page)

    open_game(page, ctx.base_url, "2048")
    for key in ["ArrowLeft", "ArrowDown", "ArrowRight", "ArrowUp"] * 2:
        page.keyboard.press(key)
        page.wait_for_timeout(150)
    page.wait_for_timeout(850)
    go_back(page)

    # 1. Individual Reset 2048 -> Cancel
    open_settings_reset_game(page, "2048")
    assert _click_dialog_cancel(page)
    goto_tab(page, "home", ctx.base_url)
    assert _shelf_has_slug(page, re.compile(r"continue\s+playing", re.I), "2048")

    # 2. Individual Reset 2048 -> Confirm
    open_settings_reset_game(page, "2048")
    assert click_dialog_confirm(page)
    page.wait_for_timeout(300)
    goto_tab(page, "home", ctx.base_url)
    assert not _shelf_has_slug(page, re.compile(r"continue\s+playing", re.I), "2048")
    assert _shelf_has_slug(page, re.compile(r"recently\s+played", re.I), "tic-tac-toe")
    assert not page.evaluate("() => document.documentElement.classList.contains('dark')")

    # 3. Full Reset Step 1 -> Cancel
    goto_tab(page, "settings", ctx.base_url)
    _trigger_reset_all_button(page)
    assert _click_dialog_cancel(page)
    assert {"chess", "2048"} <= set(_favourite_slugs(page, ctx.base_url))

    # 4. Full Reset Step 1 Confirm -> Step 2 Cancel
    goto_tab(page, "settings", ctx.base_url)
    _trigger_reset_all_button(page)
    assert click_dialog_confirm(page)
    page.wait_for_timeout(200)
    assert _click_dialog_cancel(page)
    assert {"chess", "2048"} <= set(_favourite_slugs(page, ctx.base_url))

    # 5. Full Reset Step 1 Confirm -> Step 2 Confirm
    goto_tab(page, "settings", ctx.base_url)
    _trigger_reset_all_button(page)
    assert click_dialog_confirm(page)
    page.wait_for_timeout(250)
    assert click_dialog_confirm(page)
    page.wait_for_timeout(600)

    # Assert factory defaults
    assert page.evaluate("() => document.documentElement.classList.contains('dark')"), (
        "Dark theme not restored"
    )
    assert read_local_storage(page, "oa:theme") in (None, "dark")
    goto_tab(page, "settings", ctx.base_url)
    page.wait_for_timeout(200)
    sfx = _find_settings_toggle(page, re.compile(r"sound\s+effects|\bsfx\b", re.I))
    music = _find_settings_toggle(page, re.compile(r"\bmusic\b", re.I))
    assert sfx is not None and sfx["checked"] is True, f"SFX should default ON after full reset, got {sfx!r}"
    assert music is not None and music["checked"] is False, f"Music should default OFF after full reset, got {music!r}"

    assert len(_favourite_slugs(page, ctx.base_url)) == 0
    goto_tab(page, "home", ctx.base_url)
    assert len(_catalog_slugs(page)) == 41
    assert not _shelf_has_slug(page, re.compile(r"continue\s+playing", re.I), "2048")
    assert not _shelf_has_slug(page, re.compile(r"recently\s+played", re.I), "tic-tac-toe")

    goto_tab(page, "stats", ctx.base_url)
    page.wait_for_timeout(300)
    played = _extract_stats_number(page, re.compile(r"games?\s+played", re.I))
    assert played == 0, f"Expected 0 Games Played after full reset, got {played}"
    assert "41" in (page.locator("main").inner_text() or "")

    telemetry.assert_clean()


def t4_s5_local_multiplayer_night(ctx: TestContext) -> None:
    """S-5: Local 2P board-game night across tic-tac-toe, connect-four, checkers + landscape rotation."""
    _context, page, telemetry = ctx.new_session("mobile_390")
    pnp_re = re.compile(r"2\s*p|local|pass|friend|two\s*player", re.I)

    # 1. Tic Tac Toe win + Play Again (scoped to win overlay, not header Restart)
    win_overlay = _play_ttt_win(page, ctx.base_url, hold_sec=0.5)
    play_again = win_overlay.get_by_role("button", name=re.compile(r"play\s+again|rematch|new\s+game|restart", re.I))
    if play_again.count() == 0:
        play_again = page.locator("main").get_by_role("button", name=re.compile(r"play\s+again|rematch|new\s+game", re.I))
    assert play_again.count() > 0, "Play Again button missing on Tic Tac Toe win overlay"
    play_again.first.click()
    page.wait_for_timeout(200)
    go_back(page)

    # 2. Connect Four: 4 alternating column drops
    open_game(page, ctx.base_url, "connect-four")
    assert select_game_mode(page, pnp_re), "Could not switch Connect Four to 2P Local"
    cols = _find_connect_four_columns(page)
    assert len(cols) == 7
    prev_turn = _read_turn_indicator(page)
    for col_idx in (3, 2, 4, 1):
        cols[col_idx].click()
        page.wait_for_timeout(250)
        cur_turn = _read_turn_indicator(page)
        assert cur_turn and cur_turn != prev_turn, (
            f"Connect Four turn did not alternate on drop {col_idx}: {prev_turn!r} -> {cur_turn!r}"
        )
        prev_turn = cur_turn
        page.wait_for_timeout(450)
        assert _read_turn_indicator(page) == prev_turn, "Phantom AI moved in Connect Four 2P Local!"
    go_back(page)

    # 3. Checkers: P1 & P2 opening diagonal moves
    open_game(page, ctx.base_url, "checkers")
    assert select_game_mode(page, pnp_re), "Could not switch Checkers to 2P Local"
    ck_t0 = _read_turn_indicator(page)
    assert _make_checkers_legal_move(page), "Checkers P1 opening move failed"
    ck_t1 = _read_turn_indicator(page)
    assert ck_t1 and ck_t1 != ck_t0, "Checkers turn did not shift to P2"
    page.wait_for_timeout(600)
    assert _read_turn_indicator(page) == ck_t1, "Phantom AI moved in Checkers 2P Local!"
    assert _make_checkers_legal_move(page), "Checkers P2 opening move failed"
    ck_t2 = _read_turn_indicator(page)
    assert ck_t2 != ck_t1, "Checkers turn did not shift back to P1"

    # 4. Rotate to landscape 844x390 and verify layout & controls fit
    lw, lh = _viewport_size("landscape_844")
    page.set_viewport_size({"width": lw, "height": lh})
    page.wait_for_timeout(300)
    assert_no_overflow(page, "s5_landscape_checkers")
    back_btn = find_header_button(page, re.compile(r"back|exit", re.I))
    bbox = back_btn.bounding_box()
    assert bbox is not None and bbox["x"] >= -1 and bbox["x"] + bbox["width"] <= lw + 2 and bbox["y"] >= -1 and bbox["y"] + bbox["height"] <= lh + 2, (
        f"Header Back button off-screen in landscape: {bbox}"
    )

    go_back(page)
    open_game(page, ctx.base_url, "tic-tac-toe")
    page.wait_for_timeout(250)
    assert_no_overflow(page, "s5_landscape_ttt")
    telemetry.assert_clean()


def t4_s6_full_41_game_offline_sweep(ctx: TestContext) -> None:
    """S-6: Full 41-game offline sweep with genuine interactions, pause/resume & zero errors."""
    assert len(GAMES) == 41, f"Expected 41 games in GAMES matrix, found {len(GAMES)}"

    context, page, telemetry = ctx.new_session("mobile_390", service_workers="allow")
    page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    _wait_for_home_cards(page, expected_min=41)
    wait_for_sw_ready_and_active(page)

    telemetry.reset()
    context.set_offline(True)
    page.reload(wait_until="domcontentloaded")
    slugs = _wait_for_home_cards(page, expected_min=41, timeout_ms=10000)
    assert len(slugs) == 41, f"Offline shell reload failed to render 41 games (got {len(slugs)})"

    passed: list[str] = []
    failures: list[tuple[str, str]] = []

    for spec in GAMES:
        c_err0 = len(telemetry.console_errors)
        p_err0 = len(telemetry.page_errors)
        f_req0 = len(telemetry.failed_requests)
        e_req0 = len(telemetry.external_requests)

        try:
            open_game(page, ctx.base_url, spec.slug, timeout_ms=15000)
            assert_no_stubs(page, game_slug=spec.slug)
            assert_no_bad_values(page)

            # Verify GameShell header chrome
            for label, pattern in (
                ("Back", re.compile(r"back|exit", re.I)),
                ("Pause", re.compile(r"pause", re.I)),
                ("Restart", re.compile(r"restart|new\s+game", re.I)),
                ("Instructions", re.compile(r"help|instruction|how\s+to\s+play|rules|info", re.I)),
                ("Sound", re.compile(r"sound|mute|audio", re.I)),
                ("Favourite", re.compile(r"favou?rite|heart|star", re.I)),
            ):
                find_header_button(page, pattern)

            # Verify playfield geometry
            snap = get_playfield_snapshot(page)
            assert snap, f"Empty playfield snapshot for {spec.slug}"
            if spec.canvas_mode == "yes":
                canvas = page.locator("main canvas")
                assert canvas.count() > 0, f"Expected <canvas> for arcade/canvas game {spec.slug}"
                cbox = canvas.first.bounding_box()
                assert cbox is not None and cbox["width"] > 20 and cbox["height"] > 20, (
                    f"Canvas has zero/tiny bounding box for {spec.slug}: {cbox}"
                )

            # Genuine interaction mutation proof
            proof = interact_game(page, spec, timeout_ms=8000)
            assert proof, f"interact_game returned empty proof for {spec.slug}"

            # Pause & Resume cycle
            perform_pause_resume(page)

            # Return to Home catalog
            go_back(page)
            page.wait_for_timeout(120)

            # Per-game telemetry deltas
            new_console = telemetry.console_errors[c_err0:]
            new_page = telemetry.page_errors[p_err0:]
            new_failed = telemetry.failed_requests[f_req0:]
            new_external = telemetry.external_requests[e_req0:]
            if new_console or new_page or new_failed or new_external:
                raise AssertionError(
                    f"Telemetry errors: console={new_console}, page={new_page}, "
                    f"failed={new_failed}, external={new_external}"
                )

            passed.append(spec.slug)
        except Exception as exc:  # Collect full 41-game report before failing
            failures.append((spec.slug, f"{type(exc).__name__}: {exc}"))
            # Recover to Home before continuing sweep
            try:
                page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
                page.wait_for_timeout(200)
            except Exception:
                pass

    summary = f"S-6 OFFLINE SWEEP: {len(passed)}/{len(GAMES)} PASSED, {len(failures)} FAILED"
    print(summary)
    for slug, err in failures:
        print(f"  [FAIL] {slug}: {err}")

    assert not failures, summary + "\n" + "\n".join(f"  - {s}: {e}" for s, e in failures)
    telemetry.assert_clean(allow_offline_aborts=False)


def get_tests() -> list[TestCase]:
    return [
        TestCase(
            id="t4_s1_android_install_airplane_mode",
            tier=4,
            tags=["tier4", "scenario", "pwa", "offline"],
            fn=t4_s1_android_install_airplane_mode,
            description="S-1: First-time Android install guide, manifest check, SW activation & offline Minesweeper.",
        ),
        TestCase(
            id="t4_s2_mid_session_interruption",
            tier=4,
            tags=["tier4", "scenario", "save-resume", "offline"],
            fn=t4_s2_mid_session_interruption,
            description="S-2: 2048 & Sudoku mid-session interruption via visibilitychange + offline reload resume.",
        ),
        TestCase(
            id="t4_s3_multi_game_stats_light_tablet",
            tier=4,
            tags=["tier4", "scenario", "tablet", "stats", "theme"],
            fn=t4_s3_multi_game_stats_light_tablet,
            description="S-3: Tablet 768x1024 Light mode, fav 2, play 3 games, verify Stats KPIs & charts.",
        ),
        TestCase(
            id="t4_s4_full_reset_fresh_start",
            tier=4,
            tags=["tier4", "scenario", "reset"],
            fn=t4_s4_full_reset_fresh_start,
            description="S-4: Full partial + 2-step reset lifecycle returning to factory defaults.",
        ),
        TestCase(
            id="t4_s5_local_multiplayer_night",
            tier=4,
            tags=["tier4", "scenario", "multiplayer", "landscape"],
            fn=t4_s5_local_multiplayer_night,
            description="S-5: Local 2P board-game night across ttt, connect-four, checkers + landscape rotation.",
        ),
        TestCase(
            id="t4_s6_full_41_game_offline_sweep",
            tier=4,
            tags=["tier4", "scenario", "offline", "sweep"],
            fn=t4_s6_full_41_game_offline_sweep,
            description="S-6: Full 41-game offline sweep with genuine interaction, pause/resume & telemetry checks.",
        ),
    ]
