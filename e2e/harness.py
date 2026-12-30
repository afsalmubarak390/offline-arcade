"""Shared Playwright E2E harness, telemetry guards, PWA helpers, and GameShell UI actions."""

from __future__ import annotations

import io
import json
import re
import struct
import time
import urllib.parse
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable

from PIL import Image, ImageChops
from playwright.sync_api import Browser, BrowserContext, ConsoleMessage, Locator, Page, Request, Response

from .game_matrix import FORBIDDEN_STUB_PATTERNS
from .server import StaticDistServer

VIEWPORTS: dict[str, dict[str, Any]] = {
    "mobile_360": {
        "viewport": {"width": 360, "height": 800},
        "is_mobile": True,
        "has_touch": True,
        "device_scale_factor": 2,
    },
    "mobile_390": {
        "viewport": {"width": 390, "height": 844},
        "is_mobile": True,
        "has_touch": True,
        "device_scale_factor": 2,
    },
    "mobile_412": {
        "viewport": {"width": 412, "height": 915},
        "is_mobile": True,
        "has_touch": True,
        "device_scale_factor": 2,
    },
    "tablet_768": {
        "viewport": {"width": 768, "height": 1024},
        "is_mobile": True,
        "has_touch": True,
        "device_scale_factor": 2,
    },
    "desktop_1280": {
        "viewport": {"width": 1280, "height": 800},
        "is_mobile": False,
        "has_touch": False,
        "device_scale_factor": 1,
    },
    "landscape_844": {
        "viewport": {"width": 844, "height": 390},
        "is_mobile": True,
        "has_touch": True,
        "device_scale_factor": 2,
    },
}

WORD_GAME_SLUGS = frozenset({"word-guess", "word-connect", "word-search"})

ALLOWED_XML_NAMESPACES = frozenset({
    "http://www.w3.org/2000/svg",
    "http://www.w3.org/1999/xlink",
})

PNG_MAGIC = b"\x89PNG\r\n\x1a\n"

TAB_HASH_MAP: dict[str, str] = {
    "home": "#/",
    "categories": "#/categories",
    "category": "#/categories",
    "favourite": "#/favourites",
    "favourites": "#/favourites",
    "favorite": "#/favourites",
    "favorites": "#/favourites",
    "stat": "#/stats",
    "stats": "#/stats",
    "statistics": "#/stats",
    "setting": "#/settings",
    "settings": "#/settings",
}


def _url_origin(url: str) -> str:
    parsed = urllib.parse.urlsplit(url)
    if not parsed.scheme or not parsed.netloc:
        return ""
    return f"{parsed.scheme.lower()}://{parsed.netloc.lower()}"


@dataclass
class TestCase:
    id: str
    tier: int
    tags: list[str]
    fn: Callable[["TestContext"], None]
    description: str = ""


@dataclass
class TelemetryMonitor:
    """Collects console errors, page errors, failed requests, and external network requests."""

    allowed_origin: str = ""
    console_errors: list[str] = field(default_factory=list)
    page_errors: list[str] = field(default_factory=list)
    failed_requests: list[str] = field(default_factory=list)
    external_requests: list[str] = field(default_factory=list)
    _handlers: dict[int, tuple[Page, dict[str, Callable[..., Any]]]] = field(
        default_factory=dict, init=False, repr=False
    )
    _ctx_handlers: dict[int, tuple[BrowserContext, dict[str, Callable[..., Any]], set[int]]] = field(
        default_factory=dict, init=False, repr=False
    )

    def _is_same_origin(self, url: str) -> bool:
        if not self.allowed_origin:
            return True
        allowed = urllib.parse.urlsplit(self.allowed_origin)
        parsed = urllib.parse.urlsplit(url)
        a_scheme = allowed.scheme.lower()
        p_scheme = parsed.scheme.lower()
        a_host = (allowed.hostname or "").lower()
        p_host = (parsed.hostname or "").lower()
        a_port = allowed.port or (443 if a_scheme == "https" else 80)
        p_port = parsed.port or (443 if p_scheme in ("https", "wss") else 80)
        if p_scheme in ("ws", "wss"):
            scheme_ok = (a_scheme == "https" and p_scheme == "wss") or (
                a_scheme == "http" and p_scheme == "ws"
            )
            return scheme_ok and p_host == a_host and p_port == a_port
        return p_scheme == a_scheme and p_host == a_host and p_port == a_port

    def _record_external(self, url: str, dedup: bool = False) -> None:
        if dedup and url in self.external_requests:
            return
        self.external_requests.append(url)

    def _on_console(self, msg: ConsoleMessage) -> None:
        if msg.type == "error":
            text = msg.text
            loc = ""
            try:
                if msg.location and msg.location.get("url"):
                    loc = f" ({msg.location['url']})"
            except Exception:
                pass
            self.console_errors.append(f"{text}{loc}")

    def _on_pageerror(self, err: Any) -> None:
        self.page_errors.append(str(err))

    def _on_request(self, req: Request) -> None:
        url = req.url
        if not url or url.startswith("data:") or url.startswith("blob:") or url.startswith("about:"):
            return
        lower = url.lower()
        if lower.startswith(("http://", "https://")):
            if self.allowed_origin and not self._is_same_origin(url):
                self._record_external(url)
        elif lower.startswith(("ws://", "wss://")):
            if self.allowed_origin and not self._is_same_origin(url):
                self._record_external(url, dedup=True)
        elif lower.startswith("ftp://"):
            if self.allowed_origin:
                self._record_external(url, dedup=True)

    def _on_websocket(self, ws: Any) -> None:
        url = getattr(ws, "url", "") or ""
        if not url:
            return
        lower = url.lower()
        if lower.startswith(("ws://", "wss://")):
            if self.allowed_origin and not self._is_same_origin(url):
                self._record_external(url, dedup=True)

    def _on_response(self, resp: Response) -> None:
        if resp.status >= 400:
            self.failed_requests.append(f"{resp.status} {resp.url}")

    def _on_requestfailed(self, req: Request) -> None:
        failure = req.failure
        reason = failure if isinstance(failure, str) else (str(failure) if failure else "requestfailed")
        self.failed_requests.append(f"{reason} {req.url}")

    def attach(self, page: Page, allowed_origin: str | None = None) -> None:
        if allowed_origin:
            self.allowed_origin = allowed_origin
        pid = id(page)
        if pid in self._handlers:
            return
        handlers: dict[str, Callable[..., Any]] = {
            "console": self._on_console,
            "pageerror": self._on_pageerror,
            "websocket": self._on_websocket,
        }
        ctx = getattr(page, "context", None)
        if ctx is not None:
            cid = id(ctx)
            if cid not in self._ctx_handlers:
                ctx_handlers: dict[str, Callable[..., Any]] = {
                    "request": self._on_request,
                    "response": self._on_response,
                    "requestfailed": self._on_requestfailed,
                }
                for event, fn in ctx_handlers.items():
                    ctx.on(event, fn)
                self._ctx_handlers[cid] = (ctx, ctx_handlers, {pid})
            else:
                self._ctx_handlers[cid][2].add(pid)
        else:
            handlers["request"] = self._on_request
            handlers["response"] = self._on_response
            handlers["requestfailed"] = self._on_requestfailed

        for event, fn in handlers.items():
            page.on(event, fn)
        self._handlers[pid] = (page, handlers)

    def detach(self, page: Page) -> None:
        pid = id(page)
        entry = self._handlers.pop(pid, None)
        if entry is not None:
            target_page, handlers = entry
            for event, fn in handlers.items():
                try:
                    target_page.remove_listener(event, fn)
                except Exception:
                    pass
        for cid in list(self._ctx_handlers.keys()):
            ctx, ctx_handlers, page_ids = self._ctx_handlers[cid]
            if pid in page_ids:
                page_ids.discard(pid)
                if not page_ids:
                    self._ctx_handlers.pop(cid, None)
                    for event, fn in ctx_handlers.items():
                        try:
                            ctx.remove_listener(event, fn)
                        except Exception:
                            pass

    def reset(self) -> None:
        self.console_errors.clear()
        self.page_errors.clear()
        self.failed_requests.clear()
        self.external_requests.clear()

    def snapshot(self) -> dict[str, list[str]]:
        return {
            "console_errors": list(self.console_errors),
            "page_errors": list(self.page_errors),
            "failed_requests": list(self.failed_requests),
            "external_requests": list(self.external_requests),
        }

    def assert_clean(self, allow_offline_aborts: bool = False) -> None:
        failed = list(self.failed_requests)
        console = list(self.console_errors)
        if allow_offline_aborts:
            offline_tokens = ("ERR_INTERNET_DISCONNECTED", "ERR_NAME_NOT_RESOLVED", "ERR_CONNECTION_REFUSED")
            failed = [f for f in failed if not any(t in f for t in offline_tokens)]
            console = [c for c in console if not any(t in c for t in offline_tokens)]

        problems: list[str] = []
        if self.external_requests:
            problems.append(f"external_requests={self.external_requests}")
        if self.page_errors:
            problems.append(f"page_errors={self.page_errors}")
        if failed:
            problems.append(f"failed_requests={failed}")
        if console:
            problems.append(f"console_errors={console}")

        if problems:
            raise AssertionError("Telemetry violations: " + "; ".join(problems))


@dataclass
class TestContext:
    browser: Browser
    base_url: str
    dist_dir: Path | None
    server: StaticDistServer | None
    default_viewport: str = "mobile_390"
    screenshot_dir: Path | None = None
    _sessions: list[tuple[BrowserContext, Page, TelemetryMonitor]] = field(
        default_factory=list, init=False, repr=False
    )

    def new_session(
        self,
        viewport: str = "mobile_390",
        service_workers: str = "allow",
    ) -> tuple[BrowserContext, Page, TelemetryMonitor]:
        if viewport not in VIEWPORTS:
            raise ValueError(f"Unknown viewport preset '{viewport}'. Valid: {sorted(VIEWPORTS)}")
        preset = dict(VIEWPORTS[viewport])
        ctx = self.browser.new_context(service_workers=service_workers, **preset)
        page = ctx.new_page()
        page.set_default_timeout(15000)
        telemetry = TelemetryMonitor(allowed_origin=_url_origin(self.base_url))
        telemetry.attach(page)
        self._sessions.append((ctx, page, telemetry))
        return ctx, page, telemetry

    def close_all(self) -> None:
        while self._sessions:
            ctx, page, telemetry = self._sessions.pop()
            try:
                telemetry.detach(page)
            except Exception:
                pass
            try:
                ctx.close()
            except Exception:
                pass

    def save_screenshot(self, page: Page, name: str) -> Path | None:
        if self.screenshot_dir is None:
            return None
        self.screenshot_dir.mkdir(parents=True, exist_ok=True)
        safe = re.sub(r"[^a-zA-Z0-9._-]+", "_", name).strip("_") or "shot"
        if not safe.endswith(".png"):
            safe += ".png"
        out_path = self.screenshot_dir / safe
        page.screenshot(path=str(out_path), full_page=False)
        return out_path


def wait_for_sw_ready_and_active(page: Page, timeout_ms: int = 20000) -> dict[str, Any]:
    """Poll navigator.serviceWorker.getRegistration() until active.state === 'activated'
    AND navigator.serviceWorker.controller is non-null.

    Does NOT trust navigator.serviceWorker.ready alone because it resolves while
    reg.active.state is still 'activating'. Reloads once online if activated without
    controlling yet (non-clientsClaim fallback).
    """
    deadline = time.monotonic() + (timeout_ms / 1000.0)
    reloaded = False
    last_state: dict[str, Any] = {}

    while time.monotonic() < deadline:
        try:
            state = page.evaluate(
                """async () => {
                    if (!('serviceWorker' in navigator)) {
                        return { supported: false, hasReg: false, activeState: null, hasController: false, scope: null };
                    }
                    const reg = await navigator.serviceWorker.getRegistration();
                    return {
                        supported: true,
                        hasReg: Boolean(reg),
                        activeState: reg && reg.active ? reg.active.state : null,
                        installingState: reg && reg.installing ? reg.installing.state : null,
                        waitingState: reg && reg.waiting ? reg.waiting.state : null,
                        hasController: Boolean(navigator.serviceWorker.controller),
                        controllerState: navigator.serviceWorker.controller ? navigator.serviceWorker.controller.state : null,
                        scope: reg ? reg.scope : null,
                    };
                }"""
            )
            last_state = state
        except Exception as exc:
            last_state = {"error": str(exc)}
            page.wait_for_timeout(200)
            continue

        if not state.get("supported"):
            raise AssertionError("Service Worker API is not supported in this browser context")

        if state.get("activeState") == "activated" and state.get("hasController"):
            return state

        if state.get("activeState") == "activated" and not state.get("hasController") and not reloaded:
            reloaded = True
            page.reload(wait_until="domcontentloaded")
            page.wait_for_timeout(300)
            continue

        page.wait_for_timeout(200)

    raise AssertionError(
        f"Service Worker did not become activated+controlling within {timeout_ms}ms. "
        f"Last state: {last_state}"
    )


def assert_no_stubs(page: Page, game_slug: str | None = None) -> None:
    """Assert rendered body text has zero forbidden stub/placeholder phrases."""
    body_text = page.evaluate("() => document.body ? (document.body.innerText || '') : ''")
    is_word_game = game_slug in WORD_GAME_SLUGS

    violations: list[str] = []
    for pattern in FORBIDDEN_STUB_PATTERNS:
        if is_word_game and pattern == r"\bstub\b":
            # Avoid false positive if a word-game dictionary picks "STUB" as an individual
            # letter/word tile button or chip, while still catching headings (h1-h6), prose,
            # headers, dialogs, and stub phrases anywhere in the DOM.
            stub_hits = page.evaluate(
                """() => {
                    const hits = [];
                    if (!document.body) return hits;
                    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
                    const stubRe = /\\bstub\\b/i;
                    const exactTileRe = /^stub$/i;
                    const forbiddenAncestorSel = 'header, [role="dialog"], h1, h2, h3, h4, h5, h6, p, nav, footer, article';
                    const allowedTileSel = 'button, [role="button"], [role="gridcell"], [role="cell"], span, li';
                    let node;
                    while ((node = walker.nextNode())) {
                        const raw = (node.nodeValue || '').trim();
                        if (!raw || !stubRe.test(raw)) continue;
                        const el = node.parentElement;
                        if (!el) {
                            hits.push(raw.slice(0, 48));
                            continue;
                        }
                        const style = getComputedStyle(el);
                        if (style.display === 'none' || style.visibility === 'hidden') continue;
                        if (el.closest(forbiddenAncestorSel)) {
                            hits.push(`${el.tagName.toLowerCase()}: '${raw.slice(0, 48)}'`);
                            continue;
                        }
                        const tile = el.closest(allowedTileSel);
                        const inMain = Boolean(el.closest('main'));
                        const tileText = tile ? (tile.textContent || '').trim() : '';
                        const rect = tile ? tile.getBoundingClientRect() : null;
                        const isCompactSingleWordTile = Boolean(
                            tile &&
                            inMain &&
                            exactTileRe.test(tileText) &&
                            (!rect || (rect.width <= 220 && rect.height <= 72))
                        );
                        if (!isCompactSingleWordTile) {
                            hits.push(`${el.tagName.toLowerCase()}: '${raw.slice(0, 48)}'`);
                        }
                    }
                    return hits;
                }"""
            )
            if stub_hits:
                violations.append(f"{pattern} matched non-tile text: {stub_hits[:5]}")
            elif re.search(r"\b(?:is a stub|stub screen|stub game|stub implementation)\b", body_text, re.I):
                violations.append(f"{pattern} matched stub phrase in body")
            continue

        m = re.search(pattern, body_text, re.I)
        if m:
            start = max(0, m.start() - 24)
            end = min(len(body_text), m.end() + 24)
            snippet = body_text[start:end].replace("\n", " ")
            violations.append(f"{pattern} -> '...{snippet}...'")

    if violations:
        ctx_label = f" (game={game_slug})" if game_slug else ""
        raise AssertionError(f"Forbidden stub/placeholder text found{ctx_label}: {violations}")


def assert_no_bad_values(page: Page) -> None:
    """Assert zero NaN, undefined, [object Object], Infinity, or React error boundary text."""
    body_text = page.evaluate("() => document.body ? (document.body.innerText || '') : ''")
    checks = [
        (r"(?<![A-Za-z])NaN(?:(?:ms|px|pts?|rem|em|deg|s|m|h|%)(?![A-Za-z])|(?![A-Za-z]))", "NaN"),
        (r"\bundefined\b", "undefined"),
        (r"\[object Object\]", "[object Object]"),
        (r"\bInfinity\b", "Infinity"),
        (r"Something went wrong", "React error boundary fallback"),
    ]
    hits: list[str] = []
    for pattern, label in checks:
        m = re.search(pattern, body_text)
        if m:
            start = max(0, m.start() - 20)
            end = min(len(body_text), m.end() + 20)
            snippet = body_text[start:end].replace("\n", " ")
            hits.append(f"{label}: '...{snippet}...'")
    if hits:
        raise AssertionError(f"Bad runtime values found in DOM text: {hits}")


def assert_no_external_dom_urls(page: Page, allowed_origin: str) -> list[str]:
    """Scan live DOM URL attributes and computed background-image URLs for external references."""
    allowed = _url_origin(allowed_origin) if allowed_origin else ""
    raw_urls: list[dict[str, str]] = page.evaluate(
        """() => {
            const results = [];
            const pushUrl = (source, raw) => {
                if (!raw) return;
                const val = raw.trim();
                if (!val) return;
                results.push({ source, url: val });
            };
            const extractCssUrls = (source, cssVal) => {
                if (!cssVal || cssVal === 'none' || !cssVal.includes('url(')) return;
                const re = /url\\(\\s*(['"]?)(.*?)\\1\\s*\\)/g;
                let m;
                while ((m = re.exec(cssVal)) !== null) {
                    pushUrl(source, m[2]);
                }
            };

            const attrNames = ['src', 'href', 'xlink:href'];
            for (const attr of attrNames) {
                const nodes = document.querySelectorAll(`[${attr.replace(':', '\\\\:')}]`);
                for (const el of nodes) {
                    pushUrl(`${el.tagName.toLowerCase()}[${attr}]`, el.getAttribute(attr));
                }
            }
            for (const el of document.querySelectorAll('video[poster]')) {
                pushUrl('video[poster]', el.getAttribute('poster'));
            }
            for (const el of document.querySelectorAll('object[data]')) {
                pushUrl('object[data]', el.getAttribute('data'));
            }
            for (const el of document.querySelectorAll('form[action]')) {
                pushUrl('form[action]', el.getAttribute('action'));
            }
            for (const el of document.querySelectorAll('embed[src], source[src]')) {
                pushUrl(`${el.tagName.toLowerCase()}[src]`, el.getAttribute('src'));
            }
            for (const el of document.querySelectorAll('[srcset]')) {
                const ss = el.getAttribute('srcset') || '';
                for (const part of ss.split(',')) {
                    const first = part.trim().split(/\\s+/)[0];
                    if (first) pushUrl(`${el.tagName.toLowerCase()}[srcset]`, first);
                }
            }
            for (const el of document.querySelectorAll('image')) {
                pushUrl('svg image[href]', el.getAttribute('href'));
                pushUrl('svg image[xlink:href]', el.getAttribute('xlink:href'));
            }
            for (const el of document.querySelectorAll('*')) {
                const tag = el.tagName.toLowerCase();
                const cs = getComputedStyle(el);
                extractCssUrls(`${tag}[style.backgroundImage]`, cs.backgroundImage);
                extractCssUrls(`${tag}[style.maskImage]`, cs.maskImage);
                extractCssUrls(`${tag}[style.webkitMaskImage]`, cs.webkitMaskImage);
                for (const pseudo of ['::before', '::after']) {
                    const pcs = getComputedStyle(el, pseudo);
                    extractCssUrls(`${tag}${pseudo}[backgroundImage]`, pcs.backgroundImage);
                    extractCssUrls(`${tag}${pseudo}[content]`, pcs.content);
                    extractCssUrls(`${tag}${pseudo}[maskImage]`, pcs.maskImage);
                    extractCssUrls(`${tag}${pseudo}[webkitMaskImage]`, pcs.webkitMaskImage);
                }
            }
            const scanRules = (rules) => {
                if (!rules) return;
                for (const rule of rules) {
                    if (rule.href) {
                        pushUrl('stylesheet[@import]', rule.href);
                    }
                    if (rule.cssText && rule.cssText.includes('url(')) {
                        extractCssUrls('stylesheet[cssRule]', rule.cssText);
                    }
                    if (rule.cssRules) {
                        try { scanRules(rule.cssRules); } catch (_err) {}
                    }
                }
            };
            for (const sheet of Array.from(document.styleSheets || [])) {
                try {
                    scanRules(sheet.cssRules);
                } catch (_err) {
                    // SecurityError on cross-origin stylesheet (already caught by link[href] & TelemetryMonitor)
                }
            }
            return results;
        }"""
    )

    violations: list[str] = []
    for entry in raw_urls:
        url = entry["url"].strip()
        lower = url.lower()
        if (
            lower.startswith("#")
            or lower.startswith("data:")
            or lower.startswith("blob:")
            or lower.startswith("javascript:")
            or lower.startswith("mailto:")
            or url in ALLOWED_XML_NAMESPACES
        ):
            continue
        if lower.startswith("//") or lower.startswith("ftp://"):
            violations.append(f"{entry['source']} -> {url}")
            continue
        if lower.startswith(("http://", "https://", "ws://", "wss://")):
            if not allowed:
                violations.append(f"{entry['source']} -> {url}")
            else:
                a_parsed = urllib.parse.urlsplit(allowed)
                u_parsed = urllib.parse.urlsplit(url)
                u_scheme = u_parsed.scheme.lower()
                a_scheme = a_parsed.scheme.lower()
                a_host = (a_parsed.hostname or "").lower()
                u_host = (u_parsed.hostname or "").lower()
                a_port = a_parsed.port or (443 if a_scheme == "https" else 80)
                u_port = u_parsed.port or (443 if u_scheme in ("https", "wss") else 80)
                if u_scheme in ("ws", "wss"):
                    ok = ((a_scheme == "https" and u_scheme == "wss") or (a_scheme == "http" and u_scheme == "ws")) and u_host == a_host and u_port == a_port
                else:
                    ok = u_scheme == a_scheme and u_host == a_host and u_port == a_port
                if not ok:
                    violations.append(f"{entry['source']} -> {url}")

    if violations:
        raise AssertionError(f"External DOM URLs detected (allowed={allowed}): {violations}")
    return []


def assert_no_overflow(page: Page, label: str = "") -> None:
    """Assert zero horizontal overflow beyond 1px subpixel rounding."""
    metrics = page.evaluate(
        """() => ({
            scrollWidth: document.documentElement.scrollWidth,
            clientWidth: document.documentElement.clientWidth,
            innerWidth: window.innerWidth,
        })"""
    )
    if metrics["scrollWidth"] > metrics["clientWidth"] + 1:
        suffix = f" ({label})" if label else ""
        raise AssertionError(
            f"Horizontal overflow detected{suffix}: "
            f"scrollWidth={metrics['scrollWidth']} > clientWidth={metrics['clientWidth']}"
        )


def diff_images(png_a: bytes, png_b: bytes) -> dict[str, Any]:
    """Compare two PNG byte buffers using Pillow (no numpy)."""
    img_a = Image.open(io.BytesIO(png_a)).convert("RGB")
    img_b = Image.open(io.BytesIO(png_b)).convert("RGB")
    if img_a.size != img_b.size:
        return {
            "changed": True,
            "bbox": (0, 0, max(img_a.width, img_b.width), max(img_a.height, img_b.height)),
            "mean_diff": 255.0,
            "changed_fraction": 1.0,
        }

    diff = ImageChops.difference(img_a, img_b)
    bbox = diff.getbbox()
    if bbox is None:
        return {
            "changed": False,
            "bbox": None,
            "mean_diff": 0.0,
            "changed_fraction": 0.0,
        }

    hist = diff.histogram()
    total_channels = img_a.width * img_a.height * 3
    sum_abs = 0
    for c in range(3):
        offset = c * 256
        for val in range(1, 256):
            sum_abs += val * hist[offset + val]
    mean_diff = sum_abs / total_channels if total_channels else 0.0

    # Fraction of pixels with any channel difference > 0 (fast grayscale bbox/hist)
    gray = diff.convert("L")
    ghist = gray.histogram()
    total_pixels = img_a.width * img_a.height
    unchanged_pixels = ghist[0]
    changed_fraction = (total_pixels - unchanged_pixels) / total_pixels if total_pixels else 0.0

    return {
        "changed": True,
        "bbox": bbox,
        "mean_diff": mean_diff,
        "changed_fraction": changed_fraction,
    }


def read_canvas_png(page: Page, canvas_locator: Locator | None = None) -> bytes:
    """Screenshot the first visible <canvas> (or supplied locator) as PNG bytes."""
    if canvas_locator is not None:
        return canvas_locator.screenshot(type="png")
    canvases = page.locator("canvas")
    count = canvases.count()
    for i in range(count):
        c = canvases.nth(i)
        if c.is_visible():
            return c.screenshot(type="png")
    raise AssertionError("No visible <canvas> element found on page")


def parse_png_dimensions(data: bytes) -> tuple[int, int]:
    """Validate PNG signature and unpack IHDR (width, height)."""
    if len(data) < 24:
        raise ValueError(f"PNG data too short ({len(data)} bytes)")
    if data[:8] != PNG_MAGIC:
        raise ValueError(f"Invalid PNG magic bytes: {data[:8]!r}")
    chunk_type = data[12:16]
    if chunk_type != b"IHDR":
        raise ValueError(f"Expected IHDR chunk, got {chunk_type!r}")
    width, height = struct.unpack(">II", data[16:24])
    return int(width), int(height)


def _extract_balanced_array(text: str, start_idx: int) -> str | None:
    if start_idx >= len(text) or text[start_idx] != "[":
        return None
    depth = 0
    in_str: str | None = None
    escaped = False
    for idx in range(start_idx, len(text)):
        ch = text[idx]
        if in_str is not None:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == in_str:
                in_str = None
            continue
        if ch in ("'", '"'):
            in_str = ch
        elif ch == "[":
            depth += 1
        elif ch == "]":
            depth -= 1
            if depth == 0:
                return text[start_idx : idx + 1]
    return None


def _split_top_level_js_array(arr_text: str) -> list[str]:
    """Split a balanced JS array literal `[...]` into top-level raw item strings."""
    inner = arr_text.strip()
    if not (inner.startswith("[") and inner.endswith("]")):
        return []
    inner = inner[1:-1]
    items: list[str] = []
    buf: list[str] = []
    in_str: str | None = None
    escaped = False
    depth_brace = 0
    depth_bracket = 0
    depth_paren = 0

    for ch in inner:
        if in_str is not None:
            buf.append(ch)
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == in_str:
                in_str = None
            continue
        if ch in ("'", '"'):
            in_str = ch
            buf.append(ch)
        elif ch == "{":
            depth_brace += 1
            buf.append(ch)
        elif ch == "}":
            depth_brace = max(0, depth_brace - 1)
            buf.append(ch)
        elif ch == "[":
            depth_bracket += 1
            buf.append(ch)
        elif ch == "]":
            depth_bracket = max(0, depth_bracket - 1)
            buf.append(ch)
        elif ch == "(":
            depth_paren += 1
            buf.append(ch)
        elif ch == ")":
            depth_paren = max(0, depth_paren - 1)
            buf.append(ch)
        elif ch == "," and depth_brace == 0 and depth_bracket == 0 and depth_paren == 0:
            item = "".join(buf).strip()
            if item:
                items.append(item)
            buf = []
        else:
            buf.append(ch)

    tail = "".join(buf).strip()
    if tail:
        items.append(tail)
    return items


def _unescape_js_string(raw: str) -> str:
    return (
        raw.replace("\\\\", "\\")
        .replace('\\"', '"')
        .replace("\\'", "'")
        .replace("\\/", "/")
    )


def get_sw_precache_urls(sw_js_text: str) -> set[str]:
    """Extract precached URLs from Workbox ``precacheAndRoute([...])`` without eval."""
    urls: set[str] = set()
    str_lit_re = re.compile(r"""^(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')$""", re.S)
    obj_url_re = re.compile(
        r"""(?:^|[{,\s])(?:["']?url["']?)\s*:\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')""",
        re.S,
    )

    for match in re.finditer(r"precacheAndRoute\s*\(\s*", sw_js_text):
        arr_start = match.end()
        if arr_start >= len(sw_js_text) or sw_js_text[arr_start] != "[":
            continue
        arr_text = _extract_balanced_array(sw_js_text, arr_start)
        if not arr_text:
            continue

        # Fast path: valid JSON array
        try:
            parsed = json.loads(arr_text)
            if isinstance(parsed, list):
                for item in parsed:
                    if isinstance(item, str):
                        urls.add(item.lstrip("/"))
                    elif isinstance(item, dict) and isinstance(item.get("url"), str):
                        urls.add(item["url"].lstrip("/"))
                continue
        except json.JSONDecodeError:
            pass

        # Independent per-entry parser: handles mixed {url:...} + bare strings,
        # single/double quotes, trailing commas, and multiple precacheAndRoute calls.
        for item in _split_top_level_js_array(arr_text):
            sm = str_lit_re.match(item)
            if sm:
                raw_val = sm.group(1) if sm.group(1) is not None else sm.group(2)
                urls.add(_unescape_js_string(raw_val).lstrip("/"))
                continue
            if item.startswith("{"):
                om = obj_url_re.search(item)
                if om:
                    raw_val = om.group(1) if om.group(1) is not None else om.group(2)
                    urls.add(_unescape_js_string(raw_val).lstrip("/"))

    return urls


def open_game(page: Page, base_url: str, slug: str, timeout_ms: int = 15000) -> None:
    """Navigate to ``#/play/<slug>`` and wait until the playable stage finishes loading."""
    target = f"{base_url.rstrip('/')}/#/play/{slug}"
    page.goto(target, wait_until="domcontentloaded")

    deadline = time.monotonic() + (timeout_ms / 1000.0)
    while time.monotonic() < deadline:
        ready = page.evaluate(
            """(expectedSlug) => {
                if (!window.location.hash.includes('/play/' + expectedSlug)) return false;
                const main = document.querySelector('main');
                if (!main) return false;
                const rect = main.getBoundingClientRect();
                if (rect.width < 100 || rect.height < 100) return false;
                const text = (main.innerText || '').trim();
                if (/^loading\\b.*$/i.test(text) && !main.querySelector('canvas, svg, button')) return false;
                const hasPlayable = Boolean(
                    main.querySelector('canvas') ||
                    main.querySelectorAll('svg').length > 0 ||
                    main.querySelectorAll('button, [role="gridcell"], [role="button"]').length > 0
                );
                return hasPlayable;
            }""",
            slug,
        )
        if ready:
            page.wait_for_timeout(150)
            return
        page.wait_for_timeout(150)

    raise AssertionError(f"Game route '#/play/{slug}' did not reach a playable state within {timeout_ms}ms")


def find_header_button(page: Page, pattern: str | re.Pattern[str]) -> Locator:
    """Locate a button inside the top GameShell header (or top 110px region fallback)."""
    regex = re.compile(pattern, re.I) if isinstance(pattern, str) else pattern
    header = page.locator("header")
    if header.count() > 0 and header.first.is_visible():
        # 1) Accessible name via role
        btn = header.first.get_by_role("button", name=regex)
        if btn.count() > 0:
            return btn.first
        # 2) Fallback: check aria-label, title, innerText on all buttons inside header
        buttons = header.first.locator("button")
        for i in range(buttons.count()):
            cand = buttons.nth(i)
            meta = " ".join(
                filter(
                    None,
                    [
                        cand.get_attribute("aria-label") or "",
                        cand.get_attribute("title") or "",
                        (cand.inner_text() or "").strip(),
                    ],
                )
            )
            if regex.search(meta):
                return cand

    # Fallback: top 110px of viewport
    all_btns = page.locator("button")
    for i in range(all_btns.count()):
        cand = all_btns.nth(i)
        try:
            if not cand.is_visible():
                continue
            box = cand.bounding_box()
            if not box or box["y"] > 110:
                continue
            meta = " ".join(
                filter(
                    None,
                    [
                        cand.get_attribute("aria-label") or "",
                        cand.get_attribute("title") or "",
                        (cand.inner_text() or "").strip(),
                    ],
                )
            )
            if regex.search(meta):
                return cand
        except Exception:
            continue

    raise AssertionError(f"Header button matching {regex.pattern!r} not found")


def click_dialog_confirm(page: Page, timeout_ms: int = 1500) -> bool:
    """If a confirmation dialog is open, click its primary confirm button (never Cancel)."""
    dialog = page.locator('[role="dialog"], [role="alertdialog"]')
    deadline = time.monotonic() + (timeout_ms / 1000.0)
    while time.monotonic() < deadline:
        if dialog.count() > 0 and dialog.last.is_visible():
            break
        page.wait_for_timeout(100)
    else:
        return False

    active = dialog.last
    confirm_re = re.compile(r"confirm|yes|reset|switch|change|continue|ok|delete|erase|wipe|clear|restart|leave", re.I)
    cancel_re = re.compile(r"cancel|close|keep|\bno\b|dismiss|back", re.I)
    buttons = active.get_by_role("button")
    for i in range(buttons.count()):
        btn = buttons.nth(i)
        try:
            if not btn.is_visible():
                continue
            name = (btn.get_attribute("aria-label") or btn.inner_text() or "").strip()
            if cancel_re.search(name):
                continue
            if confirm_re.search(name):
                btn.click(timeout=1500)
                page.wait_for_timeout(180)
                return True
        except Exception:
            continue
    return False


def press_escape_and_wait_closed(page: Page) -> None:
    """Press Escape and assert any visible role='dialog' overlay closes cleanly."""
    page.keyboard.press("Escape")
    deadline = time.monotonic() + 3.0
    while time.monotonic() < deadline:
        dialogs = page.get_by_role("dialog")
        any_visible = False
        for i in range(dialogs.count()):
            try:
                if dialogs.nth(i).is_visible():
                    any_visible = True
                    break
            except Exception:
                continue
        if not any_visible:
            return
        page.wait_for_timeout(100)
    raise AssertionError("Dialog/overlay did not close after pressing Escape")


def perform_pause_resume(page: Page) -> None:
    """Click header Pause, verify pause overlay & Resume appear, click Resume, verify closed."""
    pause_btn = find_header_button(page, r"\bpause\b")
    pause_btn.click(timeout=3000)

    resume_re = re.compile(r"\bresume\b|\bcontinue\b", re.I)
    dialog = page.get_by_role("dialog")
    resume_btn: Locator | None = None
    deadline = time.monotonic() + 3.0
    while time.monotonic() < deadline:
        if dialog.count() > 0 and dialog.last.is_visible():
            cand = dialog.last.get_by_role("button", name=resume_re)
            if cand.count() > 0 and cand.first.is_visible():
                resume_btn = cand.first
                break
        cand_any = page.get_by_role("button", name=resume_re)
        if cand_any.count() > 0 and cand_any.first.is_visible():
            resume_btn = cand_any.first
            break
        page.wait_for_timeout(100)

    if resume_btn is None:
        raise AssertionError("Pause overlay with Resume button did not appear after clicking Pause")

    resume_btn.click(timeout=3000)
    page.wait_for_timeout(200)

    # Confirm both dialog and non-dialog pause overlays are closed
    close_deadline = time.monotonic() + 2.0
    while time.monotonic() < close_deadline:
        dialog_open = False
        if dialog.count() > 0:
            for i in range(dialog.count()):
                try:
                    if dialog.nth(i).is_visible():
                        text = (dialog.nth(i).inner_text() or "").lower()
                        if "pause" in text or "resume" in text:
                            dialog_open = True
                            break
                except Exception:
                    continue
        resume_still_visible = False
        try:
            if resume_btn.is_visible():
                resume_still_visible = True
        except Exception:
            resume_still_visible = False
        if not resume_still_visible:
            strict_resume = page.get_by_role("button", name=re.compile(r"\bresume\b", re.I))
            for i in range(strict_resume.count()):
                try:
                    if strict_resume.nth(i).is_visible():
                        resume_still_visible = True
                        break
                except Exception:
                    continue
        if not dialog_open and not resume_still_visible:
            return
        page.wait_for_timeout(100)

    raise AssertionError("Pause overlay or Resume button remained visible after clicking Resume")


def open_close_instructions(page: Page) -> str:
    """Open Instructions/Help modal, assert non-empty text, close it cleanly, and return text."""
    help_btn = find_header_button(page, r"help|instruction|how to play|rules|info|\?")
    help_btn.click(timeout=3000)

    dialog = page.get_by_role("dialog")
    deadline = time.monotonic() + 3.0
    while time.monotonic() < deadline:
        if dialog.count() > 0 and dialog.last.is_visible():
            break
        page.wait_for_timeout(100)
    else:
        raise AssertionError("Instructions/Help dialog did not open")

    active = dialog.last
    text = (active.inner_text() or "").strip()
    if len(text) < 10:
        raise AssertionError(f"Instructions dialog text unexpectedly short/empty: {text!r}")

    close_btn = active.get_by_role("button", name=re.compile(r"close|got it|ok|done|back|dismiss", re.I))
    if close_btn.count() > 0 and close_btn.first.is_visible():
        close_btn.first.click(timeout=2000)
        page.wait_for_timeout(150)
    else:
        press_escape_and_wait_closed(page)

    # Ensure dialog actually closed
    deadline = time.monotonic() + 2.0
    while time.monotonic() < deadline:
        if active.is_visible():
            page.wait_for_timeout(100)
        else:
            break
    if active.is_visible():
        press_escape_and_wait_closed(page)
    return text


def perform_restart(page: Page) -> None:
    """Click header Restart, confirm dialog if opened, and assert playable stage remains clean."""
    restart_btn = find_header_button(page, r"restart|new game|reset")
    restart_btn.click(timeout=3000)
    click_dialog_confirm(page, timeout_ms=800)
    page.wait_for_timeout(250)
    assert_no_bad_values(page)


def go_back(page: Page) -> None:
    """Click header Back button and assert hash route leaves #/play/."""
    back_btn = find_header_button(page, r"\bback\b|\bexit\b")
    back_btn.click(timeout=3000)
    deadline = time.monotonic() + 4.0
    while time.monotonic() < deadline:
        h = page.evaluate("() => window.location.hash")
        if "/play/" not in h:
            page.wait_for_timeout(150)
            return
        page.wait_for_timeout(100)
    raise AssertionError(f"Back button did not leave #/play/ route; hash={page.evaluate('() => window.location.hash')}")


def get_playfield_snapshot(page: Page) -> dict[str, Any]:
    """Capture stage text, counts of interactive elements, and canvas PNG if visible."""
    meta = page.evaluate(
        """() => {
            const root = document.querySelector('main') || document.body;
            const btns = root.querySelectorAll('button, [role="button"], [role="gridcell"], [role="cell"]');
            const svgs = root.querySelectorAll('svg');
            const paths = root.querySelectorAll('svg path, svg circle, svg rect, svg line');
            return {
                text: (root.innerText || '').trim(),
                buttonCount: btns.length,
                svgCount: svgs.length,
                svgShapeCount: paths.length,
            };
        }"""
    )
    canvas_png: bytes | None = None
    canvases = page.locator("canvas")
    for i in range(canvases.count()):
        c = canvases.nth(i)
        try:
            if c.is_visible():
                canvas_png = c.screenshot(type="png")
                break
        except Exception:
            continue
    meta["canvas_png"] = canvas_png
    return meta


def select_game_mode(page: Page, mode_pattern: str | re.Pattern[str]) -> bool:
    """Click a mode toggle (e.g., 2P|Local|Pass|PvP|AI) and confirm optional modal."""
    regex = re.compile(mode_pattern, re.I) if isinstance(mode_pattern, str) else mode_pattern
    candidates = page.get_by_role("button", name=regex)
    for i in range(candidates.count()):
        btn = candidates.nth(i)
        try:
            if btn.is_visible() and btn.is_enabled():
                btn.click(timeout=2000)
                click_dialog_confirm(page, timeout_ms=700)
                page.wait_for_timeout(150)
                return True
        except Exception:
            continue
    return False


def select_difficulty(page: Page, difficulty: str) -> bool:
    """Click Easy|Medium|Hard control and confirm optional modal."""
    regex = re.compile(rf"^\s*{re.escape(difficulty)}\s*$", re.I)
    for role in ("button", "radio", "tab"):
        loc = page.get_by_role(role, name=regex)
        for i in range(loc.count()):
            el = loc.nth(i)
            try:
                if el.is_visible() and el.is_enabled():
                    el.click(timeout=2000)
                    click_dialog_confirm(page, timeout_ms=700)
                    page.wait_for_timeout(150)
                    return True
            except Exception:
                continue
    # Fallback: substring match inside header or settings
    loc = page.get_by_role("button", name=re.compile(re.escape(difficulty), re.I))
    for i in range(loc.count()):
        el = loc.nth(i)
        try:
            if el.is_visible() and el.is_enabled():
                el.click(timeout=2000)
                click_dialog_confirm(page, timeout_ms=700)
                page.wait_for_timeout(150)
                return True
        except Exception:
            continue
    return False


def get_active_difficulty(page: Page) -> str | None:
    """Inspect active/pressed/selected Easy/Medium/Hard control."""
    result = page.evaluate(
        """() => {
            const levels = ['easy', 'medium', 'hard'];
            const els = document.querySelectorAll('button, [role="radio"], [role="tab"], select');
            for (const el of els) {
                if (el.tagName === 'SELECT') {
                    const val = (el.value || '').toLowerCase();
                    if (levels.includes(val)) return val;
                    continue;
                }
                const rect = el.getBoundingClientRect();
                if (rect.width === 0 || rect.height === 0) continue;
                const txt = (el.textContent || el.getAttribute('aria-label') || '').trim().toLowerCase();
                if (!levels.includes(txt)) continue;
                const pressed = el.getAttribute('aria-pressed');
                const selected = el.getAttribute('aria-selected');
                const checked = el.getAttribute('aria-checked');
                const dataActive = el.getAttribute('data-active') || el.getAttribute('data-state');
                if (
                    pressed === 'true' ||
                    selected === 'true' ||
                    checked === 'true' ||
                    dataActive === 'true' ||
                    dataActive === 'active' ||
                    dataActive === 'on'
                ) {
                    return txt;
                }
            }
            return null;
        }"""
    )
    return result


def goto_tab(page: Page, tab_name: str, base_url: str | None = None) -> None:
    """Click a primary navigation tab matching Home|Categories|Favourites|Stats|Settings."""
    key = tab_name.strip().lower()
    if key.startswith("fav"):
        pattern = re.compile(r"favou?rite", re.I)
    elif key.startswith("stat"):
        pattern = re.compile(r"stat", re.I)
    elif key.startswith("cat"):
        pattern = re.compile(r"categor", re.I)
    elif key.startswith("set"):
        pattern = re.compile(r"setting", re.I)
    else:
        pattern = re.compile(r"home", re.I)

    nav = page.locator("nav")
    clicked = False
    if nav.count() > 0:
        for role in ("link", "button"):
            cand = nav.first.get_by_role(role, name=pattern)
            if cand.count() > 0 and cand.first.is_visible():
                cand.first.click(timeout=3000)
                clicked = True
                break
    if not clicked:
        target_hash = TAB_HASH_MAP.get(key, "#/")
        if base_url:
            page.goto(f"{base_url.rstrip('/')}/{target_hash}", wait_until="domcontentloaded")
        else:
            page.evaluate("(h) => { window.location.hash = h; }", target_hash)
    page.wait_for_timeout(200)


def toggle_home_card_favourite(page: Page, slug: str) -> bool:
    """Toggle the favourite heart button on a Home game card without navigating into the game."""
    before_hash = page.evaluate("() => window.location.hash")
    link = page.locator(f'a[href="#/play/{slug}"]').first
    if link.count() == 0:
        raise AssertionError(f"Could not find Home card link for slug '{slug}'")

    # Search for a favourite button inside the card wrapper (parent or grandparent)
    card_handle = link.locator("xpath=..")
    fav_re = re.compile(r"favou?rite|heart|pin|star", re.I)
    clicked = False
    for container in (link, card_handle, card_handle.locator("xpath=..")):
        btn = container.get_by_role("button", name=fav_re)
        if btn.count() > 0 and btn.first.is_visible():
            before_pressed = btn.first.get_attribute("aria-pressed")
            btn.first.click(timeout=2000)
            page.wait_for_timeout(150)
            after_hash = page.evaluate("() => window.location.hash")
            if after_hash != before_hash:
                raise AssertionError(
                    f"Clicking favourite on '{slug}' navigated from {before_hash!r} to {after_hash!r}"
                )
            after_pressed = btn.first.get_attribute("aria-pressed")
            clicked = True
            return after_pressed == "true" if after_pressed is not None else (before_pressed != "true")
    if not clicked:
        raise AssertionError(f"Could not find favourite button on Home card for slug '{slug}'")
    return False


def open_settings_reset_game(page: Page, title_or_slug: str) -> None:
    """Navigate to #/settings and open the Reset Individual Game flow for ``title_or_slug``."""
    goto_tab(page, "settings")
    page.wait_for_timeout(200)
    pattern = re.compile(rf"reset.*{re.escape(title_or_slug)}|reset.*individual|reset.*game", re.I)
    btn = page.get_by_role("button", name=pattern)
    if btn.count() > 0 and btn.first.is_visible():
        btn.first.click(timeout=2500)
        page.wait_for_timeout(200)
        alert = page.get_by_role("alertdialog")
        if alert.count() > 0 and alert.last.is_visible():
            return

    # If a game selector dialog or dropdown opened, pick the target game
    target_re = re.compile(re.escape(title_or_slug), re.I)
    dialog = page.get_by_role("dialog")
    scope = dialog.last if (dialog.count() > 0 and dialog.last.is_visible()) else page
    game_btn = scope.get_by_role("button", name=target_re)
    if game_btn.count() > 0 and game_btn.first.is_visible():
        game_btn.first.click(timeout=2000)
        page.wait_for_timeout(150)
        return

    # Or if there is a <select> dropdown for picking the game to reset
    selects = scope.locator("select")
    for i in range(selects.count()):
        sel = selects.nth(i)
        options = sel.locator("option")
        for j in range(options.count()):
            opt = options.nth(j)
            text = (opt.inner_text() or "").strip()
            val = (opt.get_attribute("value") or "").strip()
            if target_re.search(text) or target_re.search(val):
                sel.select_option(value=val)
                page.wait_for_timeout(150)
                reset_trigger = scope.get_by_role("button", name=re.compile(r"reset", re.I))
                if reset_trigger.count() > 0 and reset_trigger.first.is_visible():
                    reset_trigger.first.click(timeout=2000)
                    page.wait_for_timeout(150)
                return

    raise AssertionError(
        f"Could not find game reset button or <select> option matching {title_or_slug!r} in Settings"
    )


def read_local_storage(page: Page, key: str) -> str | None:
    """Read a key from window.localStorage safely."""
    return page.evaluate("(k) => window.localStorage.getItem(k)", key)
