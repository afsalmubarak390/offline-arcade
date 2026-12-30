"""Canonical 41-game opaque-box test matrix and interaction drivers for OFFLINE ARCADE."""

from __future__ import annotations

import json
import re
import time
from collections import Counter
from dataclasses import dataclass
from typing import Any

from playwright.sync_api import Locator, Page

FORBIDDEN_STUB_PATTERNS: list[str] = [
    r"\bTODO\b",
    r"\bFIXME\b",
    r"\bWIP\b",
    r"\bTBD\b",
    r"\bplaceholder\b",
    r"\bcoming\s+soon\b",
    r"\bunder\s+construction\b",
    r"\bnot\s+implemented\b",
    r"\bstub\b",
    r"\blorem\s+ipsum\b",
]

EXPECTED_CATEGORY_COUNTS: dict[str, int] = {
    "puzzle": 12,
    "card": 4,
    "board": 11,
    "arcade": 9,
    "memory-word": 5,
}


@dataclass(frozen=True)
class GameSpec:
    id: str
    slug: str
    title: str
    category: str
    supports_difficulty: bool
    difficulty_optional: bool
    supports_levels: bool
    supported_modes: str  # "single" | "vs-ai" | "both"
    canvas_mode: str  # "yes" | "no" | "either"
    interaction_hint: str


GAMES: list[GameSpec] = [
    # A. Puzzle (12)
    GameSpec("G-01", "2048", "2048", "puzzle", True, False, False, "single", "no", "arrow keys / swipe tiles"),
    GameSpec("G-02", "sudoku", "Sudoku", "puzzle", True, False, False, "single", "no", "click empty cell + enter digit"),
    GameSpec("G-03", "water-sort", "Water Sort", "puzzle", True, True, True, "single", "no", "pour liquid between tubes"),
    GameSpec("G-04", "cross-sums", "Cross Sums", "puzzle", True, False, False, "single", "no", "click editable cell + digit"),
    GameSpec("G-05", "minesweeper", "Minesweeper", "puzzle", True, False, False, "single", "no", "first safe click + flag toggle"),
    GameSpec("G-06", "block-burst", "Block Burst", "puzzle", False, True, True, "single", "no", "select tray piece + place on board"),
    GameSpec("G-07", "wooden-blocks", "Wooden Blocks", "puzzle", False, True, True, "single", "either", "drag/place tray piece on 9x9 board"),
    GameSpec("G-08", "color-lines", "Color Lines", "puzzle", True, False, True, "single", "either", "drag between adjacent cells to draw pipe"),
    GameSpec("G-09", "nuts-and-bolts", "Nuts & Bolts", "puzzle", True, True, True, "single", "no", "click source bolt then target bolt"),
    GameSpec("G-10", "petdoku", "Petdoku", "puzzle", True, False, False, "single", "no", "click empty cell + animal button"),
    GameSpec("G-11", "pointers", "Pointers", "puzzle", True, True, True, "single", "no", "click outer perimeter arrow tiles"),
    GameSpec("G-12", "number-match", "Number Match", "puzzle", True, False, True, "single", "no", "click matching cells / Hint / Add Rows"),
    # B. Card (4)
    GameSpec("G-13", "classic-solitaire", "Classic Solitaire", "card", True, False, False, "single", "no", "click stock pile to draw card"),
    GameSpec("G-14", "spades", "Spades", "card", True, False, False, "vs-ai", "no", "bid then play legal card"),
    GameSpec("G-15", "hearts", "Hearts", "card", True, False, False, "vs-ai", "no", "pass 3 cards then play legal card"),
    GameSpec("G-16", "color-cards", "Color Cards", "card", True, False, False, "both", "no", "play highlighted card or draw"),
    # C. Board (11)
    GameSpec("G-17", "chess", "Chess", "board", True, False, False, "both", "no", "select pawn + destination square"),
    GameSpec("G-18", "checkers", "Checkers", "board", True, False, False, "both", "no", "select checker + diagonal square"),
    GameSpec("G-19", "backgammon", "Backgammon", "board", True, False, False, "both", "no", "roll dice + move checker"),
    GameSpec("G-20", "ludo", "Ludo", "board", True, False, False, "both", "no", "roll dice + move token"),
    GameSpec("G-21", "mancala", "Mancala", "board", True, False, False, "both", "no", "click active row pit"),
    GameSpec("G-22", "tic-tac-toe", "Tic Tac Toe", "board", True, False, False, "both", "no", "click empty 3x3 cell"),
    GameSpec("G-23", "connect-four", "Connect Four", "board", True, False, False, "both", "no", "click center column to drop disc"),
    GameSpec("G-24", "dots-and-boxes", "Dots and Boxes", "board", True, False, False, "both", "no", "click unclaimed edge between dots"),
    GameSpec("G-25", "ship-battle", "Ship Battle", "board", True, False, False, "both", "no", "auto-place + start + fire shot"),
    GameSpec("G-26", "mystery-face", "Mystery Face", "board", True, False, False, "both", "no", "ask trait question or flip portrait"),
    GameSpec("G-27", "dominoes", "Dominoes", "board", True, False, False, "both", "no", "play domino tile or draw/pass"),
    # D. Arcade (9)
    GameSpec("G-28", "snake", "Snake", "arcade", True, False, False, "single", "yes", "start + directional keys on canvas"),
    GameSpec("G-29", "fruit-merge", "Fruit Merge", "arcade", False, True, False, "single", "yes", "drop fruits in upper tank"),
    GameSpec("G-30", "number-merge", "Number Merge", "arcade", False, True, False, "single", "either", "drop numbered blocks in columns"),
    GameSpec("G-31", "sand-fall", "Sand Fall", "arcade", False, True, True, "single", "yes", "draw ramp + release sand"),
    GameSpec("G-32", "hoop-flyer", "Hoop Flyer", "arcade", True, False, False, "single", "yes", "tap canvas / Space repeatedly"),
    GameSpec("G-33", "soccer-pool", "Soccer Pool", "arcade", True, False, False, "both", "yes", "drag back striker slingshot + release"),
    GameSpec("G-34", "pool", "Pool", "arcade", True, False, False, "both", "yes", "drag/pull shot or Space break"),
    GameSpec("G-35", "darts", "Darts", "arcade", True, False, False, "both", "yes", "click Throw / Space to throw dart"),
    GameSpec("G-36", "archery", "Archery", "arcade", True, False, False, "single", "yes", "hold, aim, release bow shot"),
    # E. Memory & Word (5)
    GameSpec("G-37", "memory-match", "Memory Match", "memory-word", True, False, False, "both", "no", "flip two distinct cards"),
    GameSpec("G-38", "sound-memory", "Sound Memory", "memory-word", True, False, False, "single", "no", "start sequence, wait, click pad"),
    GameSpec("G-39", "word-guess", "Word Guess", "memory-word", True, False, False, "single", "no", "type CRANE + Enter"),
    GameSpec("G-40", "word-connect", "Word Connect", "memory-word", False, True, True, "single", "no", "shuffle or click wheel letters"),
    GameSpec("G-41", "word-search", "Word Search", "memory-word", True, False, True, "single", "no", "click Hint or drag across letters"),
]

GAME_BY_SLUG: dict[str, GameSpec] = {spec.slug: spec for spec in GAMES}


def validate_game_matrix() -> None:
    """Assert canonical 41-game integrity and category distribution."""
    assert len(GAMES) == 41, f"Expected 41 games, found {len(GAMES)}"
    slugs = [g.slug for g in GAMES]
    dupes = [s for s, n in Counter(slugs).items() if n > 1]
    assert not dupes, f"Duplicate game slugs: {dupes}"
    counts = dict(Counter(g.category for g in GAMES))
    assert counts == EXPECTED_CATEGORY_COUNTS, (
        f"Category counts mismatch: got {counts}, expected {EXPECTED_CATEGORY_COUNTS}"
    )


def _stage_locator(page: Page) -> Locator:
    main = page.locator("main")
    if main.count() > 0:
        return main.first
    return page.locator("body")


def _visible_canvas(page: Page) -> Locator | None:
    canvases = page.locator("canvas")
    count = canvases.count()
    for i in range(count):
        loc = canvases.nth(i)
        try:
            if loc.is_visible():
                box = loc.bounding_box()
                if box and box["width"] >= 40 and box["height"] >= 40:
                    return loc
        except Exception:
            continue
    return None


def _dom_signature(page: Page) -> str:
    """Capture a compact, deterministic signature of the active stage DOM."""
    return page.evaluate(
        """() => {
            const root = document.querySelector('main') || document.body;
            const text = (root.innerText || '').trim();
            const svgs = root.querySelectorAll('svg');
            let svgSig = '';
            const limit = Math.min(svgs.length, 60);
            for (let i = 0; i < limit; i++) {
                const s = svgs[i];
                svgSig += `${s.childElementCount}:${(s.getAttribute('class') || '').slice(0, 24)}:${s.getAttribute('style') || ''}|`;
            }
            const btns = root.querySelectorAll('button, [role="button"], [role="gridcell"], [role="cell"]');
            let btnSig = '';
            const bLimit = Math.min(btns.length, 160);
            for (let i = 0; i < bLimit; i++) {
                const b = btns[i];
                const txt = (b.textContent || '').trim().slice(0, 20);
                const pressed = b.getAttribute('aria-pressed') || '';
                const disabled = b.hasAttribute('disabled') || b.getAttribute('aria-disabled') || '';
                const label = (b.getAttribute('aria-label') || '').slice(0, 28);
                const style = (b.getAttribute('style') || '').slice(0, 40);
                const cls = (b.getAttribute('class') || '').slice(0, 40);
                btnSig += `${txt}~${pressed}~${disabled}~${label}~${style}~${cls}|`;
            }
            const inputs = root.querySelectorAll('input');
            let inpSig = '';
            for (const inp of inputs) {
                inpSig += `${inp.value}|`;
            }
            return JSON.stringify({
                text,
                svgCount: svgs.length,
                svgSig,
                btnCount: btns.length,
                btnSig,
                inpSig,
                htmlLen: root.innerHTML.length,
            });
        }"""
    )


def _svg_attr_signature(page: Page) -> str:
    return page.evaluate(
        """() => {
            const root = document.querySelector('main') || document.body;
            const els = root.querySelectorAll('rect, circle, path, polygon, line, ellipse, text');
            const out = [];
            const lim = Math.min(els.length, 250);
            for (let i = 0; i < lim; i++) {
                const el = els[i];
                out.push([
                    el.tagName,
                    el.getAttribute('fill') || '',
                    el.getAttribute('stroke') || '',
                    el.getAttribute('x') || '',
                    el.getAttribute('y') || '',
                    el.getAttribute('cx') || '',
                    el.getAttribute('cy') || '',
                    el.getAttribute('height') || '',
                    el.getAttribute('d') ? el.getAttribute('d').slice(0, 32) : '',
                    el.getAttribute('transform') || '',
                    (el.textContent || '').trim().slice(0, 12),
                ].join(':'));
            }
            return out.join('|');
        }"""
    )


_CLOCK_TOKEN_RE = re.compile(
    r"\b\d{1,2}:\d{2}(?::\d{2})?\b|\b\d+(?:\.\d+)?\s*(?:ms|sec(?:onds?)?|s)\b",
    re.I,
)
_PURE_TIMER_LINE_RE = re.compile(
    r"^\s*(?:time[r]?\s*:?\s*)?\d+(?:[:.]\d+)?\s*(?:ms|sec(?:onds?)?|s)?\s*$",
    re.I,
)


def _strip_clock_patterns(value: str) -> str:
    stripped = _CLOCK_TOKEN_RE.sub("", value)
    return re.sub(r"[ \t]+", " ", stripped).strip()


def _parse_dom_sig(sig: str) -> dict[str, Any] | None:
    try:
        parsed = json.loads(sig)
        return parsed if isinstance(parsed, dict) else None
    except (json.JSONDecodeError, TypeError):
        return None


def _dom_lines(text: str) -> list[str]:
    return [line.strip() for line in text.splitlines() if line.strip()]


def _dom_changed_excluding_timers(
    before_sig: str,
    after_sig: str,
    idle_sig: str | None = None,
) -> bool:
    if before_sig == after_sig:
        return False

    b = _parse_dom_sig(before_sig)
    a = _parse_dom_sig(after_sig)
    if b is None or a is None:
        return _strip_clock_patterns(before_sig) != _strip_clock_patterns(after_sig)

    for key in ("svgCount", "svgSig", "btnCount", "inpSig"):
        if b.get(key) != a.get(key):
            return True

    if _strip_clock_patterns(str(b.get("btnSig", ""))) != _strip_clock_patterns(str(a.get("btnSig", ""))):
        return True

    b_lines = _dom_lines(str(b.get("text", "")))
    a_lines = _dom_lines(str(a.get("text", "")))
    b_norm = [_strip_clock_patterns(ln) for ln in b_lines]
    a_norm = [_strip_clock_patterns(ln) for ln in a_lines]
    if b_norm == a_norm:
        return False

    if idle_sig is not None and len(b_lines) == len(a_lines):
        i_obj = _parse_dom_sig(idle_sig)
        if i_obj is not None:
            i_lines = _dom_lines(str(i_obj.get("text", "")))
            if len(i_lines) == len(b_lines):
                meaningful_diff = False
                for idx in range(len(b_lines)):
                    if b_norm[idx] == a_norm[idx]:
                        continue
                    changed_during_idle = i_lines[idx] != b_lines[idx]
                    looks_like_counter = (
                        bool(_PURE_TIMER_LINE_RE.match(i_lines[idx]))
                        and bool(_PURE_TIMER_LINE_RE.match(b_lines[idx]))
                        and bool(_PURE_TIMER_LINE_RE.match(a_lines[idx]))
                    )
                    if changed_during_idle and looks_like_counter:
                        continue
                    meaningful_diff = True
                    break
                return meaningful_diff

    return True


def _capture_state(page: Page) -> dict[str, Any]:
    from .harness import read_canvas_png

    canvas = _visible_canvas(page)
    canvas_png: bytes | None = None
    canvas_error: str | None = None
    if canvas is not None:
        try:
            canvas_png = read_canvas_png(page, canvas)
        except Exception as exc:
            canvas_png = None
            canvas_error = f"{exc.__class__.__name__}: {exc}"
    return {
        "dom": _dom_signature(page),
        "svg": _svg_attr_signature(page),
        "canvas_png": canvas_png,
        "canvas_error": canvas_error,
        "has_canvas": canvas is not None,
    }


def _diff_state(
    before: dict[str, Any],
    after: dict[str, Any],
    idle_baseline: dict[str, Any] | None = None,
) -> tuple[bool, str]:
    from .harness import diff_images

    reasons: list[str] = []
    notes: list[str] = []
    if before["canvas_png"] is not None and after["canvas_png"] is not None:
        d = diff_images(before["canvas_png"], after["canvas_png"])
        mean_diff = float(d["mean_diff"])
        changed_frac = float(d["changed_fraction"])
        if idle_baseline is not None:
            idle_mean = float(idle_baseline.get("max_idle_mean", 0.0))
            idle_frac = float(idle_baseline.get("max_idle_frac", 0.0))
            if idle_mean > 0.02 or idle_frac > 0.0002:
                mean_thresh = idle_mean * 1.8 + 0.15
                frac_thresh = idle_frac * 1.8 + 0.005
                if mean_diff > mean_thresh or changed_frac > frac_thresh:
                    reasons.append(
                        f"canvas mean_diff={mean_diff:.2f} (idle={idle_mean:.2f}) "
                        f"frac={changed_frac:.4f} (idle={idle_frac:.4f})"
                    )
                else:
                    notes.append(
                        f"canvas change within idle animation baseline "
                        f"(mean_diff={mean_diff:.2f}<={mean_thresh:.2f}, "
                        f"frac={changed_frac:.4f}<={frac_thresh:.4f})"
                    )
            elif d["changed"] and (mean_diff > 0.05 or changed_frac > 0.0005):
                reasons.append(
                    f"canvas mean_diff={mean_diff:.2f} frac={changed_frac:.4f}"
                )
        elif d["changed"] and (mean_diff > 0.05 or changed_frac > 0.0005):
            reasons.append(
                f"canvas mean_diff={mean_diff:.2f} frac={changed_frac:.4f}"
            )
    elif before.get("canvas_error") or after.get("canvas_error"):
        notes.append(f"canvas_error={after.get('canvas_error') or before.get('canvas_error')}")

    idle_dom = idle_baseline.get("idle_dom") if idle_baseline else None
    if _dom_changed_excluding_timers(before["dom"], after["dom"], idle_sig=idle_dom):
        reasons.append("dom snapshot changed")
    elif before["svg"] != after["svg"]:
        reasons.append("svg attributes changed")
    elif before["dom"] != after["dom"]:
        notes.append("only timer/clock text changed")

    if reasons:
        return True, "; ".join(reasons)
    detail = "; ".join(notes) if notes else "no visible DOM/SVG/canvas mutation detected"
    return False, detail


def _click_if_present(
    page: Page,
    pattern: str | re.Pattern[str],
    within_main: bool = True,
    timeout_ms: int = 350,
) -> bool:
    regex = re.compile(pattern, re.I) if isinstance(pattern, str) else pattern
    scope = _stage_locator(page) if within_main else page
    loc = scope.get_by_role("button", name=regex)
    count = loc.count()
    for i in range(count):
        btn = loc.nth(i)
        try:
            if btn.is_visible() and btn.is_enabled():
                btn.click(timeout=timeout_ms)
                return True
        except Exception:
            continue
    return False


def _drag_points(page: Page, x1: float, y1: float, x2: float, y2: float, steps: int = 10, hold_ms: int = 0) -> None:
    page.mouse.move(x1, y1)
    page.mouse.down()
    if hold_ms > 0:
        page.wait_for_timeout(hold_ms)
    page.mouse.move(x2, y2, steps=steps)
    page.mouse.up()


def _main_buttons(page: Page, exclude_pattern: str = r"^(pause|resume|restart|reset|back|exit|menu|sound|mute|help|rules|instructions|favou?rite|easy|medium|hard|2p|local|vs\s*ai|ai|pass|level\s*\d+)$") -> list[Locator]:
    """Return visible enabled interactive buttons inside <main> excluding shell/mode controls."""
    exc = re.compile(exclude_pattern, re.I)
    main = _stage_locator(page)
    loc = main.locator("button, [role='button'], [role='gridcell'], [role='cell']")
    result: list[Locator] = []
    header_bottom = 0.0
    header = page.locator("header")
    if header.count() > 0:
        try:
            hb = header.first.bounding_box()
            if hb:
                header_bottom = hb["y"] + hb["height"] - 2
        except Exception:
            pass
    count = min(loc.count(), 180)
    for i in range(count):
        el = loc.nth(i)
        try:
            if not el.is_visible():
                continue
            box = el.bounding_box()
            if not box or box["width"] < 14 or box["height"] < 14:
                continue
            if box["y"] < header_bottom:
                continue
            disabled = el.get_attribute("disabled")
            aria_disabled = el.get_attribute("aria-disabled")
            if disabled is not None or aria_disabled == "true":
                continue
            label = (el.get_attribute("aria-label") or el.inner_text() or "").strip()
            if label and exc.search(label):
                continue
            result.append(el)
        except Exception:
            continue
    return result


def _click_stage_center_and_wait(page: Page, wait_ms: int = 120) -> None:
    stage = _stage_locator(page)
    try:
        box = stage.bounding_box()
        if box:
            page.mouse.click(box["x"] + box["width"] * 0.5, box["y"] + box["height"] * 0.5)
    except Exception:
        pass
    if wait_ms > 0:
        page.wait_for_timeout(wait_ms)


def _dismiss_start_overlay(page: Page) -> bool:
    return _click_if_present(
        page,
        r"^(start|play|start game|tap to start|tap to play|begin|play now|continue|go)$",
        within_main=True,
        timeout_ms=600,
    )


def _interact_2048(page: Page) -> None:
    _click_stage_center_and_wait(page, 80)
    for key in ("ArrowLeft", "ArrowDown", "ArrowRight", "ArrowUp"):
        page.keyboard.press(key)
        page.wait_for_timeout(260)


def _interact_sudoku_like(page: Page, max_digit: int = 9) -> None:
    # Prefer empty button/gridcell inside main with no text
    main = _stage_locator(page)
    cells = main.locator("[role='gridcell'], button")
    clicked_cell = False
    count = min(cells.count(), 140)
    for i in range(count):
        el = cells.nth(i)
        try:
            if not el.is_visible():
                continue
            box = el.bounding_box()
            if not box or box["width"] < 20 or box["height"] < 20 or box["width"] > 72:
                continue
            txt = (el.inner_text() or "").strip()
            aria = (el.get_attribute("aria-label") or "").lower()
            if "given" in aria or "clue" in aria or "fixed" in aria:
                continue
            if txt == "" and ("cell" in aria or "row" in aria or abs(box["width"] - box["height"]) < 14):
                el.click(timeout=500)
                clicked_cell = True
                break
        except Exception:
            continue
    if not clicked_cell:
        btns = _main_buttons(page)
        for b in btns:
            try:
                txt = (b.inner_text() or "").strip()
                if txt == "":
                    b.click(timeout=500)
                    clicked_cell = True
                    break
            except Exception:
                continue
    page.wait_for_timeout(120)
    # Try keyboard digits or digit pad button
    if not _click_if_present(page, r"^(1|2|3|4|5)$", within_main=True, timeout_ms=400):
        page.keyboard.press("1")
    page.wait_for_timeout(150)
    # For Petdoku, try clicking a dock animal button (often aria-label contains animal/pet/select)
    if max_digit <= 6:
        btns = _main_buttons(page)
        if btns:
            # Dock buttons are typically near the bottom of <main>
            try:
                btns_with_y = []
                for b in btns:
                    box = b.bounding_box()
                    if box:
                        btns_with_y.append((box["y"], b))
                btns_with_y.sort(key=lambda t: t[0], reverse=True)
                for _, b in btns_with_y[:6]:
                    txt = (b.inner_text() or "").strip()
                    if txt == "" or txt.isdigit():
                        b.click(timeout=400)
                        page.wait_for_timeout(100)
                        break
            except Exception:
                pass


def _tube_sort_transfer_occurred(
    before: dict[str, Any],
    after: dict[str, Any],
    mid_after_src: dict[str, Any] | None = None,
) -> bool:
    """Return True only when a tube-sort pour looks like a real transfer, not a lone selection highlight."""
    if not _dom_changed_excluding_timers(before["dom"], after["dom"]):
        return before["svg"] != after["svg"]

    b = _parse_dom_sig(before["dom"])
    a = _parse_dom_sig(after["dom"])
    if b is None or a is None:
        return True

    # Real text/counter/SVG-count/button-count change (excluding timers)
    if b.get("svgCount") != a.get("svgCount") or b.get("btnCount") != a.get("btnCount"):
        return True
    b_text = [_strip_clock_patterns(ln) for ln in _dom_lines(str(b.get("text", "")))]
    a_text = [_strip_clock_patterns(ln) for ln in _dom_lines(str(a.get("text", "")))]
    if b_text != a_text:
        return True

    # Count how many buttons actually changed vs before
    b_btns = [x for x in str(b.get("btnSig", "")).split("|") if x]
    a_btns = [x for x in str(a.get("btnSig", "")).split("|") if x]
    changed_btns = 0
    content_changed = False
    for idx in range(max(len(b_btns), len(a_btns))):
        bv = b_btns[idx] if idx < len(b_btns) else ""
        av = a_btns[idx] if idx < len(a_btns) else ""
        if bv != av:
            changed_btns += 1
            b_parts = bv.split("~")
            a_parts = av.split("~")
            # Content/label/disabled changed (not just pressed/style/class highlight)
            if (b_parts[0:1] != a_parts[0:1]) or (b_parts[2:4] != a_parts[2:4]):
                content_changed = True
    if content_changed or changed_btns >= 2:
        return True

    # If only 1 button changed and it merely looks like the source remained selected after clicking j,
    # treat as invalid pour (selection highlight only).
    if mid_after_src is not None and after["dom"] == mid_after_src["dom"] and after["svg"] == mid_after_src["svg"]:
        return False
    if before["svg"] != after["svg"]:
        if mid_after_src is not None and after["svg"] == mid_after_src["svg"]:
            return False
        return True
    return False


def _interact_tube_sort(page: Page, before: dict[str, Any]) -> None:
    btns = _main_buttons(page, exclude_pattern=r"^(undo|hint|restart|reset|back|pause|sound|help|add tube|extra|\+ tube|next|level)")
    # Focus on tallish/medium clickable tube/bolt containers
    candidates = btns[:12]
    for i in range(min(len(candidates), 5)):
        for j in range(len(candidates)):
            if i == j:
                continue
            try:
                candidates[i].click(timeout=400)
                page.wait_for_timeout(120)
                mid_after_src = _capture_state(page)
                candidates[j].click(timeout=400)
                page.wait_for_timeout(220)
                after = _capture_state(page)
                if _tube_sort_transfer_occurred(before, after, mid_after_src):
                    return
            except Exception:
                continue


def _interact_canvas_drag_or_click(page: Page, spec: GameSpec) -> None:
    if spec.slug == "color-lines":
        grid_el = page.locator("main .grid").first
        gbox = grid_el.bounding_box() if grid_el.count() > 0 else None
        if gbox:
            _drag_points(
                page,
                gbox["x"] + gbox["width"] * 0.08,
                gbox["y"] + gbox["height"] * 0.08,
                gbox["x"] + gbox["width"] * 0.08,
                gbox["y"] + gbox["height"] * 0.45,
                steps=10,
            )
            page.wait_for_timeout(180)
        return
    canvas = _visible_canvas(page)
    _dismiss_start_overlay(page)
    page.wait_for_timeout(120)
    canvas = _visible_canvas(page)
    if canvas is None:
        # Fallback for "either" games rendered in DOM/SVG
        btns = _main_buttons(page)
        if btns:
            btns[min(len(btns) // 2, len(btns) - 1)].click(timeout=500)
            page.wait_for_timeout(200)
        return
    box = canvas.bounding_box()
    if not box:
        return
    cx = box["x"] + box["width"] * 0.5
    cy = box["y"] + box["height"] * 0.5
    w, h = box["width"], box["height"]

    slug = spec.slug
    if slug == "snake":
        for key in ("ArrowRight", "ArrowDown", "ArrowLeft"):
            page.keyboard.press(key)
            page.wait_for_timeout(260)
    elif slug == "block-burst":
        # Try selecting first tray piece via key or bottom tray click, then drag/place to board center
        page.keyboard.press("1")
        page.wait_for_timeout(100)
        _drag_points(page, box["x"] + w * 0.25, box["y"] + h * 0.85, cx, box["y"] + h * 0.38, steps=10)
        page.wait_for_timeout(200)
        _drag_points(page, cx, box["y"] + h * 0.85, box["x"] + w * 0.35, box["y"] + h * 0.35, steps=10)
        page.wait_for_timeout(200)
        # Also try clicking tray buttons below canvas if HTML tray exists
        btns = _main_buttons(page)
        if btns:
            btns[0].click(timeout=400)
            page.wait_for_timeout(100)
            page.mouse.click(cx, box["y"] + h * 0.4)
            page.wait_for_timeout(200)
    elif slug == "wooden-blocks":
        page.keyboard.press("1")
        page.wait_for_timeout(80)
        _drag_points(page, box["x"] + w * 0.25, box["y"] + h * 0.84, cx, box["y"] + h * 0.38, steps=10)
        page.wait_for_timeout(200)
        page.mouse.click(cx, box["y"] + h * 0.4)
        page.wait_for_timeout(150)
    elif slug == "color-lines":
        grid_el = page.locator("main .grid").first
        gbox = grid_el.bounding_box() if grid_el.count() > 0 else box
        if gbox:
            _drag_points(page, gbox["x"] + gbox["width"] * 0.08, gbox["y"] + gbox["height"] * 0.08, gbox["x"] + gbox["width"] * 0.08, gbox["y"] + gbox["height"] * 0.45, steps=10)
            page.wait_for_timeout(150)
    elif slug == "fruit-merge":
        page.mouse.click(box["x"] + w * 0.3, box["y"] + h * 0.22)
        page.wait_for_timeout(420)
        page.mouse.click(box["x"] + w * 0.68, box["y"] + h * 0.22)
        page.wait_for_timeout(520)
    elif slug == "number-merge":
        page.mouse.click(box["x"] + w * 0.42, cy)
        page.wait_for_timeout(260)
        page.mouse.click(box["x"] + w * 0.62, cy)
        page.wait_for_timeout(260)
    elif slug == "sand-fall":
        _drag_points(page, box["x"] + w * 0.22, box["y"] + h * 0.35, box["x"] + w * 0.75, box["y"] + h * 0.58, steps=12)
        page.wait_for_timeout(180)
        _click_if_present(page, r"^(play|release|start|drop|pour|run|go)$", within_main=True, timeout_ms=500)
        page.wait_for_timeout(600)
    elif slug == "hoop-flyer":
        for _ in range(3):
            page.mouse.click(cx, cy)
            page.keyboard.press("Space")
            page.wait_for_timeout(220)
    elif slug == "soccer-pool":
        _drag_points(page, box["x"] + w * 0.5, box["y"] + h * 0.72, box["x"] + w * 0.5, box["y"] + h * 0.88, steps=10)
        page.wait_for_timeout(480)
        _drag_points(page, box["x"] + w * 0.32, box["y"] + h * 0.68, box["x"] + w * 0.22, box["y"] + h * 0.82, steps=10)
        page.wait_for_timeout(480)
    elif slug == "pool":
        _drag_points(page, box["x"] + w * 0.5, box["y"] + h * 0.7, box["x"] + w * 0.5, box["y"] + h * 0.88, steps=10)
        page.wait_for_timeout(250)
        page.keyboard.down("Space")
        page.wait_for_timeout(260)
        page.keyboard.up("Space")
        page.wait_for_timeout(650)
    elif slug == "darts":
        if not _click_if_present(page, r"^(throw|shoot|fire|dart|launch)$", within_main=True, timeout_ms=400):
            page.mouse.click(cx, cy)
            page.wait_for_timeout(220)
            page.keyboard.press("Space")
            page.wait_for_timeout(220)
            page.keyboard.press("Space")
        page.wait_for_timeout(450)
    elif slug == "archery":
        _drag_points(page, cx, cy, cx + w * 0.03, cy + h * 0.14, steps=10, hold_ms=320)
        page.wait_for_timeout(550)
        page.keyboard.down("Space")
        page.wait_for_timeout(300)
        page.keyboard.up("Space")
        page.wait_for_timeout(450)
    else:
        page.mouse.click(cx, cy)
        page.wait_for_timeout(250)


def _interact_card_game(page: Page, spec: GameSpec) -> None:
    slug = spec.slug
    _dismiss_start_overlay(page)
    page.wait_for_timeout(150)

    if slug == "classic-solitaire":
        if not _click_if_present(page, r"stock|draw|deck", within_main=True, timeout_ms=500):
            page.keyboard.press("d")
            page.wait_for_timeout(180)
            btns = _main_buttons(page)
            if btns:
                btns[0].click(timeout=500)
        page.wait_for_timeout(220)
    elif slug == "spades":
        # Handle bidding phase if shown
        _click_if_present(page, r"^(bid\s*)?[234]$", within_main=True, timeout_ms=450)
        _click_if_present(page, r"confirm\s*bid|place\s*bid|bid", within_main=True, timeout_ms=450)
        page.wait_for_timeout(350)
        # Click bottom enabled card
        btns = _main_buttons(page)
        if btns:
            for b in reversed(btns):
                try:
                    b.click(timeout=400)
                    page.wait_for_timeout(260)
                    break
                except Exception:
                    continue
    elif slug == "hearts":
        # If pass phase is active, pick up to 3 cards and confirm pass
        btns = _main_buttons(page)
        clicked = 0
        for b in reversed(btns):
            if clicked >= 3:
                break
            try:
                b.click(timeout=350)
                clicked += 1
                page.wait_for_timeout(80)
            except Exception:
                continue
        _click_if_present(page, r"confirm\s*pass|pass\s*cards|pass\s*3|^pass$", within_main=True, timeout_ms=500)
        page.wait_for_timeout(450)
        # Try playing a legal card in case AI led or pass phase didn't apply
        btns = _main_buttons(page)
        if btns:
            try:
                btns[-1].click(timeout=400)
                page.wait_for_timeout(250)
            except Exception:
                pass
    elif slug == "color-cards":
        btns = _main_buttons(page)
        played = False
        # Try playable card first (often bottom hand), then draw pile
        for b in reversed(btns):
            try:
                b.click(timeout=350)
                page.wait_for_timeout(200)
                played = True
                break
            except Exception:
                continue
        if not played:
            _click_if_present(page, r"draw", within_main=True, timeout_ms=450)
            page.keyboard.press("d")
        # Handle Wild color chooser if it popped up
        _click_if_present(page, r"^(red|blue|green|yellow)$", within_main=True, timeout_ms=300)
        page.wait_for_timeout(220)


def _board_64_buttons(page: Page) -> list[Locator]:
    """Return 64 square locators from the smallest visible container holding exactly 64 squares."""
    marked = page.evaluate(
        """() => {
            const old = document.querySelector('[data-oa-board64]');
            if (old) old.removeAttribute('data-oa-board64');
            const root = document.querySelector('main') || document.body;
            const selector = 'button, [role="gridcell"], [role="button"]';
            const candidates = [];
            for (const el of root.querySelectorAll('div, section, table, tbody, [role="grid"]')) {
                const style = getComputedStyle(el);
                if (style.display === 'none' || style.visibility === 'hidden') continue;
                const rect = el.getBoundingClientRect();
                if (rect.width < 100 || rect.height < 100) continue;
                const squares = el.querySelectorAll(selector);
                if (squares.length === 64) {
                    candidates.push({ el, depth: el.querySelectorAll('*').length });
                }
            }
            if (candidates.length === 0) return false;
            candidates.sort((a, b) => a.depth - b.depth);
            candidates[0].el.setAttribute('data-oa-board64', 'true');
            return true;
        }"""
    )
    if marked:
        loc = page.locator('[data-oa-board64="true"] button, [data-oa-board64="true"] [role="gridcell"], [data-oa-board64="true"] [role="button"]')
        if loc.count() == 64:
            return [loc.nth(i) for i in range(64)]
    fallback = _main_buttons(page)
    return fallback if len(fallback) == 64 else []


def _interact_board_game(page: Page, spec: GameSpec, before: dict[str, Any]) -> None:
    slug = spec.slug
    _dismiss_start_overlay(page)
    page.wait_for_timeout(120)

    if slug == "tic-tac-toe":
        btns = _main_buttons(page)
        for b in btns[:9]:
            try:
                if (b.inner_text() or "").strip() == "":
                    b.click(timeout=500)
                    page.wait_for_timeout(250)
                    return
            except Exception:
                continue
        if btns:
            btns[0].click(timeout=500)
        return

    if slug == "connect-four":
        if not _click_if_present(page, r"(col|column)\s*[34]", within_main=True, timeout_ms=400):
            page.keyboard.press("4")
            page.wait_for_timeout(200)
            after = _capture_state(page)
            if _diff_state(before, after)[0]:
                return
            btns = _main_buttons(page)
            if btns:
                btns[min(3, len(btns) - 1)].click(timeout=500)
        page.wait_for_timeout(300)
        return

    if slug == "chess":
        # Click a bottom-side pawn (rank 2, typically rows 6/7 in 8x8 grid) then 1 or 2 squares up
        main = _stage_locator(page)
        # Prefer aria-label e2/d2/c2 -> e4/d4/e3
        for src, dsts in (("e2", ("e4", "e3")), ("d2", ("d4", "d3")), ("c2", ("c4", "c3"))):
            s = main.locator(f"button[aria-label*='{src}' i], [role='gridcell'][aria-label*='{src}' i]")
            if s.count() > 0:
                try:
                    s.first.click(timeout=400)
                    page.wait_for_timeout(120)
                    for d in dsts:
                        t = main.locator(f"button[aria-label*='{d}' i], [role='gridcell'][aria-label*='{d}' i]")
                        if t.count() > 0:
                            t.first.click(timeout=400)
                            page.wait_for_timeout(250)
                            if _diff_state(before, _capture_state(page))[0]:
                                return
                except Exception:
                    continue
        # Fallback: scope strictly to the smallest visible container holding exactly 64 board squares
        btns = _board_64_buttons(page)
        if len(btns) == 64:
            for col in (4, 3, 2, 5, 1, 6, 0, 7):
                try:
                    btns[6 * 8 + col].click(timeout=350)
                    page.wait_for_timeout(100)
                    btns[4 * 8 + col].click(timeout=350)
                    page.wait_for_timeout(200)
                    if _diff_state(before, _capture_state(page))[0]:
                        return
                except Exception:
                    continue
        return

    if slug == "checkers":
        btns = _board_64_buttons(page)
        # Try clicking lower rows (rows 5 & 6) then diagonals above
        if len(btns) == 64:
            for r in (5, 4, 6):
                for c in range(8):
                    idx = r * 8 + c
                    if idx >= len(btns):
                        continue
                    try:
                        btns[idx].click(timeout=300)
                        page.wait_for_timeout(90)
                        for dc in (-1, 1):
                            nc = c + dc
                            if 0 <= nc < 8 and r - 1 >= 0:
                                btns[(r - 1) * 8 + nc].click(timeout=300)
                                page.wait_for_timeout(180)
                                if _diff_state(before, _capture_state(page))[0]:
                                    return
                    except Exception:
                        continue
        else:
            fallback_btns = _main_buttons(page)
            for i in range(min(len(fallback_btns), 10)):
                try:
                    fallback_btns[-1 - i].click(timeout=300)
                    page.wait_for_timeout(100)
                    if _diff_state(before, _capture_state(page))[0]:
                        return
                except Exception:
                    continue
        return

    if slug in ("backgammon", "ludo"):
        if not _click_if_present(page, r"roll", within_main=True, timeout_ms=600):
            page.keyboard.press("r" if slug == "backgammon" else "Space")
        page.wait_for_timeout(400)
        return

    if slug == "mancala":
        btns = _main_buttons(page)
        if btns:
            for b in btns:
                try:
                    txt = (b.inner_text() or "").strip()
                    if txt.isdigit() and int(txt) > 0:
                        b.click(timeout=400)
                        page.wait_for_timeout(250)
                        if _diff_state(before, _capture_state(page))[0]:
                            return
                except Exception:
                    continue
            page.keyboard.press("1")
            page.wait_for_timeout(200)
        return

    if slug == "dots-and-boxes":
        main = _stage_locator(page)
        # Check SVG lines/hit targets or buttons
        btns = _main_buttons(page)
        if btns:
            btns[min(len(btns) // 2, len(btns) - 1)].click(timeout=400)
            page.wait_for_timeout(200)
            if _diff_state(before, _capture_state(page))[0]:
                return
        svg_targets = main.locator("svg line, svg rect, svg path")
        cnt = min(svg_targets.count(), 40)
        for i in range(cnt):
            try:
                el = svg_targets.nth(i)
                box = el.bounding_box()
                if box and (box["width"] >= 10 or box["height"] >= 10):
                    page.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
                    page.wait_for_timeout(180)
                    if _diff_state(before, _capture_state(page))[0]:
                        return
            except Exception:
                continue
        return

    if slug == "ship-battle":
        _click_if_present(page, r"auto[- ]?place|random|shuffle", within_main=True, timeout_ms=600)
        page.wait_for_timeout(200)
        _click_if_present(page, r"^(start|ready|play|battle|confirm|begin)", within_main=True, timeout_ms=600)
        page.wait_for_timeout(250)
        # Click an enemy grid cell if battle started
        btns = _main_buttons(page)
        if btns:
            btns[min(len(btns) // 2, len(btns) - 1)].click(timeout=400)
            page.wait_for_timeout(200)
        return

    if slug == "mystery-face":
        if not _click_if_present(page, r"glasses|hat|hair|beard|mustache|smile|eyes|ask", within_main=True, timeout_ms=500):
            btns = _main_buttons(page)
            if btns:
                btns[0].click(timeout=450)
        page.wait_for_timeout(250)
        return

    if slug == "dominoes":
        btns = _main_buttons(page)
        for b in reversed(btns):
            try:
                b.click(timeout=400)
                page.wait_for_timeout(200)
                if _diff_state(before, _capture_state(page))[0]:
                    return
            except Exception:
                continue
        _click_if_present(page, r"draw|pass", within_main=True, timeout_ms=500)
        page.wait_for_timeout(250)
        return


def _interact_memory_word(page: Page, spec: GameSpec, before: dict[str, Any]) -> None:
    slug = spec.slug
    _dismiss_start_overlay(page)
    page.wait_for_timeout(120)

    if slug == "memory-match":
        btns = _main_buttons(page)
        if len(btns) >= 2:
            btns[0].click(timeout=450)
            page.wait_for_timeout(120)
            btns[1].click(timeout=450)
            page.wait_for_timeout(120)
        elif btns:
            btns[0].click(timeout=450)
        return

    if slug == "sound-memory":
        _click_if_present(page, r"^(start|play|begin|listen|go)", within_main=True, timeout_ms=600)
        # Wait for intro sequence playback to settle (up to ~3.5s) before tapping a pad
        deadline = time.monotonic() + 4.0
        while time.monotonic() < deadline:
            page.wait_for_timeout(450)
            after_wait = _capture_state(page)
            btns = _main_buttons(page, exclude_pattern=r"^(start|restart|reset|back|pause|sound|mute|help|rules|easy|medium|hard)$")
            if btns:
                try:
                    btns[0].click(timeout=400)
                    page.wait_for_timeout(250)
                    after = _capture_state(page)
                    if _diff_state(before, after)[0] or _diff_state(after_wait, after)[0]:
                        return
                except Exception:
                    continue
        # Fallback keyboard press
        page.keyboard.press("1")
        page.wait_for_timeout(250)
        return

    if slug == "word-guess":
        for ch in "CRANE":
            page.keyboard.press(ch)
            page.wait_for_timeout(60)
        page.keyboard.press("Enter")
        page.wait_for_timeout(350)
        return

    if slug == "word-connect":
        if _click_if_present(page, r"shuffle|hint|mix", within_main=True, timeout_ms=500):
            page.wait_for_timeout(220)
            if _diff_state(before, _capture_state(page))[0]:
                return
        btns = _main_buttons(page)
        for b in btns[:3]:
            try:
                b.click(timeout=350)
                page.wait_for_timeout(80)
            except Exception:
                continue
        return

    if slug == "word-search":
        if _click_if_present(page, r"hint", within_main=True, timeout_ms=500):
            page.wait_for_timeout(220)
            if _diff_state(before, _capture_state(page))[0]:
                return
        btns = _main_buttons(page)
        if len(btns) >= 4:
            b0 = btns[0].bounding_box()
            b3 = btns[3].bounding_box()
            if b0 and b3:
                _drag_points(
                    page,
                    b0["x"] + b0["width"] / 2,
                    b0["y"] + b0["height"] / 2,
                    b3["x"] + b3["width"] / 2,
                    b3["y"] + b3["height"] / 2,
                    steps=10,
                )
                page.wait_for_timeout(220)
        else:
            stage = _stage_locator(page)
            box = stage.bounding_box()
            if box:
                _drag_points(
                    page,
                    box["x"] + box["width"] * 0.25,
                    box["y"] + box["height"] * 0.35,
                    box["x"] + box["width"] * 0.65,
                    box["y"] + box["height"] * 0.35,
                    steps=10,
                )
                page.wait_for_timeout(220)


def _sample_idle_baseline(page: Page, deadline: float) -> tuple[dict[str, Any], dict[str, Any]]:
    """Capture an idle baseline snapshot pair (plus extra canvas samples to catch periodic blinks)."""
    from .harness import diff_images

    snap_0 = _capture_state(page)
    max_idle_mean = 0.0
    max_idle_frac = 0.0
    latest = snap_0

    if snap_0["has_canvas"] and snap_0["canvas_png"] is not None:
        samples: list[bytes] = [snap_0["canvas_png"]]
        for delay_ms in (110, 110, 120):
            remaining_ms = int((deadline - time.monotonic()) * 1000)
            if remaining_ms <= 50:
                break
            page.wait_for_timeout(min(delay_ms, remaining_ms))
            cur = _capture_state(page)
            latest = cur
            if cur["canvas_png"] is not None:
                for prev_png in samples:
                    d = diff_images(prev_png, cur["canvas_png"])
                    max_idle_mean = max(max_idle_mean, float(d["mean_diff"]))
                    max_idle_frac = max(max_idle_frac, float(d["changed_fraction"]))
                samples.append(cur["canvas_png"])
    else:
        remaining_ms = int((deadline - time.monotonic()) * 1000)
        wait_ms = min(300, max(0, remaining_ms))
        if wait_ms > 0:
            page.wait_for_timeout(wait_ms)
            latest = _capture_state(page)

    baseline = {
        "idle_dom": snap_0["dom"],
        "max_idle_mean": max_idle_mean,
        "max_idle_frac": max_idle_frac,
    }
    return latest, baseline


def interact_game(page: Page, spec: GameSpec, timeout_ms: int = 8000) -> str:
    """Perform a genuine opaque-box interaction for ``spec`` and assert visible mutation.

    Dismisses any Start overlay first, captures an idle baseline to reject ambient
    blinking canvases and ticking DOM timers, honors ``timeout_ms``, and returns a
    concise evidence string describing the observed DOM/SVG/canvas change.
    Raises ``AssertionError`` if no real state mutation occurred.
    """
    if timeout_ms <= 0:
        raise ValueError(f"timeout_ms must be positive, got {timeout_ms}")
    deadline = time.monotonic() + (timeout_ms / 1000.0)
    slug = spec.slug

    # Dismiss any Start/Play overlay BEFORE capturing the baseline so merely removing
    # an overlay on a dead game never counts as gameplay mutation.
    if slug != "sound-memory":
        if _dismiss_start_overlay(page):
            remaining_ms = int((deadline - time.monotonic()) * 1000)
            if remaining_ms > 0:
                page.wait_for_timeout(min(200, remaining_ms))

    before, idle_baseline = _sample_idle_baseline(page, deadline)

    if time.monotonic() >= deadline:
        raise AssertionError(
            f"Game '{slug}' ({spec.id}) exceeded timeout_ms={timeout_ms}ms before interaction"
        )

    if slug == "2048":
        _interact_2048(page)
    elif slug in ("sudoku", "cross-sums", "petdoku"):
        _interact_sudoku_like(page, max_digit=6 if slug == "petdoku" else 9)
    elif slug in ("water-sort", "nuts-and-bolts"):
        _interact_tube_sort(page, before)
    elif slug == "minesweeper":
        btns = _main_buttons(page)
        if btns:
            btns[len(btns) // 2].click(timeout=500)
            page.wait_for_timeout(220)
    elif slug == "pointers":
        btns = _main_buttons(page)
        for b in (btns[:6] + btns[-6:]):
            if time.monotonic() >= deadline:
                break
            try:
                b.click(timeout=350)
                page.wait_for_timeout(160)
                if _diff_state(before, _capture_state(page), idle_baseline)[0]:
                    break
            except Exception:
                continue
    elif slug == "number-match":
        if not _click_if_present(page, r"hint|add\s*row", within_main=True, timeout_ms=450):
            btns = _main_buttons(page)
            if len(btns) >= 2:
                btns[0].click(timeout=350)
                page.wait_for_timeout(100)
                btns[1].click(timeout=350)
        page.wait_for_timeout(220)
    elif spec.category == "arcade" or slug in ("block-burst", "wooden-blocks", "color-lines"):
        _interact_canvas_drag_or_click(page, spec)
    elif spec.category == "card":
        _interact_card_game(page, spec)
    elif spec.category == "board":
        _interact_board_game(page, spec, before)
    elif spec.category == "memory-word":
        _interact_memory_word(page, spec, before)
    else:
        _click_stage_center_and_wait(page, 200)

    after = _capture_state(page)
    if spec.canvas_mode == "yes" and (before.get("canvas_error") or after.get("canvas_error")):
        raise AssertionError(
            f"Canvas screenshot failed for canvas-primary game '{slug}' ({spec.id}): "
            f"before={before.get('canvas_error')}, after={after.get('canvas_error')}"
        )
    changed, evidence = _diff_state(before, after, idle_baseline)

    # Secondary gentle fallback for games whose initial overlay/focus required one more nudge
    if not changed and time.monotonic() < deadline and _visible_canvas(page) is not None:
        canvas = _visible_canvas(page)
        if canvas is not None:
            box = canvas.bounding_box()
            if box:
                _drag_points(
                    page,
                    box["x"] + box["width"] * 0.4,
                    box["y"] + box["height"] * 0.6,
                    box["x"] + box["width"] * 0.6,
                    box["y"] + box["height"] * 0.35,
                    steps=10,
                )
                page.keyboard.press("Space")
                remaining_ms = int((deadline - time.monotonic()) * 1000)
                if remaining_ms > 0:
                    page.wait_for_timeout(min(350, remaining_ms))
                after = _capture_state(page)
                changed, evidence = _diff_state(before, after, idle_baseline)

    if not changed:
        raise AssertionError(
            f"Game '{slug}' ({spec.id}) showed no visible DOM/SVG/canvas mutation after "
            f"interaction ({spec.interaction_hint}): {evidence}"
        )
    return evidence
