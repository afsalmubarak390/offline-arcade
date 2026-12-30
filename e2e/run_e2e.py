#!/usr/bin/env python3
"""Standalone zero-install Playwright E2E runner for OFFLINE ARCADE."""

from __future__ import annotations

import argparse
import importlib
import json
import re
import signal
import sys
import time
import traceback
from pathlib import Path
from typing import Any

# Support direct execution (`python3 e2e/run_e2e.py`) from app root
_THIS_DIR = Path(__file__).resolve().parent
_APP_ROOT = _THIS_DIR.parent
if str(_APP_ROOT) not in sys.path:
    sys.path.insert(0, str(_APP_ROOT))

from e2e.game_matrix import validate_game_matrix
from e2e.harness import TestCase, TestContext
from e2e.server import StaticDistServer

TEST_MODULES: tuple[str, ...] = (
    "e2e.test_tier1_shell",
    "e2e.test_tier1_games",
    "e2e.test_tier2_boundaries",
    "e2e.test_tier3_pairwise",
    "e2e.test_tier4_scenarios",
)


def discover_tests() -> tuple[list[TestCase], list[str]]:
    """Dynamically import all test modules and collect TestCase objects."""
    cases: list[TestCase] = []
    missing_modules: list[str] = []
    for mod_name in TEST_MODULES:
        try:
            mod = importlib.import_module(mod_name)
        except ModuleNotFoundError as exc:
            if exc.name == mod_name:
                missing_modules.append(mod_name)
                continue
            raise
        get_tests = getattr(mod, "get_tests", None)
        if not callable(get_tests):
            raise RuntimeError(f"Module '{mod_name}' does not export get_tests() -> list[TestCase]")
        mod_cases = get_tests()
        cases.extend(mod_cases)
    return cases, missing_modules


def _parse_tiers(tier_arg: str) -> set[int]:
    val = tier_arg.strip().lower()
    if val == "all":
        return {1, 2, 3, 4}
    tiers: set[int] = set()
    for part in val.split(","):
        p = part.strip()
        if not p:
            continue
        if p not in {"1", "2", "3", "4"}:
            raise ValueError(f"Invalid tier '{p}'. Use 1, 2, 3, 4, comma-separated, or all.")
        tiers.add(int(p))
    if not tiers:
        raise ValueError("No tiers specified.")
    return tiers


def _filter_cases(cases: list[TestCase], tiers: set[int], pattern: str | None) -> list[TestCase]:
    selected = [c for c in cases if c.tier in tiers]
    if pattern:
        try:
            rx = re.compile(pattern, re.I)
            selected = [
                c
                for c in selected
                if rx.search(c.id) or rx.search(c.description) or any(rx.search(t) for t in c.tags)
            ]
        except re.error:
            low = pattern.lower()
            selected = [
                c
                for c in selected
                if low in c.id.lower()
                or low in c.description.lower()
                or any(low in t.lower() for t in c.tags)
            ]
    return selected


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="run_e2e.py",
        description="Zero-install Playwright E2E test runner for OFFLINE ARCADE.",
    )
    parser.add_argument(
        "--tier",
        default="all",
        help="Tiers to run: 1, 2, 3, 4, comma-separated (e.g. 1,2), or all (default: all).",
    )
    parser.add_argument(
        "--filter",
        default=None,
        help="Substring or regex filter matched against test id, tags, and description.",
    )
    parser.add_argument(
        "--list",
        action="store_true",
        help="List matching tests and exit without launching a browser.",
    )
    parser.add_argument(
        "--dist",
        default="dist",
        help="Path to built production dist/ directory (default: dist).",
    )
    parser.add_argument(
        "--base-url",
        default=None,
        help="Target an already-running external preview server instead of starting StaticDistServer.",
    )
    parser.add_argument(
        "--headful",
        action="store_true",
        help="Run Chromium in headful mode.",
    )
    parser.add_argument(
        "--executable-path",
        default=None,
        help="Optional explicit Chromium executable path.",
    )
    parser.add_argument(
        "--json",
        dest="json_path",
        default=None,
        help="Optional path to write structured JSON report.",
    )
    parser.add_argument(
        "--screenshots",
        dest="screenshots_dir",
        default=None,
        help="Optional directory to save failure screenshots.",
    )
    parser.add_argument(
        "--fail-fast",
        action="store_true",
        help="Stop after the first failing test.",
    )
    parser.add_argument(
        "--timeout-sec",
        type=float,
        default=90.0,
        help="Informational per-test timeout budget in seconds (default: 90).",
    )
    return parser


def _write_json_report(path_str: str, payload: dict[str, Any]) -> None:
    out_path = Path(path_str)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")


def main(argv: list[str] | None = None) -> int:
    parser = build_arg_parser()
    args = parser.parse_args(argv)

    try:
        validate_game_matrix()
    except AssertionError as exc:
        print(f"ERROR: game_matrix validation failed: {exc}", file=sys.stderr)
        return 2

    try:
        tiers = _parse_tiers(args.tier)
    except ValueError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 2

    all_cases, missing_modules = discover_tests()
    if missing_modules:
        print(f"NOTE: Optional test modules not present: {', '.join(missing_modules)}", file=sys.stderr)

    selected = _filter_cases(all_cases, tiers, args.filter)

    if args.list:
        for case in selected:
            tags = ",".join(case.tags)
            print(f"[T{case.tier}] {case.id:<36} ({tags})  {case.description}")
        print(f"\nTotal listed: {len(selected)}")
        return 0

    if not selected:
        print("ERROR: No tests matched the specified tier/filter.", file=sys.stderr)
        return 2

    dist_dir: Path | None = None
    server: StaticDistServer | None = None
    base_url = ""
    if args.base_url:
        base_url = args.base_url.rstrip("/")
        candidate_dist = Path(args.dist).resolve()
        dist_dir = candidate_dist if candidate_dist.is_dir() else None
    else:
        dist_dir = Path(args.dist).resolve()
        if not dist_dir.is_dir():
            print(f"ERROR: dist directory not found: {dist_dir}", file=sys.stderr)
            return 2

    screenshot_dir = Path(args.screenshots_dir).resolve() if args.screenshots_dir else None
    results: list[dict[str, Any]] = []
    started_at = time.time()
    interrupted = False

    def _handle_sigint(signum: int, frame: Any) -> None:
        nonlocal interrupted
        interrupted = True
        print("\nInterrupted — tearing down server & browser cleanly...", file=sys.stderr)

    prev_sigint = signal.signal(signal.SIGINT, _handle_sigint)
    browser = None
    playwright_mgr = None

    try:
        if not base_url:
            assert dist_dir is not None
            server = StaticDistServer(dist_dir)
            server.start()
            base_url = server.base_url

        from playwright.sync_api import sync_playwright

        playwright_mgr = sync_playwright().start()
        launch_kwargs: dict[str, Any] = {"headless": not args.headful}
        if args.executable_path:
            launch_kwargs["executable_path"] = args.executable_path
        browser = playwright_mgr.chromium.launch(**launch_kwargs)

        print(f"OFFLINE ARCADE E2E — running {len(selected)} test(s) against {base_url}\n")

        for idx, case in enumerate(selected, start=1):
            if interrupted:
                break
            ctx = TestContext(
                browser=browser,
                base_url=base_url,
                dist_dir=dist_dir,
                server=server,
                default_viewport="mobile_390",
                screenshot_dir=screenshot_dir,
            )
            t0 = time.monotonic()
            status = "PASS"
            error_msg: str | None = None
            tb_text: str | None = None
            shot_path: str | None = None
            telemetry_snap: dict[str, list[str]] = {}
            try:
                case.fn(ctx)
            except Exception as exc:
                status = "FAIL"
                error_msg = str(exc) or exc.__class__.__name__
                tb_text = traceback.format_exc()
                # Capture failure screenshot(s) & telemetry snapshots across all open sessions
                if ctx._sessions:
                    merged: dict[str, list[str]] = {
                        "console_errors": [],
                        "page_errors": [],
                        "failed_requests": [],
                        "external_requests": [],
                    }
                    multi = len(ctx._sessions) > 1
                    failing_idx = len(ctx._sessions) - 1
                    for s_idx, (_, s_page, s_tel) in enumerate(ctx._sessions):
                        snap = s_tel.snapshot()
                        has_err = any(snap.get(k) for k in merged)
                        if has_err and failing_idx == len(ctx._sessions) - 1 and s_idx < failing_idx:
                            failing_idx = s_idx
                        for k in merged:
                            for item in snap.get(k, []):
                                merged[k].append(f"[s{s_idx}] {item}" if multi else item)
                        if screenshot_dir is not None:
                            try:
                                s_name = f"{case.id}_fail_s{s_idx}" if multi else f"{case.id}_fail"
                                saved = ctx.save_screenshot(s_page, s_name)
                                if saved and (not multi or s_idx == failing_idx or shot_path is None):
                                    shot_path = str(saved)
                            except Exception:
                                pass
                    telemetry_snap = merged
            finally:
                if not telemetry_snap and ctx._sessions:
                    merged_ok: dict[str, list[str]] = {
                        "console_errors": [],
                        "page_errors": [],
                        "failed_requests": [],
                        "external_requests": [],
                    }
                    multi_ok = len(ctx._sessions) > 1
                    for s_idx, (_, _, s_tel) in enumerate(ctx._sessions):
                        snap = s_tel.snapshot()
                        for k in merged_ok:
                            for item in snap.get(k, []):
                                merged_ok[k].append(f"[s{s_idx}] {item}" if multi_ok else item)
                    telemetry_snap = merged_ok
                ctx.close_all()

            duration_ms = int((time.monotonic() - t0) * 1000)
            results.append(
                {
                    "id": case.id,
                    "tier": case.tier,
                    "tags": case.tags,
                    "status": status,
                    "duration_ms": duration_ms,
                    "error": error_msg,
                    "traceback": tb_text,
                    "screenshot_path": shot_path,
                    "console_errors": telemetry_snap.get("console_errors", []),
                    "page_errors": telemetry_snap.get("page_errors", []),
                    "failed_requests": telemetry_snap.get("failed_requests", []),
                    "external_requests": telemetry_snap.get("external_requests", []),
                }
            )
            badge = "PASS" if status == "PASS" else "FAIL"
            print(f"  [{idx:>2}/{len(selected):<2}] {badge}  T{case.tier}  {case.id:<36} {duration_ms:>6} ms")
            if status == "FAIL":
                print(f"           -> {error_msg}")
                if args.fail_fast:
                    break
    finally:
        signal.signal(signal.SIGINT, prev_sigint)
        if browser is not None:
            try:
                browser.close()
            except Exception:
                pass
        if playwright_mgr is not None:
            try:
                playwright_mgr.stop()
            except Exception:
                pass
        if server is not None:
            server.stop()

    passed = sum(1 for r in results if r["status"] == "PASS")
    failed = sum(1 for r in results if r["status"] == "FAIL")
    total_ms = int((time.time() - started_at) * 1000)

    print(f"\nSummary: {passed} passed, {failed} failed, {len(results)} run ({total_ms} ms)")

    if args.json_path:
        report = {
            "summary": {
                "passed": passed,
                "failed": failed,
                "total": len(results),
                "duration_ms": total_ms,
                "base_url": base_url,
                "tiers": sorted(tiers),
                "filter": args.filter,
                "missing_modules": missing_modules,
            },
            "results": results,
        }
        _write_json_report(args.json_path, report)
        print(f"JSON report written to: {args.json_path}")

    return 0 if (failed == 0 and not interrupted and len(results) > 0) else 1


if __name__ == "__main__":
    raise SystemExit(main())
