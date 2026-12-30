"""Tier 3 opaque-box cross-feature pairwise E2E tests (T3-1 through T3-7)."""

from __future__ import annotations

import re
import time
from typing import Any

from playwright.sync_api import Locator, Page

from e2e.harness import (
    TestCase,
    TestContext,
    assert_no_bad_values,
    click_dialog_confirm,
    find_header_button,
    get_active_difficulty,
    go_back,
    goto_tab,
    open_game,
    open_settings_reset_game,
    read_local_storage,
    select_game_mode,
    toggle_home_card_favourite,
    wait_for_sw_ready_and_active,
)

# ---------------------------------------------------------------------------
# Internal resilient opaque-box helpers
# ---------------------------------------------------------------------------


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
                            if (r.width > 0 && r.height > 0) {
                                link.click();
                                return true;
                            }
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
            const text = header.innerText || '';
            const m = text.match(/score\\s*[:\\n]?\\s*([0-9][0-9,]*)/i);
            if (m) return parseInt(m[1].replace(/,/g, ''), 10);
            return null;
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
                const btns = el.querySelectorAll(':scope > button');
                if (btns.length === 9 && getComputedStyle(el).display === 'grid') {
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


def _assert_ttt_win_overlay(page: Page, before_texts: list[str]) -> None:
    info = page.evaluate(
        """(beforeList) => {
            const before = new Set(beforeList);
            const norm = (s) => (s || '').replace(/\\s+/g, ' ').trim().toLowerCase();
            const stripCounters = (s) => s.replace(/\\bwins?\\s*[:\\-]?\\s*\\d+\\b/gi, '');
            const winRe = /\\b(?:x|o|player\\s*[12]|you)\\s+(?:won|wins?)\\b|\\bvictory\\b|\\bwinner\\b/i;
            for (const dlg of document.querySelectorAll('[role="dialog"]')) {
                const r = dlg.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) continue;
                if (winRe.test(stripCounters(dlg.innerText || ''))) return true;
            }
            for (const el of document.querySelectorAll('[role="alert"], [role="status"], main div, main section, main p, main h1, main h2, main h3, main h4')) {
                if (el.closest('header')) continue;
                const r = el.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) continue;
                const raw = norm(el.innerText);
                if (!raw || raw.length > 240 || before.has(raw)) continue;
                if (winRe.test(stripCounters(el.innerText || ''))) return true;
            }
            return false;
        }""",
        before_texts,
    )
    assert info, "Expected new Tic Tac Toe win dialog/overlay (ignores persistent 'Wins: 0' HUD)"


def _play_ttt_win(page: Page, base_url: str, hold_sec: float = 0.0) -> None:
    open_game(page, base_url, "tic-tac-toe")
    switched = select_game_mode(page, re.compile(r"2\s*p|local|pass|friend|two\s*player", re.I))
    assert switched, "Could not switch Tic Tac Toe to 2P Local"
    if hold_sec > 0:
        page.wait_for_timeout(int(hold_sec * 1000))
    cells = _find_ttt_cells(page)
    assert cells.count() == 9, f"Expected 9 Tic Tac Toe cells, got {cells.count()}"
    for idx in (0, 3, 1, 4):
        cells.nth(idx).click()
        page.wait_for_timeout(150)
    before_overlays = _snapshot_win_candidates(page)
    cells.nth(2).click()
    page.wait_for_timeout(200)
    _assert_ttt_win_overlay(page, before_overlays)


def _set_settings_default_difficulty(page: Page, base_url: str, diff: str) -> None:
    goto_tab(page, "settings", base_url)
    page.wait_for_timeout(200)
    btn = page.locator("main").get_by_role("button", name=re.compile(rf"^{diff}$", re.I))
    if btn.count() > 0 and btn.first.is_visible():
        btn.first.click()
        page.wait_for_timeout(200)
        return
    radio = page.locator("main").get_by_role("radio", name=re.compile(rf"^{diff}$", re.I))
    if radio.count() > 0:
        radio.first.click()
        page.wait_for_timeout(200)
        return
    select = page.locator("main select")
    if select.count() > 0:
        select.first.select_option(label=re.compile(rf"^{diff}$", re.I))
        page.wait_for_timeout(200)
        return
    raise AssertionError(f"Could not find Default Difficulty control for {diff!r} in Settings")


def _find_settings_toggle(page: Page, label_pattern: re.Pattern[str]) -> dict[str, Any] | None:
    """Locate a single settings switch/checkbox by accessible name or innermost 1-control row."""
    tag = "oa-sw-" + re.sub(r"[^a-z0-9]", "", label_pattern.pattern, flags=re.I)[:12]
    for role in ("switch", "checkbox"):
        loc = page.get_by_role(role, name=label_pattern)
        if loc.count() > 0 and loc.first.is_visible():
            el = loc.first
            el.evaluate("(node, t) => node.setAttribute('data-oa-e2e-sw', t)", tag)
            ac = el.get_attribute("aria-checked")
            checked = (ac == "true") if ac is not None else el.is_checked()
            return {
                "tag": tag,
                "checked": checked,
                "disabled": _is_control_disabled(el),
                "text": (el.get_attribute("aria-label") or el.inner_text() or "").strip(),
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
                matches.push({ row, sw: sws[0], len: txt.length, nodes: row.querySelectorAll('*').length, text: txt });
            }
            matches.sort((a, b) => (a.len - b.len) || (a.nodes - b.nodes));
            if (matches.length === 0) return null;
            const sw = matches[0].sw;
            sw.setAttribute('data-oa-e2e-sw', tag);
            const ac = sw.getAttribute('aria-checked');
            const checked = ac !== null ? ac === 'true' : Boolean(sw.checked);
            const disabled = Boolean(sw.disabled) || sw.getAttribute('aria-disabled') === 'true';
            return { tag, checked, disabled, text: matches[0].text };
        }""",
        [label_pattern.pattern, tag],
    )


def _set_settings_toggle(page: Page, label_pattern: re.Pattern[str], desired: bool) -> bool:
    info = _find_settings_toggle(page, label_pattern)
    if info is None:
        return False
    if info["disabled"]:
        return False
    if info["checked"] != desired:
        page.locator(f'[data-oa-e2e-sw="{info["tag"]}"]').first.click()
        page.wait_for_timeout(150)
    return True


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


def _switch_to_light_theme(page: Page, base_url: str) -> None:
    goto_tab(page, "settings", base_url)
    page.wait_for_timeout(200)
    is_dark = page.evaluate("() => document.documentElement.classList.contains('dark')")
    if not is_dark:
        return
    light_btn = page.locator("main").get_by_role("button", name=re.compile(r"\blight\b", re.I))
    if light_btn.count() > 0 and light_btn.first.is_visible():
        light_btn.first.click()
        page.wait_for_timeout(200)
    else:
        _set_settings_toggle(page, re.compile(r"dark\s*theme|dark\s*mode|theme", re.I), False)
        page.wait_for_timeout(200)
    still_dark = page.evaluate("() => document.documentElement.classList.contains('dark')")
    assert not still_dark, "Failed to switch from Dark to Light theme in Settings"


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


def _read_turn_indicator(page: Page) -> str:
    return str(
        page.evaluate(
            """() => {
                const main = document.querySelector('main') || document.body;
                const txt = main.innerText || '';
                const patterns = [
                    /(?:player\\s*[12]|p[12]|white|black|red|yellow|blue|x|o)(?:'s)?\\s*turn/i,
                    /turn\\s*[:\\-]?\\s*(?:player\\s*[12]|p[12]|white|black|red|yellow|x|o)/i,
                    /player\\s*[12]\\s*(?:\\([XO]\\))?/i,
                ];
                for (const p of patterns) {
                    const m = txt.match(p);
                    if (m) return m[0].trim();
                }
                return '';
            }"""
        )
    )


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
            const nodes = Array.from(document.querySelectorAll('main div, main section, main li, main article'));
            const candidates = [];
            for (const n of nodes) {
                const txt = (n.innerText || '').trim();
                if (!txt || txt.length > 120) continue;
                if (!re.test(txt)) continue;
                const nums = txt.match(/\\d+/g);
                if (!nums || nums.length === 0) continue;
                // Reject outer grid containers that bundle multiple distinct KPI tiles.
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


def _check_svg_charts_non_zero(page: Page) -> dict[str, Any]:
    return page.evaluate(
        """() => {
            const main = document.querySelector('main') || document.body;
            const svgs = Array.from(main.querySelectorAll('svg')).filter(s => {
                const r = s.getBoundingClientRect();
                return r.width >= 40 && r.height >= 40;
            });
            let activeShapes = 0;
            let badAttrs = [];
            for (const svg of svgs) {
                for (const el of svg.querySelectorAll('rect, circle, path, line, polyline')) {
                    for (const attr of ['d', 'width', 'height', 'cx', 'cy', 'r', 'stroke-dasharray', 'transform']) {
                        const v = el.getAttribute(attr);
                        if (v && /NaN|undefined|Infinity/.test(v)) badAttrs.push(`${attr}=${v}`);
                    }
                }
                for (const r of svg.querySelectorAll('rect')) {
                    const h = parseFloat(r.getAttribute('height') || '0');
                    const w = parseFloat(r.getAttribute('width') || '0');
                    if (h > 0 && w > 0) activeShapes++;
                }
                for (const c of svg.querySelectorAll('circle')) {
                    const dash = c.getAttribute('stroke-dasharray') || '';
                    const nums = dash.match(/[0-9.]+/g) || [];
                    if (nums.some(n => parseFloat(n) > 0)) activeShapes++;
                }
                for (const p of svg.querySelectorAll('path')) {
                    const d = p.getAttribute('d') || '';
                    if (d.length > 10) activeShapes++;
                }
            }
            return { svgCount: svgs.length, activeShapes, badAttrs };
        }"""
    )


def _find_connect_four_columns(page: Page) -> list[Locator]:
    """Return clickable column buttons for Connect Four."""
    info = page.evaluate(
        """() => {
            const main = document.querySelector('main') || document.body;
            // Strategy 1: 7 buttons in a horizontal row (column selectors / headers)
            const containers = Array.from(main.querySelectorAll('*')).filter(el => {
                const btns = Array.from(el.querySelectorAll(':scope > button'));
                if (btns.length !== 7) return false;
                const tops = btns.map(b => b.getBoundingClientRect().top);
                return Math.max(...tops) - Math.min(...tops) <= 6;
            });
            if (containers.length > 0) {
                containers[0].setAttribute('data-oa-e2e-c4-cols', '1');
                return 7;
            }
            // Strategy 2: 42-cell board grid -> click top row cells
            for (const el of main.querySelectorAll('*')) {
                const btns = Array.from(el.querySelectorAll(':scope > button'));
                if (btns.length === 42 && getComputedStyle(el).display === 'grid') {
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


def _count_c4_discs(page: Page) -> int:
    return int(
        page.evaluate(
            """() => {
                const main = document.querySelector('main') || document.body;
                // 1) Explicit piece/player attributes or labels
                const discs = main.querySelectorAll('[data-piece], [aria-label*="red" i], [aria-label*="yellow" i], [aria-label*="player 1" i], [aria-label*="player 2" i]');
                if (discs.length > 0) return discs.length;
                // 2) Filled SVG circles
                const circles = Array.from(main.querySelectorAll('svg circle')).filter(c => {
                    const fill = (getComputedStyle(c).fill || '').toLowerCase();
                    return fill && !fill.includes('none') && !fill.includes('rgba(0, 0, 0, 0)');
                });
                if (circles.length > 0) return circles.length;
                // 3) CSS circular disc elements inside a 42-cell grid (detect minority non-empty bg color)
                const grid = document.querySelector('[data-oa-e2e-c4-grid="1"]')
                    || Array.from(main.querySelectorAll('*')).find(el => getComputedStyle(el).display === 'grid' && el.querySelectorAll(':scope > button').length === 42);
                if (grid) {
                    const bgs = Array.from(grid.querySelectorAll(':scope > button')).map(btn => {
                        const inner = btn.querySelector('span, div') || btn;
                        return getComputedStyle(inner).backgroundColor;
                    });
                    const freq = new Map();
                    for (const bg of bgs) freq.set(bg, (freq.get(bg) || 0) + 1);
                    let emptyBg = '';
                    let maxCount = 0;
                    for (const [bg, count] of freq.entries()) {
                        if (count > maxCount) { maxCount = count; emptyBg = bg; }
                    }
                    if (freq.size > 1) {
                        return bgs.filter(bg => bg !== emptyBg).length;
                    }
                }
                return 0;
            }"""
        )
    )


def _find_checkers_squares(page: Page) -> int:
    return int(
        page.evaluate(
            """() => {
                const main = document.querySelector('main') || document.body;
                for (const el of main.querySelectorAll('*')) {
                    const btns = el.querySelectorAll(':scope > button');
                    if (btns.length === 64 && getComputedStyle(el).display === 'grid') {
                        el.setAttribute('data-oa-e2e-checkers', '1');
                        return 64;
                    }
                }
                return 0;
            }"""
        )
    )


def _make_checkers_legal_move(page: Page) -> bool:
    """Click a piece on the active side that reveals at least one legal destination, then click it."""
    squares = page.locator('[data-oa-e2e-checkers="1"] > button')
    count = squares.count()
    if count != 64:
        return False

    def _board_snapshot() -> list[str]:
        return list(
            page.evaluate(
                """() => Array.from(document.querySelectorAll('[data-oa-e2e-checkers="1"] > button'))
                    .map(b => (b.getAttribute('aria-label') || '') + '|' + (b.innerHTML.slice(0, 120)))"""
            )
        )

    before = _board_snapshot()
    # Try bottom rows first (P1), then top rows (P2)
    candidates = list(range(40, 64)) + list(range(0, 24))
    for src in candidates:
        sq = squares.nth(src)
        has_piece = sq.evaluate("el => Boolean(el.querySelector('svg, div, span'))")
        if not has_piece:
            continue
        sq.click()
        page.wait_for_timeout(120)
        # Look for highlighted/legal destination squares
        for dst in range(64):
            if dst == src:
                continue
            dst_el = squares.nth(dst)
            is_dst = dst_el.evaluate(
                """el => {
                    const aria = (el.getAttribute('aria-label') || '').toLowerCase();
                    if (/move|legal|target|destination|highlight/.test(aria)) return true;
                    const cls = (el.className || '').toLowerCase();
                    if (/ring|pulse|legal|highlight|target/.test(cls)) return true;
                    return false;
                }"""
            )
            if is_dst:
                dst_el.click()
                page.wait_for_timeout(200)
                if _board_snapshot() != before:
                    return True
        # Fallback: try adjacent diagonal squares directly (re-selecting src each time)
        r, c = divmod(src, 8)
        for dr, dc in ((-1, -1), (-1, 1), (1, -1), (1, 1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < 8 and 0 <= nc < 8:
                sq.click()
                page.wait_for_timeout(60)
                squares.nth(nr * 8 + nc).click()
                page.wait_for_timeout(120)
                if _board_snapshot() != before:
                    return True
    return False


# ---------------------------------------------------------------------------
# Tier 3 Test Functions (T3-1 .. T3-7)
# ---------------------------------------------------------------------------


def t3_fav_play_offline_reload(ctx: TestContext) -> None:
    """T3-1: Favourite + play + offline reload preserves Favourites & Recently Played."""
    context, page, telemetry = ctx.new_session("mobile_390", service_workers="allow")
    page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    _wait_for_home_cards(page, expected_min=41)
    wait_for_sw_ready_and_active(page)

    _ensure_favourite(page, ctx.base_url, "chess")
    assert "chess" in _favourite_slugs(page, ctx.base_url), "Chess missing from Favourites"

    _play_ttt_win(page, ctx.base_url, hold_sec=4.2)
    go_back(page)
    assert _shelf_has_slug(page, re.compile(r"recently\s+played", re.I), "tic-tac-toe"), (
        "Tic Tac Toe missing from Recently Played shelf before offline reload"
    )

    telemetry.reset()
    context.set_offline(True)
    page.reload(wait_until="domcontentloaded")
    _wait_for_home_cards(page, expected_min=41, timeout_ms=10000)

    assert _shelf_has_slug(page, re.compile(r"favou?rite", re.I), "chess"), (
        "Chess missing from Home Favourites shelf after offline reload"
    )
    assert _shelf_has_slug(page, re.compile(r"recently\s+played", re.I), "tic-tac-toe"), (
        "Tic Tac Toe missing from Recently Played shelf after offline reload"
    )
    assert "chess" in _favourite_slugs(page, ctx.base_url), (
        "Chess missing from #/favourites after offline reload"
    )
    telemetry.assert_clean(allow_offline_aborts=False)


def t3_default_difficulty_inheritance(ctx: TestContext) -> None:
    """T3-2: Default Difficulty propagates to fresh games & preserves saved game difficulty."""
    _context, page, telemetry = ctx.new_session("mobile_390")
    page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    _wait_for_home_cards(page, expected_min=41)

    _set_settings_default_difficulty(page, ctx.base_url, "Hard")

    for slug in ("sudoku", "minesweeper", "chess"):
        open_game(page, ctx.base_url, slug)
        page.wait_for_timeout(200)
        active = get_active_difficulty(page)
        assert active is not None and active.lower() == "hard", (
            f"Expected fresh {slug} to inherit 'hard' default difficulty, got {active!r}"
        )
        if slug == "sudoku":
            # Save an unfinished Hard game state in Sudoku
            cells = _find_sudoku_cells(page)
            assert cells.count() == 81, "Sudoku grid did not render 81 cells"
            for i in range(81):
                if (cells.nth(i).inner_text() or "").strip() == "":
                    cells.nth(i).click()
                    page.keyboard.press("5")
                    page.wait_for_timeout(150)
                    assert "5" in (cells.nth(i).inner_text() or ""), "Failed to render Sudoku digit '5' before save"
                    break
            page.wait_for_timeout(850)
        go_back(page)

    _set_settings_default_difficulty(page, ctx.base_url, "Easy")

    open_game(page, ctx.base_url, "tic-tac-toe")
    page.wait_for_timeout(200)
    ttt_diff = get_active_difficulty(page)
    assert ttt_diff is not None and ttt_diff.lower() == "easy", (
        f"Expected fresh tic-tac-toe to inherit 'easy' default difficulty, got {ttt_diff!r}"
    )
    go_back(page)

    # Inverse check: resuming saved Hard sudoku must preserve 'hard'
    open_game(page, ctx.base_url, "sudoku")
    page.wait_for_timeout(250)
    resumed_diff = get_active_difficulty(page)
    assert resumed_diff is not None and resumed_diff.lower() == "hard", (
        f"Resumed saved Sudoku lost its 'hard' difficulty after global default changed to 'easy' (got {resumed_diff!r})"
    )
    telemetry.assert_clean()


def t3_theme_mute_offline_reload(ctx: TestContext) -> None:
    """T3-3: Light theme, SFX off, Music on, Vibration off persist across offline reload."""
    context, page, telemetry = ctx.new_session("mobile_390", service_workers="allow")
    page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    _wait_for_home_cards(page, expected_min=41)
    wait_for_sw_ready_and_active(page)

    _switch_to_light_theme(page, ctx.base_url)
    assert read_local_storage(page, "oa:theme") == "light", "oa:theme not set to 'light'"

    assert _set_settings_toggle(page, re.compile(r"sound\s+effects|\bsfx\b", re.I), False), (
        "Could not toggle SFX off in Settings"
    )
    assert _set_settings_toggle(page, re.compile(r"\bmusic\b", re.I), True), (
        "Could not toggle Music on in Settings"
    )
    vib_info = _find_settings_toggle(page, re.compile(r"vibrat|haptic", re.I))
    assert vib_info is not None, "Vibration toggle not found in Settings"
    vib_toggled = False
    if not vib_info["disabled"]:
        vib_toggled = _set_settings_toggle(page, re.compile(r"vibrat|haptic", re.I), False)

    page.wait_for_timeout(400)
    telemetry.reset()
    context.set_offline(True)
    page.reload(wait_until="domcontentloaded")
    page.wait_for_timeout(400)

    assert read_local_storage(page, "oa:theme") == "light", "oa:theme lost after offline reload"
    is_dark = page.evaluate("() => document.documentElement.classList.contains('dark')")
    assert not is_dark, "<html> regained .dark class after offline reload in Light mode"
    assert _bg_luminance(page) > 150, f"Expected light background luminance >150, got {_bg_luminance(page)}"

    goto_tab(page, "settings", ctx.base_url)
    page.wait_for_timeout(200)
    sfx = _find_settings_toggle(page, re.compile(r"sound\s+effects|\bsfx\b", re.I))
    music = _find_settings_toggle(page, re.compile(r"\bmusic\b", re.I))
    assert sfx is not None and sfx["checked"] is False, f"SFX did not persist OFF: {sfx}"
    assert music is not None and music["checked"] is True, f"Music did not persist ON: {music}"
    if vib_toggled:
        vib = _find_settings_toggle(page, re.compile(r"vibrat|haptic", re.I))
        assert vib is not None and vib["checked"] is False, f"Vibration did not persist OFF: {vib}"

    telemetry.assert_clean(allow_offline_aborts=False)


def t3_mid_session_save_resume(ctx: TestContext) -> None:
    """T3-4: 2048 & Sudoku mid-session save -> Continue Playing -> offline reload -> exact restore."""
    context, page, telemetry = ctx.new_session("mobile_390", service_workers="allow")
    page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    _wait_for_home_cards(page, expected_min=41)
    wait_for_sw_ready_and_active(page)

    # Play 2048
    open_game(page, ctx.base_url, "2048")
    page.wait_for_timeout(200)
    moved = 0
    for key in ["ArrowLeft", "ArrowDown", "ArrowRight", "ArrowUp"] * 3:
        b0 = _read_2048_board(page)
        page.keyboard.press(key)
        page.wait_for_timeout(180)
        if _read_2048_board(page) != b0:
            moved += 1
        if moved >= 5 and (_read_header_score(page) or 0) > 0:
            break
    assert moved >= 4, f"Expected >=4 moves in 2048, got {moved}"
    board_2048 = _read_2048_board(page)
    score_2048 = _read_header_score(page)
    page.wait_for_timeout(900)
    go_back(page)

    # Play Sudoku: 1 placed digit + 1 pencil note
    open_game(page, ctx.base_url, "sudoku")
    page.wait_for_timeout(250)
    cells = _find_sudoku_cells(page)
    assert cells.count() == 81, f"Expected 81 Sudoku cells, got {cells.count()}"
    empty_idxs = [i for i in range(81) if (cells.nth(i).inner_text() or "").strip() == ""]
    assert len(empty_idxs) >= 2, "Need at least 2 empty cells in Sudoku"
    val_idx, note_idx = empty_idxs[0], empty_idxs[1]

    cells.nth(val_idx).click()
    page.keyboard.press("5")
    page.wait_for_timeout(150)
    assert "5" in (cells.nth(val_idx).inner_text() or ""), "Failed to enter Sudoku digit 5"

    notes_btn = page.get_by_role("button", name=re.compile(r"notes?|pencil", re.I))
    assert notes_btn.count() > 0, "Sudoku Notes button not found"
    notes_btn.first.click()
    page.wait_for_timeout(120)
    cells.nth(note_idx).click()
    page.keyboard.press("3")
    page.wait_for_timeout(150)
    assert "3" in (cells.nth(note_idx).inner_text() or "") or "3" in (cells.nth(note_idx).get_attribute("aria-label") or ""), (
        "Failed to place Sudoku pencil note 3"
    )
    page.wait_for_timeout(900)
    go_back(page)

    # Verify Continue Playing lists both before reload
    goto_tab(page, "home", ctx.base_url)
    page.wait_for_timeout(200)
    cont_re = re.compile(r"continue\s+playing", re.I)
    assert _shelf_has_slug(page, cont_re, "2048"), "2048 missing from Continue Playing"
    assert _shelf_has_slug(page, cont_re, "sudoku"), "Sudoku missing from Continue Playing"

    telemetry.reset()
    context.set_offline(True)
    page.reload(wait_until="domcontentloaded")
    _wait_for_home_cards(page, expected_min=41, timeout_ms=10000)

    assert _shelf_has_slug(page, cont_re, "2048"), "2048 missing from Continue Playing after offline reload"
    assert _shelf_has_slug(page, cont_re, "sudoku"), "Sudoku missing from Continue Playing after offline reload"

    # Resume 2048 and assert exact board & score restored
    assert _click_shelf_card(page, cont_re, "2048"), "Could not click 2048 from Continue Playing"
    page.wait_for_timeout(350)
    restored_board = _read_2048_board(page)
    restored_score = _read_header_score(page)
    assert restored_board == board_2048, (
        f"2048 board did not restore exactly!\nExpected: {board_2048}\nGot:      {restored_board}"
    )
    assert score_2048 is not None, "Could not read 2048 header score before reload"
    assert restored_score == score_2048, (
        f"2048 score did not restore exactly: expected {score_2048}, got {restored_score}"
    )
    go_back(page)

    # Resume Sudoku and assert exact digit & note restored
    assert _click_shelf_card(page, cont_re, "sudoku"), "Could not click Sudoku from Continue Playing"
    page.wait_for_timeout(350)
    rcells = _find_sudoku_cells(page)
    assert rcells.count() == 81
    assert "5" in (rcells.nth(val_idx).inner_text() or ""), (
        f"Sudoku placed digit 5 at cell {val_idx} was not restored"
    )
    rnote_txt = rcells.nth(note_idx).inner_text() or ""
    rnote_aria = rcells.nth(note_idx).get_attribute("aria-label") or ""
    assert "3" in rnote_txt or "3" in rnote_aria, (
        f"Sudoku note 3 at cell {note_idx} was not restored (txt={rnote_txt!r}, aria={rnote_aria!r})"
    )

    telemetry.assert_clean(allow_offline_aborts=False)


def t3_complete_game_updates_stats(ctx: TestContext) -> None:
    """T3-5: Complete quick game (>=4s) updates Stats KPIs, Streak >= 1, playtime > 0, SVG charts & Bests."""
    _context, page, telemetry = ctx.new_session("mobile_390")
    _play_ttt_win(page, ctx.base_url, hold_sec=4.3)
    page.wait_for_timeout(400)

    goto_tab(page, "stats", ctx.base_url)
    page.wait_for_timeout(400)
    assert_no_bad_values(page)

    body = page.locator("main").inner_text() or ""
    assert "41" in body, "Stats dashboard should display 41 total games available"

    played = _extract_stats_number(page, re.compile(r"games?\s+played", re.I))
    assert played is not None and played >= 1, f"Expected Games Played >= 1, got {played!r}"

    streak = _extract_stats_number(page, re.compile(r"streak", re.I))
    assert streak is not None and streak >= 1, f"Expected Daily Streak >= 1, got {streak!r}"

    # Playtime > 0s (handles formats like "0m 05s", "5s", "1m 00s", "1h 02m")
    playtime_match = re.search(
        r"playtime[\s\S]{0,60}?((?:\d+\s*h\s*)?(?:\d+\s*m(?:in)?\s*)?(?:\d+\s*s(?:ec)?\b)|\d+\s*(?:h|m|min)\b)",
        body,
        re.I,
    )
    assert playtime_match is not None and re.search(r"[1-9]", playtime_match.group(1)), (
        f"Expected non-zero playtime in Stats, got body excerpt: {body[:400]!r}"
    )

    charts = _check_svg_charts_non_zero(page)
    assert charts["svgCount"] >= 1 and charts["activeShapes"] >= 1, (
        f"Expected rendered non-zero SVG chart geometry in Stats, got {charts}"
    )
    assert not charts["badAttrs"], f"Invalid SVG attributes in Stats charts: {charts['badAttrs']}"

    assert re.search(r"tic\s+tac\s+toe", body, re.I), (
        "Personal Bests / Recent section on Stats should list 'Tic Tac Toe'"
    )
    telemetry.assert_clean()


def t3_pass_and_play_turn_alternation(ctx: TestContext) -> None:
    """T3-6: Pass-and-Play 2P turn alternation & invalid-move guard on tic-tac-toe, connect-four, checkers."""
    _context, page, telemetry = ctx.new_session("mobile_390")
    pnp_re = re.compile(r"2\s*p|local|pass|friend|two\s*player", re.I)

    # --- Tic Tac Toe ---
    open_game(page, ctx.base_url, "tic-tac-toe")
    assert select_game_mode(page, pnp_re), "Could not select 2P Local in Tic Tac Toe"
    page.wait_for_timeout(150)
    t_initial = _read_turn_indicator(page)
    cells = _find_ttt_cells(page)
    assert cells.count() == 9

    cells.nth(0).click()
    page.wait_for_timeout(200)
    t_after_1 = _read_turn_indicator(page)
    assert t_after_1 and t_after_1 != t_initial, (
        f"TTT turn did not switch after P1 move: {t_initial!r} -> {t_after_1!r}"
    )

    # Invalid move on occupied cell must NOT advance turn (disabled cell enforces this cleanly)
    if not _is_control_disabled(cells.nth(0)):
        cells.nth(0).click()
    page.wait_for_timeout(700)  # Also guards against phantom AI overwriting P2
    t_after_invalid = _read_turn_indicator(page)
    assert t_after_invalid == t_after_1, (
        f"TTT turn changed on invalid move or phantom AI: {t_after_1!r} -> {t_after_invalid!r}"
    )

    cells.nth(4).click()
    page.wait_for_timeout(200)
    t_after_2 = _read_turn_indicator(page)
    assert t_after_2 != t_after_1, (
        f"TTT turn did not switch back after P2 move: {t_after_1!r} -> {t_after_2!r}"
    )
    go_back(page)

    # --- Connect Four ---
    open_game(page, ctx.base_url, "connect-four")
    assert select_game_mode(page, pnp_re), "Could not select 2P Local in Connect Four"
    page.wait_for_timeout(200)
    cols = _find_connect_four_columns(page)
    assert len(cols) == 7, f"Expected 7 Connect Four column controls, found {len(cols)}"

    c4_t0 = _read_turn_indicator(page)
    cols[0].click()
    page.wait_for_timeout(250)
    c4_t1 = _read_turn_indicator(page)
    assert c4_t1 and c4_t1 != c4_t0, f"C4 turn did not flip after P1 drop: {c4_t0!r} -> {c4_t1!r}"

    # Fill column 0 (5 more drops -> total 6 discs, alternating P2,P1,P2,P1,P2)
    for _ in range(5):
        cols[0].click()
        page.wait_for_timeout(180)
    turn_when_full = _read_turn_indicator(page)
    discs_before_full = _count_c4_discs(page)
    assert discs_before_full >= 6, (
        f"Expected >=6 Connect Four discs after filling column 0, counted {discs_before_full}"
    )

    # Invalid move: drop into FULL column 0 (disabled column button enforces this cleanly)
    if not _is_control_disabled(cols[0]):
        cols[0].click()
    page.wait_for_timeout(700)  # Also guards against phantom AI
    assert _read_turn_indicator(page) == turn_when_full, (
        "Connect Four turn changed on full-column invalid drop or phantom AI"
    )
    assert _count_c4_discs(page) == discs_before_full, (
        "Connect Four added a disc to a full column!"
    )

    # Valid move in column 3 must advance turn
    cols[3].click()
    page.wait_for_timeout(250)
    assert _read_turn_indicator(page) != turn_when_full, (
        "Connect Four turn did not advance after valid move in column 3"
    )
    go_back(page)

    # --- Checkers ---
    open_game(page, ctx.base_url, "checkers")
    assert select_game_mode(page, pnp_re), "Could not select 2P Local in Checkers"
    page.wait_for_timeout(200)
    assert _find_checkers_squares(page) == 64, "Checkers 64-square board not found"

    ck_t0 = _read_turn_indicator(page)
    assert _make_checkers_legal_move(page), "Could not execute P1 legal opening move in Checkers"
    page.wait_for_timeout(200)
    ck_t1 = _read_turn_indicator(page)
    assert ck_t1 and ck_t1 != ck_t0, f"Checkers turn did not switch after P1 move: {ck_t0!r} -> {ck_t1!r}"

    # Invalid move: click center empty square (no piece selected)
    page.locator('[data-oa-e2e-checkers="1"] > button').nth(27).click()
    page.wait_for_timeout(700)  # Also guards against phantom AI
    assert _read_turn_indicator(page) == ck_t1, (
        "Checkers turn changed on invalid empty-square click or phantom AI"
    )

    assert _make_checkers_legal_move(page), "Could not execute P2 legal opening move in Checkers"
    page.wait_for_timeout(200)
    ck_t2 = _read_turn_indicator(page)
    assert ck_t2 != ck_t1, f"Checkers turn did not switch back after P2 move: {ck_t1!r} -> {ck_t2!r}"

    telemetry.assert_clean()


def t3_individual_vs_full_reset(ctx: TestContext) -> None:
    """T3-7: Individual Reset keeps Light theme, both favs, & other stats; Full Reset wipes all."""
    _context, page, telemetry = ctx.new_session("mobile_390")
    page.goto(f"{ctx.base_url}/#/", wait_until="domcontentloaded")
    _wait_for_home_cards(page, expected_min=41)

    _play_ttt_win(page, ctx.base_url, hold_sec=4.2)
    go_back(page)

    open_game(page, ctx.base_url, "2048")
    page.wait_for_timeout(200)
    for key in ["ArrowLeft", "ArrowDown", "ArrowRight", "ArrowUp"] * 2:
        page.keyboard.press(key)
        page.wait_for_timeout(160)
    page.wait_for_timeout(850)
    go_back(page)

    _ensure_favourite(page, ctx.base_url, "tic-tac-toe")
    _ensure_favourite(page, ctx.base_url, "2048")
    _switch_to_light_theme(page, ctx.base_url)

    # Individual Reset 2048 Cancel -> preserved
    open_settings_reset_game(page, "2048")
    assert _click_dialog_cancel(page), "Cancel missing on Individual Reset dialog"
    goto_tab(page, "home", ctx.base_url)
    page.wait_for_timeout(200)
    assert _shelf_has_slug(page, re.compile(r"continue\s+playing", re.I), "2048"), (
        "Individual Reset Cancel removed 2048"
    )

    # Individual Reset 2048 Confirm -> 2048 gone from Continue/Recent; ttt, Light theme, BOTH favs kept
    open_settings_reset_game(page, "2048")
    assert click_dialog_confirm(page), "Confirm missing on Individual Reset dialog"
    page.wait_for_timeout(300)

    goto_tab(page, "home", ctx.base_url)
    page.wait_for_timeout(200)
    assert not _shelf_has_slug(page, re.compile(r"continue\s+playing", re.I), "2048"), (
        "2048 still in Continue Playing after Individual Reset Confirm"
    )
    assert not _shelf_has_slug(page, re.compile(r"recently\s+played", re.I), "2048"), (
        "2048 still in Recently Played after Individual Reset Confirm"
    )
    assert _shelf_has_slug(page, re.compile(r"recently\s+played", re.I), "tic-tac-toe"), (
        "Tic Tac Toe was wrongly wiped by 2048 Individual Reset"
    )
    assert not page.evaluate("() => document.documentElement.classList.contains('dark')"), (
        "Light theme lost after Individual Reset"
    )
    assert {"tic-tac-toe", "2048"} <= set(_favourite_slugs(page, ctx.base_url)), (
        "Both favourites should persist after Individual Reset"
    )

    # Full 2-step Reset wipes everything including Light theme & favourites
    goto_tab(page, "settings", ctx.base_url)
    _trigger_reset_all_button(page)
    assert click_dialog_confirm(page), "Step 1 confirm missing"
    page.wait_for_timeout(250)
    assert click_dialog_confirm(page), "Step 2 confirm missing"
    page.wait_for_timeout(600)

    assert page.evaluate("() => document.documentElement.classList.contains('dark')"), (
        "Dark theme not restored after Full 2-Step Reset"
    )
    assert len(_favourite_slugs(page, ctx.base_url)) == 0, (
        "Favourites not cleared after Full 2-Step Reset"
    )
    goto_tab(page, "home", ctx.base_url)
    page.wait_for_timeout(200)
    assert not _shelf_has_slug(page, re.compile(r"recently\s+played", re.I), "tic-tac-toe"), (
        "Recently Played not cleared after Full 2-Step Reset"
    )
    telemetry.assert_clean()


def get_tests() -> list[TestCase]:
    return [
        TestCase(
            id="t3_fav_play_offline_reload",
            tier=3,
            tags=["tier3", "pairwise", "offline", "favourites"],
            fn=t3_fav_play_offline_reload,
            description="T3-1: Favourite + play + offline reload persists Favourites and Recently Played.",
        ),
        TestCase(
            id="t3_default_difficulty_inheritance",
            tier=3,
            tags=["tier3", "pairwise", "settings", "difficulty"],
            fn=t3_default_difficulty_inheritance,
            description="T3-2: Default difficulty inherits to fresh games & preserves saved Hard game difficulty.",
        ),
        TestCase(
            id="t3_theme_mute_offline_reload",
            tier=3,
            tags=["tier3", "pairwise", "settings", "theme", "offline"],
            fn=t3_theme_mute_offline_reload,
            description="T3-3: Light theme, SFX off, Music on, Vibration off persist across offline reload.",
        ),
        TestCase(
            id="t3_mid_session_save_resume",
            tier=3,
            tags=["tier3", "pairwise", "save-resume", "offline"],
            fn=t3_mid_session_save_resume,
            description="T3-4: 2048 & Sudoku mid-session save -> Continue Playing -> offline reload -> exact restore.",
        ),
        TestCase(
            id="t3_complete_game_updates_stats",
            tier=3,
            tags=["tier3", "pairwise", "stats"],
            fn=t3_complete_game_updates_stats,
            description="T3-5: Complete game (>=4s) updates Stats KPIs, Streak >= 1, playtime > 0, SVG charts.",
        ),
        TestCase(
            id="t3_pass_and_play_turn_alternation",
            tier=3,
            tags=["tier3", "pairwise", "multiplayer"],
            fn=t3_pass_and_play_turn_alternation,
            description="T3-6: Pass-and-Play 2P turn alternation & invalid-move guard on ttt, connect-four, checkers.",
        ),
        TestCase(
            id="t3_individual_vs_full_reset",
            tier=3,
            tags=["tier3", "pairwise", "reset"],
            fn=t3_individual_vs_full_reset,
            description="T3-7: Individual reset preserves theme/favs/other stats; 2-step full reset wipes all.",
        ),
    ]
