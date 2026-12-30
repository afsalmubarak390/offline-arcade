"""Tier 1 per-game opaque-box smoke & interaction tests across all 41 canonical games."""

from __future__ import annotations

import re

from .game_matrix import GAMES, GameSpec, interact_game
from .harness import (
    TestCase,
    TestContext,
    assert_no_bad_values,
    assert_no_external_dom_urls,
    assert_no_stubs,
    find_header_button,
    go_back,
    open_close_instructions,
    open_game,
    perform_pause_resume,
    perform_restart,
)


def _assert_bottom_nav_hidden(page) -> None:
    hits = page.evaluate(
        """() => {
            const found = [];
            for (const nav of document.querySelectorAll('nav')) {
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
    assert not hits, f"BottomNav must be hidden inside game screen (#/play/:slug): {hits}"


def _assert_playfield(page, spec: GameSpec) -> None:
    if spec.canvas_mode == "yes":
        found_canvas = page.evaluate(
            """() => {
                const canvases = Array.from(document.querySelectorAll('canvas'));
                for (const c of canvases) {
                    const r = c.getBoundingClientRect();
                    if (r.width >= 40 && r.height >= 40 && c.width > 0 && c.height > 0) {
                        return { ok: true, w: r.width, h: r.height, bw: c.width, bh: c.height };
                    }
                }
                return { ok: false, count: canvases.length };
            }"""
        )
        assert found_canvas.get("ok"), (
            f"Game '{spec.slug}' expects a non-zero visible <canvas>, got {found_canvas}"
        )
        return

    stage = page.evaluate(
        """() => {
            const main = document.querySelector('main') || document.body;
            const r = main.getBoundingClientRect();
            return {
                w: r.width,
                h: r.height,
                interactive: main.querySelectorAll('button, [role="button"], [role="gridcell"], canvas, svg').length,
            };
        }"""
    )
    assert stage["w"] >= 100 and stage["h"] >= 100, f"Empty stage box for '{spec.slug}': {stage}"
    assert stage["interactive"] >= 1, f"No interactive/visual elements found in '{spec.slug}': {stage}"


def _assert_game_shell_chrome(page, spec: GameSpec) -> None:
    header = page.locator("header")
    assert header.count() > 0 and header.first.is_visible(), (
        f"Missing visible GameShell <header> for '{spec.slug}'"
    )
    header_text = re.sub(r"\s+", " ", (header.first.inner_text() or "").strip())
    expected_title = re.sub(r"\s+", " ", spec.title.strip())
    assert re.search(re.escape(expected_title), header_text, re.I), (
        f"Header missing full game title '{spec.title}' for '{spec.slug}'; got {header_text!r}"
    )

    # Required GameShell controls inside header
    find_header_button(page, r"\bback\b|\bexit\b")
    find_header_button(page, r"\bpause\b")
    find_header_button(page, r"restart|new game|reset")
    find_header_button(page, r"sound|mute|audio")
    find_header_button(page, r"favou?rite|heart|star")
    find_header_button(page, r"help|instruction|how to play|rules|info|\?")

    # Score & Best Score display somewhere in GameShell header/HUD
    shell_text = page.evaluate(
        """() => {
            const h = document.querySelector('header');
            const m = document.querySelector('main');
            return ((h ? h.innerText : '') + '\\n' + (m ? m.innerText : '')).slice(0, 1000);
        }"""
    )
    assert re.search(r"\b(score|best|pts|points|wins)\b", shell_text, re.I), (
        f"Missing score/best HUD indicator for '{spec.slug}': {shell_text[:200]!r}"
    )


def _make_game_test(spec: GameSpec):
    def _test(ctx: TestContext) -> None:
        _, page, telemetry = ctx.new_session(viewport="mobile_390")
        open_game(page, ctx.base_url, spec.slug, timeout_ms=15000)

        _assert_bottom_nav_hidden(page)
        _assert_game_shell_chrome(page, spec)
        assert_no_stubs(page, game_slug=spec.slug)
        assert_no_bad_values(page)
        assert_no_external_dom_urls(page, ctx.base_url)
        _assert_playfield(page, spec)

        # Genuine opaque-box interaction + visible mutation proof
        interact_game(page, spec, timeout_ms=8000)

        # Standard GameShell lifecycle checks
        perform_pause_resume(page)
        rules_text = open_close_instructions(page)
        assert len(rules_text) >= 10, f"Empty instructions text for '{spec.slug}'"
        perform_restart(page)
        _assert_playfield(page, spec)

        # Return to catalog and verify BottomNav reappears
        go_back(page)
        page.wait_for_timeout(200)
        navs = page.locator("nav")
        any_nav_visible = any(navs.nth(i).is_visible() for i in range(navs.count()))
        assert any_nav_visible, f"BottomNav did not reappear after exiting '{spec.slug}'"

        telemetry.assert_clean()

    return _test


def get_tests() -> list[TestCase]:
    return [
        TestCase(
            id=f"t1_game_{spec.slug}",
            tier=1,
            tags=["game", spec.category, spec.slug, spec.id],
            fn=_make_game_test(spec),
            description=f"{spec.id} {spec.title} ({spec.category}): launch, chrome, interact, pause, help, restart, back",
        )
        for spec in GAMES
    ]
