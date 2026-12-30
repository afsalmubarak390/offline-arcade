"""Deterministic stdlib static server for built OFFLINE ARCADE dist/ bundles.

Serves real HTTP 404s for missing assets (never masks missing JS/CSS/PNG with
index.html because the app uses hash routing), sets deterministic MIME types
and Cache-Control headers, records all HTTP requests in a thread-safe log, and
shuts down cleanly with zero orphan processes.
"""

from __future__ import annotations

import http.server
import mimetypes
import posixpath
import threading
import time
import urllib.parse
from pathlib import Path
from typing import Any

MIME_MAP: dict[str, str] = {
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".htm": "text/html; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".json": "application/json; charset=utf-8",
    ".webmanifest": "application/manifest+json; charset=utf-8",
    ".woff2": "font/woff2",
    ".woff": "font/woff",
    ".ico": "image/x-icon",
    ".txt": "text/plain; charset=utf-8",
    ".map": "application/json; charset=utf-8",
}


class _QuietThreadingHTTPServer(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True

    def __init__(
        self,
        server_address: tuple[str, int],
        handler_class: type[http.server.BaseHTTPRequestHandler],
        dist_dir: Path,
        verbose: bool = False,
    ) -> None:
        self.dist_dir = dist_dir.resolve()
        self.verbose = verbose
        self._lock = threading.Lock()
        self._requests: list[dict[str, Any]] = []
        super().__init__(server_address, handler_class)

    def record_request(self, method: str, raw_path: str, status: int, client_ip: str) -> None:
        entry = {
            "timestamp": time.time(),
            "method": method,
            "path": raw_path,
            "status": status,
            "client_ip": client_ip,
        }
        with self._lock:
            self._requests.append(entry)

    def get_requests(self) -> list[dict[str, Any]]:
        with self._lock:
            return list(self._requests)

    def clear_requests(self) -> None:
        with self._lock:
            self._requests.clear()

    def request_count(self) -> int:
        with self._lock:
            return len(self._requests)


class _StaticDistHandler(http.server.BaseHTTPRequestHandler):
    server: _QuietThreadingHTTPServer
    protocol_version = "HTTP/1.1"

    def log_message(self, format: str, *args: Any) -> None:
        if self.server.verbose:
            super().log_message(format, *args)

    def _guess_content_type(self, file_path: Path) -> str:
        ext = file_path.suffix.lower()
        if ext in MIME_MAP:
            return MIME_MAP[ext]
        guessed, _ = mimetypes.guess_type(str(file_path))
        return guessed or "application/octet-stream"

    def _resolve_target(self) -> Path | None:
        parsed = urllib.parse.urlsplit(self.path)
        decoded_path = urllib.parse.unquote(parsed.path)
        if "\x00" in decoded_path or "\x00" in parsed.path:
            return None
        normalized = posixpath.normpath(decoded_path)

        if normalized in ("", "/", "."):
            target = self.server.dist_dir / "index.html"
            return target if target.is_file() else None

        rel = normalized.lstrip("/")
        if rel.startswith(".."):
            return None

        try:
            candidate = (self.server.dist_dir / rel).resolve()
            candidate.relative_to(self.server.dist_dir)
            if candidate.is_dir():
                idx = candidate / "index.html"
                return idx if idx.is_file() else None
            return candidate if candidate.is_file() else None
        except ValueError:
            return None

    def _send_bytes(
        self,
        status: int,
        content_type: str,
        body: bytes,
        head_only: bool = False,
        extra_headers: dict[str, str] | None = None,
    ) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        if extra_headers:
            for key, value in extra_headers.items():
                self.send_header(key, value)
        self.send_header("Connection", "close")
        self.end_headers()
        if not head_only and body:
            self.wfile.write(body)
        self.close_connection = True

    def _serve(self, head_only: bool) -> None:
        target = self._resolve_target()
        client_ip = self.client_address[0] if self.client_address else ""
        if target is None:
            body = f"404 Not Found: {self.path}\n".encode("utf-8")
            self.server.record_request(self.command, self.path, 404, client_ip)
            self._send_bytes(404, "text/plain; charset=utf-8", body, head_only=head_only)
            return

        try:
            data = target.read_bytes()
        except OSError as exc:
            body = f"500 Internal Server Error: {exc}\n".encode("utf-8")
            self.server.record_request(self.command, self.path, 500, client_ip)
            self._send_bytes(500, "text/plain; charset=utf-8", body, head_only=head_only)
            return

        content_type = self._guess_content_type(target)
        extra_headers: dict[str, str] = {}
        if target.name == "sw.js":
            extra_headers["Service-Worker-Allowed"] = "/"

        self.server.record_request(self.command, self.path, 200, client_ip)
        self._send_bytes(200, content_type, data, head_only=head_only, extra_headers=extra_headers)

    def do_GET(self) -> None:
        self._serve(head_only=False)

    def do_HEAD(self) -> None:
        self._serve(head_only=True)


class StaticDistServer:
    """Thread-backed local HTTP server serving a static dist directory."""

    def __init__(
        self,
        dist_dir: str | Path,
        host: str = "127.0.0.1",
        port: int = 0,
        verbose: bool = False,
    ) -> None:
        self.dist_dir = Path(dist_dir).resolve()
        if not self.dist_dir.is_dir():
            raise FileNotFoundError(f"dist directory does not exist: {self.dist_dir}")
        self.host = host
        self.requested_port = port
        self.verbose = verbose
        self._httpd: _QuietThreadingHTTPServer | None = None
        self._thread: threading.Thread | None = None
        self._port: int | None = None
        self._stopped = False

    @property
    def port(self) -> int:
        if self._port is None:
            raise RuntimeError("StaticDistServer is not started")
        return self._port

    @property
    def base_url(self) -> str:
        return f"http://{self.host}:{self.port}"

    @property
    def is_running(self) -> bool:
        return self._httpd is not None and not self._stopped

    def start(self) -> "StaticDistServer":
        if self._httpd is not None and not self._stopped:
            return self
        self._httpd = _QuietThreadingHTTPServer(
            (self.host, self.requested_port),
            _StaticDistHandler,
            dist_dir=self.dist_dir,
            verbose=self.verbose,
        )
        self._port = int(self._httpd.server_address[1])
        self._stopped = False
        self._thread = threading.Thread(
            target=self._httpd.serve_forever,
            kwargs={"poll_interval": 0.1},
            name=f"oa-static-server-{self._port}",
            daemon=True,
        )
        self._thread.start()
        return self

    def stop(self) -> None:
        if self._stopped or self._httpd is None:
            return
        self._stopped = True
        httpd = self._httpd
        thread = self._thread
        try:
            httpd.shutdown()
        finally:
            try:
                httpd.server_close()
            finally:
                if thread is not None and thread.is_alive():
                    thread.join(timeout=5.0)
        self._httpd = None
        self._thread = None

    def get_requests(self) -> list[dict[str, Any]]:
        if self._httpd is None:
            return []
        return self._httpd.get_requests()

    def clear_requests(self) -> None:
        if self._httpd is not None:
            self._httpd.clear_requests()

    def request_count(self) -> int:
        if self._httpd is None:
            return 0
        return self._httpd.request_count()

    def __enter__(self) -> "StaticDistServer":
        return self.start()

    def __exit__(self, exc_type: Any, exc: Any, tb: Any) -> None:
        self.stop()
